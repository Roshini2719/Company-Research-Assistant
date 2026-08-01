-- ============================================================
-- InsightIQ - Company Research Assistant
-- Account Plan Generator
-- PostgreSQL Schema
-- Idempotent - Safe to Re-run
-- ============================================================


-- ============================================================
-- ENUM TYPES
-- ============================================================

DO $$ 
BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'manager', 'rep');
EXCEPTION 
    WHEN duplicate_object THEN NULL;
END $$;


DO $$ 
BEGIN
    CREATE TYPE plan_status AS ENUM ('draft', 'finalized', 'archived');
EXCEPTION 
    WHEN duplicate_object THEN NULL;
END $$;


DO $$ 
BEGIN
    CREATE TYPE clarification_status AS ENUM ('pending', 'resolved', 'dismissed');
EXCEPTION 
    WHEN duplicate_object THEN NULL;
END $$;



-- ============================================================
-- WORKSPACES
-- ============================================================

CREATE TABLE IF NOT EXISTS workspaces (

    id SERIAL PRIMARY KEY,

    name TEXT NOT NULL,

    created_at TIMESTAMPTZ 
        NOT NULL DEFAULT now()
);



-- ============================================================
-- USERS
-- RBAC: admin / manager / rep
-- ============================================================

CREATE TABLE IF NOT EXISTS users (

    id SERIAL PRIMARY KEY,

    workspace_id INTEGER NOT NULL
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    full_name TEXT NOT NULL,

    email TEXT NOT NULL UNIQUE,

    password_hash TEXT NOT NULL,

    role user_role 
        NOT NULL DEFAULT 'rep',

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT now()
);



CREATE INDEX IF NOT EXISTS idx_users_workspace
ON users(workspace_id);



-- ============================================================
-- ACCOUNT PLANS
-- ============================================================

CREATE TABLE IF NOT EXISTS plans (

    id SERIAL PRIMARY KEY,

    workspace_id INTEGER NOT NULL
        REFERENCES workspaces(id)
        ON DELETE CASCADE,


    owner_id INTEGER NOT NULL
        REFERENCES users(id)
        ON DELETE CASCADE,


    company_name TEXT NOT NULL,


    industry TEXT,


    status plan_status
        NOT NULL DEFAULT 'draft',


    created_at TIMESTAMPTZ
        NOT NULL DEFAULT now(),


    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT now()
);



CREATE INDEX IF NOT EXISTS idx_plans_workspace
ON plans(workspace_id);



CREATE INDEX IF NOT EXISTS idx_plans_owner
ON plans(owner_id);



-- ============================================================
-- PLAN SECTIONS
-- Stores generated research sections
-- ============================================================

CREATE TABLE IF NOT EXISTS plan_sections (

    id SERIAL PRIMARY KEY,


    plan_id INTEGER NOT NULL
        REFERENCES plans(id)
        ON DELETE CASCADE,


    section_key TEXT NOT NULL,


    title TEXT NOT NULL,


    content JSONB NOT NULL
        DEFAULT '{}'::jsonb,


    sources JSONB NOT NULL
        DEFAULT '[]'::jsonb,


    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT now(),


    UNIQUE(plan_id, section_key)

);



CREATE INDEX IF NOT EXISTS idx_plan_sections_plan
ON plan_sections(plan_id);



-- ============================================================
-- CHAT MESSAGES
-- AI conversation history
-- ============================================================

CREATE TABLE IF NOT EXISTS messages (

    id SERIAL PRIMARY KEY,


    plan_id INTEGER
        REFERENCES plans(id)
        ON DELETE CASCADE,


    user_id INTEGER NOT NULL
        REFERENCES users(id)
        ON DELETE CASCADE,


    role TEXT NOT NULL,
    -- user / assistant / system


    content TEXT NOT NULL,


    meta JSONB NOT NULL
        DEFAULT '{}'::jsonb,


    created_at TIMESTAMPTZ
        NOT NULL DEFAULT now()

);



CREATE INDEX IF NOT EXISTS idx_messages_plan
ON messages(plan_id);



CREATE INDEX IF NOT EXISTS idx_messages_user
ON messages(user_id);



-- ============================================================
-- CLARIFICATION QUESTIONS
-- AI generated follow-up questions
-- ============================================================

