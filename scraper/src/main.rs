mod models;
mod db;
mod classifier_client;
mod scrapers;

use anyhow::Result;
use dotenv::dotenv;
use sqlx::postgres::PgPoolOptions;
use tokio_cron_scheduler::{Job, JobScheduler};
use tracing::{info, error};
use std::sync::Arc;

use classifier_client::ClassifierClient;
use scrapers::run_all_scrapers;

#[tokio::main]
async fn main() -> Result<()> {
    dotenv().ok();

    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::from_default_env()
                .add_directive("scraper=info".parse()?)
        )
        .init();

    let database_url = std::env::var("DATABASE_URL")
        .expect("DATABASE_URL must be set");

    let classifier_url = std::env::var("CLASSIFIER_URL")
        .unwrap_or_else(|_| "http://classifier:8001".to_string());

    let pool = PgPoolOptions::new()
        .max_connections(5)
        .connect(&database_url)
        .await?;

    info!("Connected to database");

    // Run schema migrations
    sqlx::query(include_str!("../../db/schema.sql"))
        .execute(&pool)
        .await?;
    info!("Schema applied");

    // Seed known companies
    sqlx::query(include_str!("../../db/seed.sql"))
        .execute(&pool)
        .await?;
    info!("Seed data applied");

    let classifier = Arc::new(ClassifierClient::new(classifier_url.clone()));

    // Check if classifier is up
    if classifier.is_healthy().await {
        info!("Classifier service is healthy");
    } else {
        info!("Classifier service not responding yet, will retry during scrapes");
    }

    let pool_arc = Arc::new(pool);

    // Run once immediately on startup
    info!("Running initial scrape...");
    {
        let pool_clone = Arc::clone(&pool_arc);
        let classifier_clone = Arc::clone(&classifier);
        match run_all_scrapers(&pool_clone, &classifier_clone).await {
            Ok(count) => info!("Initial scrape complete: {} new companies", count),
            Err(e) => error!("Initial scrape failed: {}", e),
        }
    }

    // Schedule scrapes every 6 hours
    let run_once = std::env::var("RUN_ONCE").unwrap_or_default();
    if run_once == "true" {
        info!("RUN_ONCE mode, exiting after initial scrape");
        return Ok(());
    }

    let sched = JobScheduler::new().await?;

    let pool_for_job = Arc::clone(&pool_arc);
    let classifier_for_job = Arc::clone(&classifier);

    sched.add(
        Job::new_async("0 0 */6 * * *", move |_uuid, _l| {
            let pool = Arc::clone(&pool_for_job);
            let clf = Arc::clone(&classifier_for_job);
            Box::pin(async move {
                info!("Scheduled scrape starting...");
                match run_all_scrapers(&pool, &clf).await {
                    Ok(count) => info!("Scheduled scrape complete: {} new companies", count),
                    Err(e) => error!("Scheduled scrape failed: {}", e),
                }
            })
        })?
    ).await?;

    info!("Scheduler running. Next scrape in 6 hours.");
    sched.start().await?;

    // Keep running
    tokio::signal::ctrl_c().await?;
    info!("Shutting down scraper");

    Ok(())
}
