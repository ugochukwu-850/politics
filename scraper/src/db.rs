use anyhow::Result;
use sqlx::{PgPool, Row};
use tracing::info;
use uuid::Uuid;

use crate::models::CompanyRecord;

pub async fn save_company(pool: &PgPool, company: &CompanyRecord) -> Result<bool> {
    let tags: Vec<String> = company.tags.clone();
    let geo: Vec<String> = company.geographic_availability.clone();

    let result = sqlx::query(
        r#"
        INSERT INTO companies (
            name, website, description, company_type, domain_focus,
            geographic_availability, is_generalist_platform, generalist_score,
            requires_specialized_degree, has_automated_onboarding, uses_micro_tasks,
            source, source_url, tags
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
        ON CONFLICT (name) DO NOTHING
        RETURNING id
        "#,
    )
    .bind(&company.name)
    .bind(&company.website)
    .bind(&company.description)
    .bind(&company.company_type)
    .bind(&company.domain_focus)
    .bind(&geo)
    .bind(company.is_generalist_platform)
    .bind(company.generalist_score)
    .bind(company.requires_specialized_degree)
    .bind(company.has_automated_onboarding)
    .bind(company.uses_micro_tasks)
    .bind(&company.source)
    .bind(&company.source_url)
    .bind(&tags)
    .fetch_optional(pool)
    .await?;

    if result.is_some() {
        sqlx::query(
            r#"
            INSERT INTO application_tracking (company_id, status)
            SELECT id, 'not_applied' FROM companies WHERE name = $1
            ON CONFLICT (company_id) DO NOTHING
            "#,
        )
        .bind(&company.name)
        .execute(pool)
        .await?;

        info!("Saved new company: {}", company.name);
        Ok(true)
    } else {
        Ok(false)
    }
}

pub async fn log_scrape_start(pool: &PgPool, source: &str) -> Result<Uuid> {
    let row = sqlx::query(
        "INSERT INTO scrape_logs (source, status) VALUES ($1, 'running') RETURNING id",
    )
    .bind(source)
    .fetch_one(pool)
    .await?;
    let id: Uuid = row.try_get("id")?;
    Ok(id)
}

pub async fn log_scrape_complete(pool: &PgPool, log_id: Uuid, found: i32) -> Result<()> {
    sqlx::query(
        "UPDATE scrape_logs SET status = 'completed', completed_at = NOW(), companies_found = $1 WHERE id = $2",
    )
    .bind(found)
    .bind(log_id)
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn log_scrape_error(pool: &PgPool, log_id: Uuid, error: &str) -> Result<()> {
    sqlx::query(
        "UPDATE scrape_logs SET status = 'error', completed_at = NOW(), error_message = $1 WHERE id = $2",
    )
    .bind(error)
    .bind(log_id)
    .execute(pool)
    .await?;
    Ok(())
}
