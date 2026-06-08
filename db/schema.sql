-- AI Training Job Tracker — PostgreSQL Schema
-- Idempotent: safe to run multiple times (IF NOT EXISTS throughout)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────
-- Table: companies
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS companies (
    id                        UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name                      TEXT         NOT NULL UNIQUE,
    website                   TEXT,
    description               TEXT,
    company_type              TEXT         CHECK (company_type IN ('generalist', 'domain_specific', 'hybrid', 'unknown')),
    domain_focus              TEXT,
    founded_date              DATE,
    discovered_at             TIMESTAMPTZ  DEFAULT NOW(),
    geographic_availability   TEXT[]       DEFAULT ARRAY['global'],
    is_generalist_platform    BOOLEAN      DEFAULT FALSE,
    generalist_score          FLOAT        DEFAULT 0.0,
    requires_specialized_degree BOOLEAN    DEFAULT FALSE,
    has_automated_onboarding  BOOLEAN      DEFAULT TRUE,
    uses_micro_tasks          BOOLEAN      DEFAULT FALSE,
    source                    TEXT         DEFAULT 'manual',
    source_url                TEXT,
    tags                      TEXT[]       DEFAULT ARRAY[]::TEXT[],
    raw_data                  JSONB        DEFAULT '{}',
    is_verified               BOOLEAN      DEFAULT FALSE,
    created_at                TIMESTAMPTZ  DEFAULT NOW(),
    updated_at                TIMESTAMPTZ  DEFAULT NOW()
);

-- ─────────────────────────────────────────────
-- Table: application_tracking
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS application_tracking (
    id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id        UUID        NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    status            TEXT        NOT NULL
                                  CHECK (status IN ('not_applied', 'applied', 'assessment', 'hired', 'rejected'))
                                  DEFAULT 'not_applied',
    applied_date      DATE,
    notes             TEXT,
    application_url   TEXT,
    next_action       TEXT,
    next_action_date  DATE,
    created_at        TIMESTAMPTZ DEFAULT NOW(),
    updated_at        TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (company_id)
);

-- ─────────────────────────────────────────────
-- Table: scrape_logs
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS scrape_logs (
    id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    source           TEXT        NOT NULL,
    started_at       TIMESTAMPTZ DEFAULT NOW(),
    completed_at     TIMESTAMPTZ,
    companies_found  INTEGER     DEFAULT 0,
    status           TEXT        DEFAULT 'running',
    error_message    TEXT
);

-- ─────────────────────────────────────────────
-- Trigger function: update updated_at on row change
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to companies
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'set_companies_updated_at'
    ) THEN
        CREATE TRIGGER set_companies_updated_at
        BEFORE UPDATE ON companies
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END;
$$;

-- Apply trigger to application_tracking
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_trigger
        WHERE tgname = 'set_application_tracking_updated_at'
    ) THEN
        CREATE TRIGGER set_application_tracking_updated_at
        BEFORE UPDATE ON application_tracking
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END;
$$;

-- ─────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_companies_discovered_at
    ON companies (discovered_at DESC);

CREATE INDEX IF NOT EXISTS idx_companies_company_type
    ON companies (company_type);

CREATE INDEX IF NOT EXISTS idx_companies_is_generalist_platform
    ON companies (is_generalist_platform);

CREATE INDEX IF NOT EXISTS idx_application_tracking_status
    ON application_tracking (status);
