-- ============================================================
-- InsightIQ demo seed data
-- Passwords (all demo users): Password123!
-- ============================================================

-- Workspace
INSERT INTO workspaces (id, name) VALUES (1, 'Acme Corp Sales Team')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;
SELECT setval('workspaces_id_seq', (SELECT COALESCE(MAX(id), 1) FROM workspaces));

-- Users: admin / manager / rep
INSERT INTO users (id, workspace_id, full_name, email, password_hash, role) VALUES
(1, 1, 'Ava Admin',   'admin@insightiq.dev',   '$2b$10$GMuWrWzxFIVujMjLGjUw6eC5CAQyEIlbf/I5uCerH3TpCIVmiDu56', 'admin'),
(2, 1, 'Maya Manager','manager@insightiq.dev','$2b$10$GMuWrWzxFIVujMjLGjUw6eC5CAQyEIlbf/I5uCerH3TpCIVmiDu56', 'manager'),
(3, 1, 'Ray Rep',     'rep@insightiq.dev',    '$2b$10$GMuWrWzxFIVujMjLGjUw6eC5CAQyEIlbf/I5uCerH3TpCIVmiDu56', 'rep')
ON CONFLICT (id) DO UPDATE SET 
    workspace_id = EXCLUDED.workspace_id,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    role = EXCLUDED.role;
SELECT setval('users_id_seq', (SELECT COALESCE(MAX(id), 3) FROM users));

-- Sample plans (owned by rep)
INSERT INTO plans (id, workspace_id, owner_id, company_name, industry, status) VALUES
(1, 1, 3, 'Salesforce', 'Enterprise SaaS / CRM', 'finalized'),
(2, 1, 3, 'Snowflake',  'Data Cloud / Analytics', 'draft')
ON CONFLICT (id) DO UPDATE SET
    workspace_id = EXCLUDED.workspace_id,
    owner_id = EXCLUDED.owner_id,
    company_name = EXCLUDED.company_name,
    industry = EXCLUDED.industry,
    status = EXCLUDED.status;
SELECT setval('plans_id_seq', (SELECT COALESCE(MAX(id), 2) FROM plans));

-- Sections for Salesforce plan
INSERT INTO plan_sections (plan_id, section_key, title, content, sources) VALUES
(1, 'overview', 'Company Overview', '{"headline":"Salesforce is the global leader in cloud-based CRM, delivering a full customer-360 platform across sales, service, marketing and commerce.","revenue":"US$38.8B (FY2025)","employees":76000,"founded":1999,"headquarters":"San Francisco, CA","ipo":"NYSE: CRM"}', '[{"name":"Salesforce 10-K FY2025","type":"enterprise"},{"name":"Company website","type":"web"}]'),
(1, 'market_analysis', 'Market Analysis', '{"tam":"CRM software market is projected to reach US$100B+ by 2027 (11% CAGR).","trends":["AI copilots embedded in CRM workflows (Agentforce)","Shift to industry-specific clouds","Channel + ecosystem-led growth","Focus on margin expansion over top-line growth"],"position":"Clear market leader with ~23% CRM market share, though growth has decelerated to low-double-digit rates."}', '[{"name":"Gartner CRM Magic Quadrant 2025","type":"web"},{"name":"IDC Semi-Annual Software Tracker","type":"web"}]'),
(1, 'competitor_landscape', 'Competitor Landscape', '{"competitors":[{"name":"Microsoft Dynamics 365","strength":"Tight Office/Azure bundling, strong enterprise relationships","threat":"High — aggressively bundles CRM with Office 365 and Azure credits","differentiator":"Deep M365/Teams integration"},{"name":"HubSpot","strength":"Easy-to-use inbound platform, strong SMB adoption","threat":"Medium — moving upmarket with Breeze AI","differentiator":"Free tier + frictionless onboarding"},{"name":"Oracle Fusion CX","strength":"Strong ERP integration and large enterprise installed base","threat":"Medium — but weaker marketing/commerce play","differentiator":"Tight ERP data integration"},{"name":"SAP Customer Experience","strength":"Deep manufacturing/retail vertical expertise","threat":"Medium — ERP-centric bundling","differentiator":"Vertical depth in discrete manufacturing"}]}', '[{"name":"Gartner CRM Magic Quadrant 2025","type":"web"},{"name":"Mercury Research CRM Competitive Index","type":"enterprise"}]'),
(1, 'swot', 'SWOT Analysis', '{"strengths":["Category-defining brand and #1 CRM market share","Ecosystem of AppExchange, consulting partners and Trailblazer community","Agentforce AI positioned ahead of most peers"],"weaknesses":["Perceived price premium vs HubSpot/SMB tools","Large platform complexity creates onboarding friction","Dependence on the Americas region for majority of revenue"],"opportunities":["Untapped SMB/MM segment with leaner SKUs","Expanding Agentforce into service + commerce workflows","Cross-sell into data cloud and analytics"],"threats":["Microsoft bundling Dynamics into M365/Azure contracts","AI-native challengers (e.g. Copy.ai, new entrants)","Macro-driven elongation of enterprise sales cycles"]}', '[{"name":"Enterprise DB — Competitive Intel","type":"enterprise"},{"name":"Mercury Research SWOT database","type":"enterprise"}]')
ON CONFLICT (plan_id, section_key) DO UPDATE SET
    title = EXCLUDED.title,
    content = EXCLUDED.content,
    sources = EXCLUDED.sources;

