use anyhow::Result;
use reqwest::Client;
use tracing::warn;

use crate::models::RawScrapedItem;

const AI_KEYWORDS: &[&str] = &[
    "ai training", "data annotation", "rlhf", "data labeling",
    "ai trainer", "human feedback", "model evaluation", "ai data",
];

pub async fn scrape(client: &Client) -> Result<Vec<RawScrapedItem>> {
    let items = match scrape_ph_topics(client).await {
        Ok(items) => items,
        Err(e) => {
            warn!("Product Hunt scrape failed: {}", e);
            Vec::new()
        }
    };
    Ok(items)
}

async fn scrape_ph_topics(client: &Client) -> Result<Vec<RawScrapedItem>> {
    // Product Hunt GraphQL API - public endpoint for recent AI products
    let query = r#"
    {
      posts(topic: "artificial-intelligence", order: NEWEST, first: 50) {
        edges {
          node {
            name
            tagline
            description
            url
            createdAt
          }
        }
      }
    }
    "#;

    let resp = client
        .post("https://api.producthunt.com/v2/api/graphql")
        .header("Content-Type", "application/json")
        .header("Accept", "application/json")
        .json(&serde_json::json!({ "query": query }))
        .send()
        .await?;

    if !resp.status().is_success() {
        return Ok(Vec::new());
    }

    let data: serde_json::Value = resp.json().await?;

    let edges = data["data"]["posts"]["edges"]
        .as_array()
        .cloned()
        .unwrap_or_default();

    let items = edges.into_iter()
        .filter_map(|edge| {
            let name = edge["node"]["name"].as_str()?.to_string();
            let tagline = edge["node"]["tagline"].as_str().unwrap_or("").to_string();
            let description = edge["node"]["description"].as_str().unwrap_or("").to_string();
            let url = edge["node"]["url"].as_str().unwrap_or("").to_string();

            let combined = format!("{} {} {}", name, tagline, description).to_lowercase();

            // Only keep AI training relevant posts
            let is_relevant = AI_KEYWORDS.iter().any(|kw| combined.contains(kw));

            if is_relevant && !url.is_empty() {
                Some(RawScrapedItem {
                    title: format!("{} - {}", name, tagline),
                    url,
                    description: if description.len() > 500 {
                        format!("{}...", &description[..500])
                    } else {
                        description
                    },
                    source: "product_hunt".to_string(),
                    published_at: None,
                })
            } else {
                None
            }
        })
        .collect();

    Ok(items)
}
