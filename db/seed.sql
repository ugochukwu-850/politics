-- AI Training Job Tracker — Seed Data
-- 10 known AI training / data annotation platforms
-- Idempotent: ON CONFLICT (name) DO NOTHING

INSERT INTO companies (
    name,
    website,
    company_type,
    geographic_availability,
    is_generalist_platform,
    generalist_score,
    requires_specialized_degree,
    has_automated_onboarding,
    uses_micro_tasks,
    source,
    tags,
    founded_date,
    is_verified
) VALUES

-- 1. Outlier AI
(
    'Outlier AI',
    'https://outlier.ai',
    'generalist',
    ARRAY['global'],
    TRUE,
    0.92,
    FALSE,
    TRUE,
    TRUE,
    'manual',
    ARRAY['RLHF', 'prompt engineering', 'AI training', 'freelance', 'remote'],
    '2019-01-01',
    TRUE
),

-- 2. DataAnnotation.tech
(
    'DataAnnotation.tech',
    'https://dataannotation.tech',
    'generalist',
    ARRAY['global'],
    TRUE,
    0.90,
    FALSE,
    TRUE,
    FALSE,
    'manual',
    ARRAY['data annotation', 'RLHF', 'AI training', 'freelance'],
    '2022-01-01',
    TRUE
),

-- 3. Alignerr
(
    'Alignerr',
    'https://alignerr.com',
    'generalist',
    ARRAY['global'],
    TRUE,
    0.88,
    FALSE,
    TRUE,
    FALSE,
    'manual',
    ARRAY['RLHF', 'alignment', 'AI training', 'Labelbox'],
    '2023-06-01',
    TRUE
),

-- 4. Remotasks
(
    'Remotasks',
    'https://remotasks.com',
    'generalist',
    ARRAY['global'],
    TRUE,
    0.87,
    FALSE,
    TRUE,
    FALSE,
    'manual',
    ARRAY['data labeling', 'annotation', 'Scale AI', 'micro-tasks'],
    '2018-01-01',
    TRUE
),

-- 5. Scale AI
(
    'Scale AI',
    'https://scale.com',
    'generalist',
    ARRAY['global'],
    TRUE,
    0.80,
    FALSE,
    FALSE,
    FALSE,
    'manual',
    ARRAY['data labeling', 'RLHF', 'enterprise'],
    '2016-01-01',
    TRUE
),

-- 6. Surge AI
(
    'Surge AI',
    'https://surgehq.ai',
    'generalist',
    ARRAY['US', 'global'],
    TRUE,
    0.78,
    FALSE,
    TRUE,
    FALSE,
    'manual',
    ARRAY['NLP', 'data labeling', 'high-pay'],
    '2020-01-01',
    TRUE
),

-- 7. Appen
(
    'Appen',
    'https://appen.com',
    'generalist',
    ARRAY['global'],
    TRUE,
    0.75,
    FALSE,
    TRUE,
    FALSE,
    'manual',
    ARRAY['search relevance', 'content moderation', 'NLP'],
    '1996-01-01',
    TRUE
),

-- 8. Prolific
(
    'Prolific',
    'https://prolific.com',
    'generalist',
    ARRAY['global'],
    FALSE,
    0.60,
    FALSE,
    TRUE,
    FALSE,
    'manual',
    ARRAY['research', 'surveys', 'RLHF'],
    '2014-01-01',
    TRUE
),

-- 9. Labelbox
(
    'Labelbox',
    'https://labelbox.com',
    'generalist',
    ARRAY['global'],
    FALSE,
    0.55,
    FALSE,
    FALSE,
    FALSE,
    'manual',
    ARRAY['enterprise', 'data labeling', 'B2B'],
    '2018-01-01',
    TRUE
),

-- 10. Invisible Technologies
(
    'Invisible Technologies',
    'https://inv.tech',
    'generalist',
    ARRAY['global'],
    TRUE,
    0.82,
    FALSE,
    TRUE,
    FALSE,
    'manual',
    ARRAY['RLHF', 'process automation', 'AI training', 'remote'],
    '2015-01-01',
    TRUE
)

ON CONFLICT (name) DO NOTHING;

-- Seed application_tracking rows for every company that doesn't have one yet
INSERT INTO application_tracking (company_id, status)
SELECT id, 'not_applied'
FROM companies
ON CONFLICT (company_id) DO NOTHING;
