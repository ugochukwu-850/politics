use anyhow::Result;
use reqwest::Client;
use serde::Deserialize;
use tracing::warn;

use crate::models::RawScrapedItem;

#[derive(Debug, Deserialize)]
struct RedditResponse {
    data: RedditListing,
}

#[derive(Debug, Deserialize)]
struct RedditListing {
    children: Vec<RedditChild>,
}

#[derive(Debug, Deserialize)]
struct RedditChild {
    data: RedditPost,
}

#[derive(Debug, Deserialize)]
struct RedditPost {
    title: String,
    selftext: String,
    permalink: String,
    subreddit: String,
}

const SUBREDDITS: &[&str] = &[
    "remotejobs",
    "workfromhome",
    "outlier_ai",
    "beermoney",
    "freelance",
    "MachineLearning",
];

const KEYWORDS: &[&str] = &[
    "AI trainer",
    "RLHF",
    "data annotation platform",
    "data labeling",
    "AI content reviewer",
    "chatbot evaluation",
    "prompt engineer jobs",
];

pub async fn scrape(client: &Client) -> Result<Vec<RawScrapedItem>> {
    let mut items: Vec<RawScrapedItem> = Vec::new();

    for subreddit in SUBREDDITS {
        for keyword in KEYWORDS {
            match scrape_subreddit(client, subreddit, keyword).await {
                Ok(mut results) => items.append(&mut results),
                Err(e) => warn!("Reddit r/{} '{}': {}", subreddit, keyword, e),
            }
            tokio::time::sleep(tokio::time::Duration::from_millis(600)).await;
        }
    }

    // Deduplicate by URL
    let mut seen_urls = std::collections::HashSet::new();
    items.retain(|item| seen_urls.insert(item.url.clone()));

    Ok(items)
}

async fn scrape_subreddit(client: &Client, subreddit: &str, keyword: &str) -> Result<Vec<RawScrapedItem>> {
    let encoded = keyword.replace(' ', "+");
    let url = format!(
        "https://www.reddit.com/r/{}/search.json?q={}&sort=new&restrict_sr=1&t=month&limit=25",
        subreddit, encoded
    );

    let resp = client.get(&url).send().await?;
    if !resp.status().is_success() {
        return Ok(Vec::new());
    }

    let data: RedditResponse = resp.json().await?;

    let items = data.data.children.into_iter()
        .map(|child| {
            let desc = if child.data.selftext.len() > 600 {
                format!("{}...", &child.data.selftext[..600])
            } else {
                child.data.selftext.clone()
            };
            RawScrapedItem {
                title: child.data.title,
                url: format!("https://reddit.com{}", child.data.permalink),
                description: desc,
                source: format!("reddit/r/{}", child.data.subreddit),
                published_at: None,
            }
        })
        .collect();

    Ok(items)
}
