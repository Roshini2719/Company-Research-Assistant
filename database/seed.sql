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

-- Sections for Salesforce plan with Confidence Metadata
INSERT INTO plan_sections (plan_id, section_key, title, content, sources) VALUES
(1, 'overview', 'Company Overview', '{"headline":"Salesforce is the global leader in cloud-based CRM, delivering a full customer-360 platform across sales, service, marketing and commerce.","revenue":"US$38.8B (FY2025)","employees":76000,"founded":1999,"headquarters":"San Francisco, CA","ipo":"NYSE: CRM","confidence":{"headline":{"level":"High","source":"Salesforce Annual Review"},"revenue":{"level":"High","source":"SEC Form 10-K"},"employees":{"level":"High","source":"SEC Form 10-K"},"founded":{"level":"High","source":"Corporate Records"},"headquarters":{"level":"High","source":"Company website"},"ipo":{"level":"High","source":"NYSE registry"}}}', '[{"name":"Salesforce 10-K FY2025","type":"enterprise"},{"name":"Company website","type":"web"}]'),
(1, 'market_analysis', 'Market Analysis', '{"tam":"CRM software market is projected to reach US$100B+ by 2027 (11% CAGR).","trends":["AI copilots embedded in CRM workflows (Agentforce)","Shift to industry-specific clouds","Channel + ecosystem-led growth","Focus on margin expansion over top-line growth"],"position":"Clear market leader with ~23% CRM market share, though growth has decelerated to low-double-digit rates.","confidence":{"tam":{"level":"High","source":"IDC Market Tracker"},"trends":[{"level":"High","source":"Gartner Trend Analysis"},{"level":"Medium","source":"Forrester Analytics"},{"level":"High","source":"SaaS Benchmark Database"},{"level":"Medium","source":"WallStreet Consensus"}],"position":{"level":"High","source":"Gartner Magic Quadrant"}}}', '[{"name":"Gartner CRM Magic Quadrant 2025","type":"web"},{"name":"IDC Semi-Annual Software Tracker","type":"web"}]'),
(1, 'competitor_landscape', 'Competitor Landscape', '{"competitors":[{"name":"Microsoft Dynamics 365","strength":"Tight Office/Azure bundling, strong enterprise relationships","threat":"High — aggressively bundles CRM with Office 365 and Azure credits","differentiator":"Deep M365/Teams integration"},{"name":"HubSpot","strength":"Easy-to-use inbound platform, strong SMB adoption","threat":"Medium — moving upmarket with Breeze AI","differentiator":"Free tier + frictionless onboarding"},{"name":"Oracle Fusion CX","strength":"Strong ERP integration and large enterprise installed base","threat":"Medium — but weaker marketing/commerce play","differentiator":"Tight ERP data integration"},{"name":"SAP Customer Experience","strength":"Deep manufacturing/retail vertical expertise","threat":"Medium — ERP-centric bundling","differentiator":"Vertical depth in discrete manufacturing"}],"confidence":{"competitors":[{"level":"High","source":"Gartner CX Matrix"},{"level":"Medium","source":"G2 User Crowd Reviews"},{"level":"High","source":"Oracle Financial Reports"},{"level":"Medium","source":"SAP Ecosystem Analysis"}]}}', '[{"name":"Gartner CRM Magic Quadrant 2025","type":"web"},{"name":"Mercury Research CRM Competitive Index","type":"enterprise"}]'),
(1, 'swot', 'SWOT Analysis', '{"strengths":["Category-defining brand and #1 CRM market share","Ecosystem of AppExchange, consulting partners and Trailblazer community","Agentforce AI positioned ahead of most peers"],"weaknesses":["Perceived price premium vs HubSpot/SMB tools","Large platform complexity creates onboarding friction","Dependence on the Americas region for majority of revenue"],"opportunities":["Untapped SMB/MM segment with leaner SKUs","Expanding Agentforce into service + commerce workflows","Cross-sell into data cloud and analytics"],"threats":["Microsoft bundling Dynamics into M365/Azure contracts","AI-native challengers (e.g. Copy.ai, new entrants)","Macro-driven elongation of enterprise sales cycles"],"confidence":{"strengths":[{"level":"High","source":"IDC CRM Index"},{"level":"High","source":"AppExchange Registry"},{"level":"High","source":"Agentforce Pilot Feed"}],"weaknesses":[{"level":"Medium","source":"Customer Sentiment Surveys"},{"level":"Medium","source":"Enterprise Architect Reviews"},{"level":"Medium","source":"Financial geo breakdown"}],"opportunities":[{"level":"High","source":"Market Share Whitepapers"},{"level":"High","source":"Strategic growth directives"},{"level":"High","source":"Cross-sell projections"}],"threats":[{"level":"High","source":"Competitive Bundling Audits"},{"level":"Medium","source":"AI Startup Funding Tracker"},{"level":"High","source":"Enterprise Sales Cycle Monitor"}]}}', '[{"name":"Enterprise DB — Competitive Intel","type":"enterprise"},{"name":"Mercury Research SWOT database","type":"enterprise"}]')
ON CONFLICT (plan_id, section_key) DO UPDATE SET
    title = EXCLUDED.title,
    content = EXCLUDED.content,
    sources = EXCLUDED.sources;

