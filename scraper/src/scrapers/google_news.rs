use anyhow::Result;
use reqwest::Client;
use tracing::warn;
use feed_rs::parser;

use crate::models::RawScrapedItem;

fn strip_html_truncate(html: &str, max_len: usize) -> String {
    let mut out = String::with_capacity(html.len());
    let mut in_tag = false;
    for c in html.chars() {
        match c {
            '<' => in_tag = true,
            '>' => in_tag = false,
            _ if !in_tag => out.push(c),
            _ => {}
        }
    }
    if out.len() > max_len {
        format!("{}...", &out[..max_len])
    } else {
        out
    }
}

const QUERIES: &[&str] = &[
    "AI trainer platform hiring",
    "RLHF platform new launch",
    "data annotation company startup",
    "AI data labeling platform",
    "chatbot evaluation freelance",
    "human feedback AI platform",
];

pub async fn scrape(client: &Client) -> Result<Vec<RawScrapedItem>> {
    let mut items: Vec<RawScrapedItem> = Vec::new();

    for query in QUERIES {
        match scrape_query(client, query).await {
            Ok(mut results) => items.append(&mut results),
            Err(e) => warn!("Google News '{}': {}", query, e),
        }
        tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;
    }

    let mut seen = std::collections::HashSet::new();
    items.retain(|item| seen.insert(item.url.clone()));

    Ok(items)
}

async fn scrape_query(client: &Client, query: &str) -> Result<Vec<RawScrapedItem>> {
    let encoded = query.replace(' ', "+");
    let url = format!(
        "https://news.google.com/rss/search?q={}&hl=en-US&gl=US&ceid=US:en",
        encoded
    );

    let resp = client.get(&url).send().await?;
    let bytes = resp.bytes().await?;

    let feed = parser::parse(bytes.as_ref())?;

    let items = feed.entries.into_iter()
        .map(|entry| {
            let title = entry.title
                .map(|t| t.content)
                .unwrap_or_default();

            let link = entry.links.first()
                .map(|l| l.href.clone())
                .unwrap_or_default();

            let summary = entry.summary
                .map(|s| strip_html_truncate(&s.content, 400))
                .unwrap_or_default();

            RawScrapedItem {
                title,
                url: link,
                description: summary,
                source: "google_news".to_string(),
                published_at: entry.published,
            }
        })
        .filter(|item| !item.url.is_empty())
        .collect();

    Ok(items)
}