-- Sections for Snowflake plan
INSERT INTO plan_sections (plan_id, section_key, title, content, sources) VALUES
(2, 'overview', 'Company Overview', '{"headline":"Snowflake operates a cloud-native data platform that separates storage from compute and powers data warehousing, data engineering, and AI workloads.","revenue":"US$3.8B (FY2025)","employees":7600,"founded":2012,"headquarters":"Bozeman, MT","ipo":"NYSE: SNOW"}', '[{"name":"Snowflake 10-K FY2025","type":"enterprise"},{"name":"Company website","type":"web"}]'),
(2, 'market_analysis', 'Market Analysis', '{"tam":"Data cloud / analytics market is expected to reach US$140B+ by 2028.","trends":["AI + unstructured data processing (Cortex)","Consumption-based pricing acceptance","Governance and interoperability as buying criteria"],"position":"Leader in cloud data warehousing but facing intense competition from Databricks."}', '[{"name":"Gartner Data Management 2025","type":"web"}]'),
(2, 'competitor_landscape', 'Competitor Landscape', '{"competitors":[{"name":"Databricks","strength":"AI/ML-first platform with strong open-source goodwill (Spark/Delta)","threat":"High — direct head-to-head for Lakehouse workloads","differentiator":"Unified analytics + AI on open formats"},{"name":"BigQuery (Google)","strength":"Serverless scale, tight Gemini AI integration","threat":"Medium-High — aggressive bundling","differentiator":"Deep GCP integration"},{"name":"Redshift (AWS)","strength":"Incumbent in AWS accounts","threat":"Medium — bundled with AWS contracts","differentiator":"AWS ecosystem lock-in"}]}', '[{"name":"Gartner Data Management 2025","type":"web"},{"name":"Enterprise DB — Competitive Intel","type":"enterprise"}]'),
(2, 'swot', 'SWOT Analysis', '{"strengths":["Best-in-class elastic scaling and multi-cloud support (AWS/Azure/GCP)","Strong balance sheet and industry-leading net revenue retention","Expanding Cortex AI feature set"],"weaknesses":["Premium pricing vs BigQuery/Redshift","Consumption uncertainty creates forecasting noise"],"opportunities":["Bring-your-own-LLM and AI workloads","Unstructured data and document AI","Deepening FinOps/Governance story"],"threats":["Databricks momentum in AI workloads","Open table formats (Iceberg/Delta) commoditizing storage","Cloud hyperscaler bundling"]}', '[{"name":"Enterprise DB — SWOT database","type":"enterprise"}]')
ON CONFLICT (plan_id, section_key) DO UPDATE SET
    title = EXCLUDED.title,
    content = EXCLUDED.content,
    sources = EXCLUDED.sources;

-- Sample conversation history for Salesforce plan
INSERT INTO messages (id, plan_id, user_id, role, content, meta) VALUES
(1, 1, 3, 'user', 'Generate an account plan for Salesforce', '{"intent":"generate_plan","company":"Salesforce"}'),
(2, 1, 3, 'assistant', 'Research complete. I have synthesized market analysis, competitor landscape, and a SWOT for Salesforce into your account plan. Open the plan to review.', '{"intent":"generate_plan"}')
ON CONFLICT (id) DO UPDATE SET
    plan_id = EXCLUDED.plan_id,
    user_id = EXCLUDED.user_id,
    role = EXCLUDED.role,
    content = EXCLUDED.content,
    meta = EXCLUDED.meta;
SELECT setval('messages_id_seq', (SELECT COALESCE(MAX(id), 2) FROM messages));