-- Sections for Snowflake plan with Confidence Metadata
INSERT INTO plan_sections (plan_id, section_key, title, content, sources) VALUES
(2, 'overview', 'Company Overview', '{"headline":"Snowflake operates a cloud-native data platform that separates storage from compute and powers data warehousing, data engineering, and AI workloads.","revenue":"US$3.8B (FY2025)","employees":7600,"founded":2012,"headquarters":"Bozeman, MT","ipo":"NYSE: SNOW","confidence":{"headline":{"level":"High","source":"Snowflake Corporate Briefing"},"revenue":{"level":"High","source":"SEC Form 10-K"},"employees":{"level":"High","source":"SEC Form 10-K"},"founded":{"level":"High","source":"Corporate Registry"},"headquarters":{"level":"High","source":"Company contact page"},"ipo":{"level":"High","source":"NYSE List"}}}', '[{"name":"Snowflake 10-K FY2025","type":"enterprise"},{"name":"Company website","type":"web"}]'),
(2, 'market_analysis', 'Market Analysis', '{"tam":"Data cloud / analytics market is expected to reach US$140B+ by 2028.","trends":["AI + unstructured data processing (Cortex)","Consumption-based pricing acceptance","Governance and interoperability as buying criteria"],"position":"Leader in cloud data warehousing but facing intense competition from Databricks.","confidence":{"tam":{"level":"High","source":"Gartner Data Management Analysis"},"trends":[{"level":"High","source":"Cortex release logs"},{"level":"Medium","source":"Consumption usage telemetry"},{"level":"High","source":"Governance requirements study"}],"position":{"level":"Medium","source":"Competitive Data Warehouse index"}}}', '[{"name":"Gartner Data Management 2025","type":"web"}]'),
(2, 'competitor_landscape', 'Competitor Landscape', '{"competitors":[{"name":"Databricks","strength":"AI/ML-first platform with strong open-source goodwill (Spark/Delta)","threat":"High — direct head-to-head for Lakehouse workloads","differentiator":"Unified analytics + AI on open formats"},{"name":"BigQuery (Google)","strength":"Serverless scale, tight Gemini AI integration","threat":"Medium-High — aggressive bundling","differentiator":"Deep GCP integration"},{"name":"Redshift (AWS)","strength":"Incumbent in AWS accounts","threat":"Medium — bundled with AWS contracts","differentiator":"AWS ecosystem lock-in"}],"confidence":{"competitors":[{"level":"High","source":"Lakehouse Market Study"},{"level":"High","source":"GCP Ecosystem Audits"},{"level":"Medium","source":"AWS Account Surveys"}]}}', '[{"name":"Gartner Data Management 2025","type":"web"},{"name":"Enterprise DB — Competitive Intel","type":"enterprise"}]'),
(2, 'swot', 'SWOT Analysis', '{"strengths":["Best-in-class elastic scaling and multi-cloud support (AWS/Azure/GCP)","Strong balance sheet and industry-leading net revenue retention","Expanding Cortex AI feature set"],"weaknesses":["Premium pricing vs BigQuery/Redshift","Consumption uncertainty creates forecasting noise"],"opportunities":["Bring-your-own-LLM and AI workloads","Unstructured data and document AI","Deepening FinOps/Governance story"],"threats":["Databricks momentum in AI workloads","Open table formats (Iceberg/Delta) commoditizing storage","Cloud hyperscaler bundling"],"confidence":{"strengths":[{"level":"High","source":"Multi-cloud telemetry"},{"level":"High","source":"Annual Earnings report"},{"level":"High","source":"Cortex Feature Registry"}],"weaknesses":[{"level":"High","source":"Pricing model comparisons"},{"level":"Medium","source":"Quarterly guidance briefs"}],"opportunities":[{"level":"High","source":"AI Integration whitepaper"},{"level":"Medium","source":"Document processing telemetry"},{"level":"High","source":"Governance tools matrix"}],"threats":[{"level":"High","source":"Databricks Product Track"},{"level":"High","source":"Iceberg/Delta format trends"},{"level":"High","source":"Hyperscaler Bundling audits"}]}}', '[{"name":"Enterprise DB — SWOT database","type":"enterprise"}]')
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

-- Seed Predictive Signals for Salesforce (Plan 1)
INSERT INTO signals (id, plan_id, source, type, title, description, status) VALUES
(1, 1, 'SEC Form 8-K', 'executive_turnover', 'Salesforce CFO Departure', 'Salesforce Chief Financial Officer departed 6 days ago. The board initiated a transition program, potentially altering capital deployment budgets.', 'unread'),
(2, 1, 'Technographic Change Feed', 'tech_change', 'Salesforce Core Data Shift', 'Salesforce is migrating core analytics data warehouses to a scalable multi-cloud framework, indicating budget shifting toward cloud infrastructure services.', 'unread'),
(3, 1, 'Crunchbase News', 'funding', 'Agentforce US$200M Expansion Project', 'Approved US$200M internal funding to accelerate global Agentforce copilot scaling and deployments.', 'unread')
ON CONFLICT (id) DO UPDATE SET
    plan_id = EXCLUDED.plan_id,
    source = EXCLUDED.source,
    type = EXCLUDED.type,
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    status = EXCLUDED.status;
SELECT setval('signals_id_seq', (SELECT COALESCE(MAX(id), 3) FROM signals));

