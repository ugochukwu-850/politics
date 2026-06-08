use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct CompanyRecord {
    pub name: String,
    pub website: Option<String>,
    pub description: Option<String>,
    pub company_type: String,
    pub domain_focus: String,
    pub geographic_availability: Vec<String>,
    pub is_generalist_platform: bool,
    pub generalist_score: f64,
    pub requires_specialized_degree: bool,
    pub has_automated_onboarding: bool,
    pub uses_micro_tasks: bool,
    pub source: String,
    pub source_url: Option<String>,
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RawScrapedItem {
    pub title: String,
    pub url: String,
    pub description: String,
    pub source: String,
    pub published_at: Option<DateTime<Utc>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClassificationRequest {
    pub name: String,
    pub description: String,
    pub tags: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ClassificationResult {
    pub is_generalist_platform: bool,
    pub generalist_score: f64,
    pub company_type: String,
    pub domain_focus: String,
    pub requires_specialized_degree: bool,
    pub has_automated_onboarding: bool,
    pub uses_micro_tasks: bool,
    pub signals: Vec<String>,
}
