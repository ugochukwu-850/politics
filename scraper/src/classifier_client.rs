use anyhow::Result;
use reqwest::Client;
use crate::models::{ClassificationRequest, ClassificationResult};

pub struct ClassifierClient {
    client: Client,
    base_url: String,
}

impl ClassifierClient {
    pub fn new(base_url: String) -> Self {
        Self {
            client: Client::builder()
                .timeout(std::time::Duration::from_secs(10))
                .build()
                .unwrap_or_default(),
            base_url,
        }
    }

    pub async fn classify(&self, req: ClassificationRequest) -> Result<ClassificationResult> {
        let response = self.client
            .post(format!("{}/classify", self.base_url))
            .json(&req)
            .send()
            .await?
            .json::<ClassificationResult>()
            .await?;
        Ok(response)
    }

    pub async fn is_healthy(&self) -> bool {
        self.client
            .get(format!("{}/health", self.base_url))
            .send()
            .await
            .map(|r| r.status().is_success())
            .unwrap_or(false)
    }
}