-- Seed Predictive Signals for Snowflake (Plan 2)
INSERT INTO signals (id, plan_id, source, type, title, description, status) VALUES
(4, 2, 'SEC Form 8-K', 'executive_turnover', 'Snowflake CEO Change', 'Snowflake transitioned to a new chief executive, accelerating investments into unified AI applications (Cortex).', 'unread'),
(5, 2, 'Technographic Change Feed', 'tech_change', 'Apache Iceberg Acceleration', 'Snowflake experienced a 45% surge in client Apache Iceberg open table integrations, reducing lock-in storage concerns.', 'unread')
ON CONFLICT (id) DO UPDATE SET
    plan_id = EXCLUDED.plan_id,
    source = EXCLUDED.source,
    type = EXCLUDED.type,
    title = EXCLUDED.title,
    description = EXCLUDED.description,
    status = EXCLUDED.status;
SELECT setval('signals_id_seq', (SELECT COALESCE(MAX(id), 5) FROM signals));

-- Seed Buying Committee for Salesforce (Plan 1)
INSERT INTO buying_committee (id, plan_id, name, role, category, influence_level, sentiment, crm_contact_id, warm_path, parent_id) VALUES
(1, 1, 'Sarah Jenkins', 'Chief Financial Officer', 'economic_buyer', 'High', 'Neutral', 'con_82736', 'Maya Manager -> Former Colleague at Oracle', NULL),
(2, 1, 'John Doe', 'VP of Engineering', 'champion', 'High', 'Positive', 'con_12739', 'Ray Rep -> Former Colleague at Snowflake', NULL),
(3, 1, 'David Blocker', 'Security Director', 'blocker', 'Medium', 'Negative', 'con_28374', 'Maya Manager -> Shared security network connection', NULL),
(4, 1, 'Emily Smith', 'Lead Platform Architect', 'end_user', 'Low', 'Positive', 'con_39281', 'Ray Rep -> LinkedIn warm intro', NULL)
ON CONFLICT (id) DO UPDATE SET
    plan_id = EXCLUDED.plan_id,
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    category = EXCLUDED.category,
    influence_level = EXCLUDED.influence_level,
    sentiment = EXCLUDED.sentiment,
    crm_contact_id = EXCLUDED.crm_contact_id,
    warm_path = EXCLUDED.warm_path,
    parent_id = EXCLUDED.parent_id;

-- Seed Buying Committee for Snowflake (Plan 2)
INSERT INTO buying_committee (id, plan_id, name, role, category, influence_level, sentiment, crm_contact_id, warm_path, parent_id) VALUES
(5, 2, 'Robert Miller', 'Chief Financial Officer', 'economic_buyer', 'High', 'Neutral', 'con_92813', 'Maya Manager -> Oracle contact', NULL),
(6, 2, 'Alice Smith', 'VP of Cloud Engineering', 'champion', 'High', 'Positive', 'con_82739', 'Ray Rep -> Snowflake contact', NULL)
ON CONFLICT (id) DO UPDATE SET
    plan_id = EXCLUDED.plan_id,
    name = EXCLUDED.name,
    role = EXCLUDED.role,
    category = EXCLUDED.category,
    influence_level = EXCLUDED.influence_level,
    sentiment = EXCLUDED.sentiment,
    crm_contact_id = EXCLUDED.crm_contact_id,
    warm_path = EXCLUDED.warm_path,
    parent_id = EXCLUDED.parent_id;

-- Establish parents
UPDATE buying_committee SET parent_id = 1 WHERE id = 2 OR id = 3;
UPDATE buying_committee SET parent_id = 2 WHERE id = 4;
UPDATE buying_committee SET parent_id = 5 WHERE id = 6;
SELECT setval('buying_committee_id_seq', (SELECT COALESCE(MAX(id), 6) FROM buying_committee));

-- Seed Clarifications for Salesforce (Plan 1)
INSERT INTO clarifications (id, plan_id, user_id, question, entity, options, status, created_at) VALUES
(1, 1, 3, 'We found conflicting annual revenue reports for Salesforce for FY2024. Please select the correct source.', 'overview', '[{"label": "Option A (Recommended)", "value": "US$38.8B (Calculated from core product lines)", "source": "SEC Form 10-K Filing"}, {"label": "Option B", "value": "US$41.2B (Includes one-time cloud partner credits)", "source": "Press Release Announcement"}]', 'pending', now())
ON CONFLICT (id) DO UPDATE SET
    plan_id = EXCLUDED.plan_id,
    user_id = EXCLUDED.user_id,
    question = EXCLUDED.question,
    entity = EXCLUDED.entity,
    options = EXCLUDED.options,
    status = EXCLUDED.status;
SELECT setval('clarifications_id_seq', (SELECT COALESCE(MAX(id), 1) FROM clarifications));
