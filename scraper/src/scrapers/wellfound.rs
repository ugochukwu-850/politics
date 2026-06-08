use anyhow::Result;
use reqwest::Client;
use scraper::{Html, Selector};
use tracing::warn;

use crate::models::RawScrapedItem;

const SEARCH_TERMS: &[&str] = &[
    "ai-trainer",
    "data-annotator",
    "rlhf",
    "ai-content-reviewer",
];

pub async fn scrape(client: &Client) -> Result<Vec<RawScrapedItem>> {
    let mut items: Vec<RawScrapedItem> = Vec::new();

    for term in SEARCH_TERMS {
        match scrape_jobs(client, term).await {
            Ok(mut results) => items.append(&mut results),
            Err(e) => warn!("Wellfound '{}': {}", term, e),
        }
        tokio::time::sleep(tokio::time::Duration::from_secs(2)).await;
    }

    let mut seen = std::collections::HashSet::new();
    items.retain(|item| seen.insert(item.url.clone()));

    Ok(items)
}

async fn scrape_jobs(client: &Client, term: &str) -> Result<Vec<RawScrapedItem>> {
    let url = format!("https://wellfound.com/jobs?role={}", term);

    let resp = client
        .get(&url)
        .header("Accept", "text/html")
        .send()
        .await?;

    if !resp.status().is_success() {
        return Ok(Vec::new());
    }

    let html = resp.text().await?;
    let document = Html::parse_document(&html);

    // Wellfound renders job cards with these selectors (may need updating if they change HTML)
    let job_card_sel = Selector::parse("div[data-testid='job-listing']").unwrap_or_else(|_| {
        Selector::parse("div.styles_component__2gTpv").unwrap()
    });
    let company_name_sel = Selector::parse("a.styles_companyName__zGpb7, h2").unwrap();
    let description_sel = Selector::parse("p.styles_description__DYV3_, p").unwrap();
    let link_sel = Selector::parse("a[href]").unwrap();

    let mut items = Vec::new();

    for card in document.select(&job_card_sel) {
        let company_name = card.select(&company_name_sel)
            .next()
            .map(|el| el.text().collect::<String>().trim().to_string())
            .unwrap_or_default();

        let description = card.select(&description_sel)
            .next()
            .map(|el| el.text().collect::<String>().trim().to_string())
            .unwrap_or_default();

        let job_url = card.select(&link_sel)
            .next()
            .and_then(|el| el.value().attr("href"))
            .map(|href| {
                if href.starts_with("http") {
                    href.to_string()
                } else {
                    format!("https://wellfound.com{}", href)
                }
            })
            .unwrap_or_else(|| url.clone());

        if company_name.len() > 2 {
            items.push(RawScrapedItem {
                title: format!("{} - AI/Data Role", company_name),
                url: job_url,
                description,
                source: "wellfound".to_string(),
                published_at: None,
            });
        }
    }

    Ok(items)
}
