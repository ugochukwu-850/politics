pub mod reddit;
pub mod google_news;
pub mod wellfound;
pub mod product_hunt;

use anyhow::Result;
use reqwest::Client;
use tracing::{info, warn};
use sqlx::PgPool;

use crate::models::{RawScrapedItem, ClassificationRequest, CompanyRecord};
use crate::classifier_client::ClassifierClient;
use crate::db;

/// Extract potential company names from a scraped item's title and description.
/// Returns a deduplicated list of candidate names found via known-signal matching
/// and simple "X is hiring" heuristics.
pub fn extract_company_candidates(item: &RawScrapedItem) -> Vec<String> {
    let mut candidates = Vec::new();

    // Known platforms to detect in text
    let known_signals = vec![
        "outlier", "dataannotation", "alignerr", "remotasks", "scale ai",
        "surge ai", "appen", "prolific", "labelbox", "invisible technologies",
        "anthropic", "openai", "cohere", "mistral", "perplexity", "together ai",
        "toloka", "clickworker", "microworkers", "spare5", "amazon mechanical turk",
        "mturk", "oneforma", "lionbridge", "transperfect", "unbabel", "defined.ai",
        "hive", "tasksource", "sapient", "telus", "raterlabs",
    ];

    let text_lower = format!("{} {}", item.title, item.description).to_lowercase();

    for signal in known_signals {
        if text_lower.contains(signal) {
            // Title-case the candidate
            let candidate = signal
                .split_whitespace()
                .map(|w| {
                    let mut c = w.chars();
                    match c.next() {
                        None => String::new(),
                        Some(f) => f.to_uppercase().collect::<String>() + c.as_str(),
                    }
                })
                .collect::<Vec<_>>()
                .join(" ");
            candidates.push(candidate);
        }
    }

    // Heuristic: grab the word(s) immediately before trigger phrases
    let patterns = [
        " is hiring",
        " platform launched",
        " is now live",
        " just launched",
        " is accepting",
    ];
    for pattern in &patterns {
        if let Some(pos) = text_lower.find(pattern) {
            let before = &item.title[..pos.min(item.title.len())];
            let words: Vec<&str> = before.split_whitespace().collect();
            if let Some(last_word) = words.last() {
                if last_word.len() > 3 {
                    candidates.push(last_word.to_string());
                }
            }
        }
    }

    candidates.dedup();
    candidates
}

pub async fn run_all_scrapers(pool: &PgPool, classifier: &ClassifierClient) -> Result<usize> {
    let client = Client::builder()
        .user_agent("ai-job-tracker/1.0 (github.com/ugochukwu-850/politics)")
        .timeout(std::time::Duration::from_secs(30))
        .build()?;

    let mut all_items: Vec<RawScrapedItem> = Vec::new();

    info!("Starting Reddit scraper...");
    match reddit::scrape(&client).await {
        Ok(mut items) => {
            info!("Reddit: {} items", items.len());
            all_items.append(&mut items);
        }
        Err(e) => warn!("Reddit scraper failed: {}", e),
    }

    info!("Starting Google News scraper...");
    match google_news::scrape(&client).await {
        Ok(mut items) => {
            info!("Google News: {} items", items.len());
            all_items.append(&mut items);
        }
        Err(e) => warn!("Google News scraper failed: {}", e),
    }

    info!("Starting Wellfound scraper...");
    match wellfound::scrape(&client).await {
        Ok(mut items) => {
            info!("Wellfound: {} items", items.len());
            all_items.append(&mut items);
        }
        Err(e) => warn!("Wellfound scraper failed: {}", e),
    }

    info!("Starting Product Hunt scraper...");
    match product_hunt::scrape(&client).await {
        Ok(mut items) => {
            info!("Product Hunt: {} items", items.len());
            all_items.append(&mut items);
        }
        Err(e) => warn!("Product Hunt scraper failed: {}", e),
    }

    info!("Processing {} total items from all sources", all_items.len());

    let mut saved_count = 0;

    for item in &all_items {
        let candidates = extract_company_candidates(item);

        for candidate_name in candidates {
            if candidate_name.len() < 3 {
                continue;
            }

            let classification = match classifier.classify(ClassificationRequest {
                name: candidate_name.clone(),
                description: item.description.clone(),
                tags: vec![],
            }).await {
                Ok(c) => c,
                Err(e) => {
                    warn!("Classifier failed for '{}': {}", candidate_name, e);
                    continue;
                }
            };

            let company = CompanyRecord {
                name: candidate_name,
                website: None,
                description: Some(item.description.clone()),
                company_type: classification.company_type,
                domain_focus: classification.domain_focus,
                geographic_availability: vec!["global".to_string()],
                is_generalist_platform: classification.is_generalist_platform,
                generalist_score: classification.generalist_score,
                requires_specialized_degree: classification.requires_specialized_degree,
                has_automated_onboarding: classification.has_automated_onboarding,
                uses_micro_tasks: classification.uses_micro_tasks,
                source: item.source.clone(),
                source_url: Some(item.url.clone()),
                tags: classification.signals,
            };

            match db::save_company(pool, &company).await {
                Ok(true) => saved_count += 1,
                Ok(false) => {}
                Err(e) => warn!("DB save failed for {}: {}", company.name, e),
            }
        }
    }

    info!("Scrape complete. Saved {} new companies.", saved_count);
    Ok(saved_count)
}