CREATE TABLE IF NOT EXISTS clarifications (

    id SERIAL PRIMARY KEY,


    plan_id INTEGER
        REFERENCES plans(id)
        ON DELETE CASCADE,


    user_id INTEGER NOT NULL
        REFERENCES users(id)
        ON DELETE CASCADE,


    question TEXT NOT NULL,


    entity TEXT NOT NULL,


    options JSONB NOT NULL
        DEFAULT '[]'::jsonb,


    resolved_option TEXT,


    status clarification_status
        NOT NULL DEFAULT 'pending',


    created_at TIMESTAMPTZ
        NOT NULL DEFAULT now(),


    resolved_at TIMESTAMPTZ

);



CREATE INDEX IF NOT EXISTS idx_clarifications_plan_status
ON clarifications(plan_id, status);



CREATE INDEX IF NOT EXISTS idx_clarifications_user
ON clarifications(user_id);



-- ============================================================
-- TRIGGER FUNCTION
-- Automatically update updated_at
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$

BEGIN

    NEW.updated_at = now();

    RETURN NEW;

END;

$$ LANGUAGE plpgsql;



DROP TRIGGER IF EXISTS update_plans_timestamp
ON plans;



CREATE TRIGGER update_plans_timestamp

BEFORE UPDATE ON plans

FOR EACH ROW

EXECUTE FUNCTION update_updated_at_column();



DROP TRIGGER IF EXISTS update_plan_sections_timestamp
ON plan_sections;



CREATE TRIGGER update_plan_sections_timestamp

BEFORE UPDATE ON plan_sections

FOR EACH ROW

EXECUTE FUNCTION update_updated_at_column();



-- ============================================================
-- v2 EXTENSIONS
-- ============================================================

-- Workspace OAuth and CRM configurations (mock integrations)
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS pbi_client_id TEXT;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS pbi_workspace_id TEXT;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS crm_client_id TEXT;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS crm_instance_url TEXT;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS crm_type TEXT; -- 'salesforce' or 'hubspot'

-- Account Signals & Trigger Tracking
CREATE TABLE IF NOT EXISTS signals (
    id SERIAL PRIMARY KEY,
    plan_id INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    source TEXT NOT NULL,          -- e.g., 'SEC 10-K', 'News Wire', 'CFO Turnover Feed'
    type TEXT NOT NULL,            -- e.g., 'executive_turnover', 'sec_filing', 'funding', 'tech_change'
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    date_detected TIMESTAMPTZ NOT NULL DEFAULT now(),
    status TEXT NOT NULL DEFAULT 'unread' -- 'unread', 'read', 'dismissed'
);

CREATE INDEX IF NOT EXISTS idx_signals_plan
ON signals(plan_id);

-- Visual Buying Committee & Relationship Mapper
CREATE TABLE IF NOT EXISTS buying_committee (
    id SERIAL PRIMARY KEY,
    plan_id INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    role TEXT NOT NULL,            -- e.g., 'CFO', 'VP of Engineering', 'Director of IT'
    category TEXT NOT NULL,        -- 'champion', 'economic_buyer', 'blocker', 'end_user'
    influence_level TEXT NOT NULL, -- 'High', 'Medium', 'Low'
    sentiment TEXT NOT NULL,       -- 'Positive', 'Neutral', 'Negative'
    crm_contact_id TEXT,
    warm_path TEXT,                -- e.g., 'Ray Rep -> Maya Manager -> Former Colleague'
    parent_id INTEGER REFERENCES buying_committee(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_buying_committee_plan
ON buying_committee(plan_id);

-- AI Pitch & Executive Roleplay Sandbox Sessions
CREATE TABLE IF NOT EXISTS roleplay_sessions (
    id SERIAL PRIMARY KEY,
    plan_id INTEGER NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    persona_name TEXT NOT NULL,
    persona_role TEXT NOT NULL,    -- e.g., 'CEO', 'CFO', 'CTO'
    transcript JSONB NOT NULL DEFAULT '[]'::jsonb,
    feedback JSONB NOT NULL DEFAULT '{}'::jsonb,
    score INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_roleplay_sessions_plan
ON roleplay_sessions(plan_id);

-- ============================================================
-- END OF SCHEMA
-- ============================================================