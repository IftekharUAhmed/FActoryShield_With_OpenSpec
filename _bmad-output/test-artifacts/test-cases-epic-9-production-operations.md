# Test Cases: Epic 9 — Production Operations & Deployment

**Source of truth:** `_bmad-output/planning-artifacts/epics.md` (Epic 9, Stories 9.1–9.7)
**Priority scheme:** same as Epics 1–8 — P0 = security/confidentiality/authorization/audit-integrity/data-loss; P1 = core workflow correctness; P2 = secondary/filtering/non-critical validation; P3 = cosmetic/rare edge cases.
**Scope note:** Epic 9 is an ops/infrastructure epic with no end-user UI (N/A for frontend, not blocked-pending-Figma like other epics). All cases are backend/infra-level, sourced only from names/fields/behaviors stated verbatim in epics.md.
**Epic-level blocker, carried into Story 9.6 specifically:** the epic depends on OPS-1 (RTO/RPO and backup frequency/retention targets), an unresolved CRITICAL blocker owned by PM + Architect, pre-launch. Per explicit instruction, Story 9.6 is output below as a single placeholder row with no fabricated ACs, test data, or expected results — see that story's section for the exact required wording.
**Tiering note carried from epics.md:** Epic 9 is not a full-targeted-check tier. Story 9.2 got the audit-monitoring exception check (NFR4/NFR9 both call out audit-writer monitoring as distinct from general observability). Stories 9.3, 9.5, and 9.7 are drafted directly from the PRD with no prior code-level verification — treated below as standard new-capability test cases, per instruction.

---

## Story 9.1: CI/CD deployment pipeline and environment configuration

**User Story:** As an Ops/SRE engineer, I want environment-specific configuration, secrets, and automated deployment, So that production releases aren't manual, ad hoc, or dependent on committed dev secrets.

**Note:** derived from the epic's own goal statement and PRD §17, not a separately-numbered FR/NFR. Reuses Story 1.4's already-established finding — the JWT secret checked into `appsettings.json` and demo-login's missing environment gate (fixed in Story 1.4 at the code level) are the concrete instances of exactly the gap this story addresses at the infrastructure level.

### TC-9.1-001

| Field | Value |
|---|---|
| Test Case ID | TC-9.1-001 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.1 |
| User Story | As an Ops/SRE engineer, I want environment-specific configuration, secrets, and automated deployment, so that production releases aren't manual, ad hoc, or dependent on committed dev secrets. |
| Acceptance Criteria Reference | "Given a production deployment, When the application starts, Then all secrets (JWT signing key, DB connection string, Redis connection string) are sourced from environment-specific configuration/secret management, never from a committed appsettings.json value." |
| Test Case Title | Production application startup sources the JWT signing key from environment-specific secret management, never a committed appsettings.json value |
| Preconditions | A production deployment is configured with the JWT signing key stored only in environment-specific secret management (not in source-committed config). |
| Test Steps | 1. Start the application in the production environment.<br>2. Inspect the JWT signing key actually in use at runtime.<br>3. Inspect the committed `appsettings.json` (and any environment-specific committed variants) to confirm no signing key value is present there. |
| Test Data | JWT signing key: sourced from environment-specific secret management (e.g. a secrets manager or environment variable), representative valid value. |
| Expected Result | The application starts using the JWT signing key sourced from secret management. No JWT signing key value is present in any committed configuration file. |
| Priority | P0 — a committed JWT signing key is a severe credential-leak/authentication-bypass risk; this is exactly the class of gap Story 1.4 already fixed at the code level, now extended to the infrastructure level |
| Automation Candidate | Yes |

### TC-9.1-002

| Field | Value |
|---|---|
| Test Case ID | TC-9.1-002 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.1 |
| User Story | As an Ops/SRE engineer, I want environment-specific configuration, secrets, and automated deployment, so that production releases aren't manual, ad hoc, or dependent on committed dev secrets. |
| Acceptance Criteria Reference | "Given a production deployment, When the application starts, Then all secrets (JWT signing key, DB connection string, Redis connection string) are sourced from environment-specific configuration/secret management, never from a committed appsettings.json value." |
| Test Case Title | Production application startup sources the DB connection string from environment-specific secret management, never a committed appsettings.json value |
| Preconditions | A production deployment is configured with the DB connection string stored only in environment-specific secret management. |
| Test Steps | 1. Start the application in the production environment.<br>2. Inspect the DB connection string actually in use at runtime.<br>3. Inspect committed configuration files to confirm no connection string value is present there. |
| Test Data | DB connection string: sourced from environment-specific secret management, representative valid value. |
| Expected Result | The application starts using the DB connection string sourced from secret management. No connection string value is present in any committed configuration file. |
| Priority | P0 — a leaked DB connection string is a severe data-breach risk |
| Automation Candidate | Yes |

### TC-9.1-003

| Field | Value |
|---|---|
| Test Case ID | TC-9.1-003 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.1 |
| User Story | As an Ops/SRE engineer, I want environment-specific configuration, secrets, and automated deployment, so that production releases aren't manual, ad hoc, or dependent on committed dev secrets. |
| Acceptance Criteria Reference | "Given a production deployment, When the application starts, Then all secrets (JWT signing key, DB connection string, Redis connection string) are sourced from environment-specific configuration/secret management, never from a committed appsettings.json value." |
| Test Case Title | Production application startup sources the Redis connection string from environment-specific secret management, never a committed appsettings.json value |
| Preconditions | A production deployment is configured with the Redis connection string stored only in environment-specific secret management. |
| Test Steps | 1. Start the application in the production environment.<br>2. Inspect the Redis connection string actually in use at runtime.<br>3. Inspect committed configuration files to confirm no connection string value is present there. |
| Test Data | Redis connection string: sourced from environment-specific secret management, representative valid value. |
| Expected Result | The application starts using the Redis connection string sourced from secret management. No connection string value is present in any committed configuration file. |
| Priority | P0 — third named secret; same class of credential-leak risk as TC-9.1-001/002 |
| Automation Candidate | Yes |

### TC-9.1-004

| Field | Value |
|---|---|
| Test Case ID | TC-9.1-004 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.1 |
| User Story | As an Ops/SRE engineer, I want environment-specific configuration, secrets, and automated deployment, so that production releases aren't manual, ad hoc, or dependent on committed dev secrets. |
| Acceptance Criteria Reference | "Given a code change is merged, When the CI/CD pipeline runs, Then it builds, runs migrations, and deploys without manual intervention, with a documented rollback procedure." |
| Test Case Title | A merged code change triggers the CI/CD pipeline to build, run migrations, and deploy without manual intervention |
| Preconditions | A code change is merged to the deployment branch. |
| Test Steps | 1. Merge a representative code change.<br>2. Observe the CI/CD pipeline's execution.<br>3. Confirm no manual step was required to build, run migrations, or deploy. |
| Test Data | Code change: representative valid change (e.g. a minor, low-risk commit). |
| Expected Result | The pipeline builds the application, runs database migrations, and deploys to the target environment, all without manual intervention. |
| Priority | P1 — deployment-automation/operational-reliability correctness; failure here is an ops-efficiency issue, not itself a security leak or data loss |
| Automation Candidate | Yes |

### TC-9.1-005

| Field | Value |
|---|---|
| Test Case ID | TC-9.1-005 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.1 |
| User Story | As an Ops/SRE engineer, I want environment-specific configuration, secrets, and automated deployment, so that production releases aren't manual, ad hoc, or dependent on committed dev secrets. |
| Acceptance Criteria Reference | "Given a code change is merged, When the CI/CD pipeline runs, Then it builds, runs migrations, and deploys without manual intervention, with a documented rollback procedure." |
| Test Case Title | The CI/CD pipeline's documented rollback procedure successfully reverts a deployment to the previous working state |
| Preconditions | A deployment has completed, and a documented rollback procedure exists for the pipeline. |
| Test Steps | 1. Execute the documented rollback procedure against the current deployment.<br>2. Confirm the environment is restored to the previous working version. |
| Test Data | Rollback procedure: the documented procedure for this pipeline. |
| Expected Result | The rollback procedure executes successfully and correctly restores the previous working deployment state. |
| Priority | P1 — operational-resilience correctness; important for recoverability but not itself a security/audit/confidentiality control |
| Automation Candidate | Yes |

---

## Story 9.2: Audit write path durability and separate monitoring (NFR4) — confirmed gap: no separation exists today

**User Story:** As Monitoring Governance and Ops, I want the audit write path monitored separately from general application logs, So that an audit-writer degradation is never lost in normal log noise.

**Note:** confirmed gap, not assumed — `Program.cs`'s Serilog setup was checked directly: one pipeline, one set of sinks (Console + File), no distinction between audit writes and general logs anywhere today. This builds on Epic 8's Story 8.2 already-atomic write guarantee — that story ensures audit failures aren't silent to the *operation*; this story ensures they're not silent to *Ops*. The cases below test the new separation directly.

### TC-9.2-001

| Field | Value |
|---|---|
| Test Case ID | TC-9.2-001 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.2 |
| User Story | As Monitoring Governance and Ops, I want the audit write path monitored separately from general application logs, so that an audit-writer degradation is never lost in normal log noise. |
| Acceptance Criteria Reference | "Given a TimelineEvent or ConfigAuditLog write succeeds or fails, When it's logged, Then it's tagged/routed distinctly from general application logs (e.g., a dedicated Serilog sub-logger or metric), queryable/alertable separately — new work, no such separation exists today." |
| Test Case Title | A successful TimelineEvent write is logged via a distinct, separately-queryable audit-monitoring channel |
| Preconditions | A domain action that writes a TimelineEvent occurs (e.g. incident creation). |
| Test Steps | 1. Trigger the TimelineEvent write.<br>2. Query the dedicated audit-monitoring channel (sub-logger/metric) for this event.<br>3. Confirm it is not indistinguishably mixed into the general application log stream. |
| Test Data | Domain action: incident creation, producing a TimelineEvent write. |
| Expected Result | The successful TimelineEvent write is tagged/routed through a dedicated audit-monitoring channel, queryable separately from general application logs. |
| Priority | P0 — a failure here means audit-writer health is invisible to Ops as a distinct signal, undermining the "never lost in normal log noise" purpose this story exists to deliver |
| Automation Candidate | Yes |

### TC-9.2-002

| Field | Value |
|---|---|
| Test Case ID | TC-9.2-002 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.2 |
| User Story | As Monitoring Governance and Ops, I want the audit write path monitored separately from general application logs, so that an audit-writer degradation is never lost in normal log noise. |
| Acceptance Criteria Reference | "Given a TimelineEvent or ConfigAuditLog write succeeds or fails, When it's logged, Then it's tagged/routed distinctly from general application logs ..., queryable/alertable separately ..." |
| Test Case Title | A failed TimelineEvent write is logged via the distinct audit-monitoring channel and is alertable as an audit-write failure |
| Preconditions | A domain action that would write a TimelineEvent is engineered to fail (e.g. a simulated constraint violation). |
| Test Steps | 1. Trigger the domain action with the engineered TimelineEvent write failure.<br>2. Query the dedicated audit-monitoring channel for a record of this failure.<br>3. Confirm it is specifically identifiable/alertable as an audit-write failure, not lost in general error logs. |
| Test Data | Domain action: engineered TimelineEvent write failure. |
| Expected Result | The failed write is tagged/routed through the dedicated audit-monitoring channel, specifically queryable/alertable as an audit-write failure. |
| Priority | P0 — this is the more critical half of the story: a failed audit write silently blending into general logs means Ops never notices audit-writer degradation, the exact failure mode this story exists to prevent |
| Automation Candidate | Yes |

### TC-9.2-003

| Field | Value |
|---|---|
| Test Case ID | TC-9.2-003 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.2 |
| User Story | As Monitoring Governance and Ops, I want the audit write path monitored separately from general application logs, so that an audit-writer degradation is never lost in normal log noise. |
| Acceptance Criteria Reference | "Given a TimelineEvent or ConfigAuditLog write succeeds or fails, When it's logged, Then it's tagged/routed distinctly from general application logs ..." |
| Test Case Title | A successful ConfigAuditLog write is logged via a distinct, separately-queryable audit-monitoring channel |
| Preconditions | An admin config-changing action that writes a ConfigAuditLog entry occurs. |
| Test Steps | 1. Trigger the ConfigAuditLog write.<br>2. Query the dedicated audit-monitoring channel for this event. |
| Test Data | Admin action: a representative config-write producing a ConfigAuditLog entry. |
| Expected Result | The successful ConfigAuditLog write is tagged/routed through the dedicated audit-monitoring channel, queryable separately from general application logs. |
| Priority | P0 — mirrors TC-9.2-001 for the second named audit-write type |
| Automation Candidate | Yes |

### TC-9.2-004

| Field | Value |
|---|---|
| Test Case ID | TC-9.2-004 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.2 |
| User Story | As Monitoring Governance and Ops, I want the audit write path monitored separately from general application logs, so that an audit-writer degradation is never lost in normal log noise. |
| Acceptance Criteria Reference | "Given a TimelineEvent or ConfigAuditLog write succeeds or fails, When it's logged, Then it's tagged/routed distinctly from general application logs ..., queryable/alertable separately ..." |
| Test Case Title | A failed ConfigAuditLog write is logged via the distinct audit-monitoring channel and is alertable as an audit-write failure |
| Preconditions | An admin config-changing action that would write a ConfigAuditLog entry is engineered to fail. |
| Test Steps | 1. Trigger the admin action with the engineered ConfigAuditLog write failure.<br>2. Query the dedicated audit-monitoring channel for a record of this failure. |
| Test Data | Admin action: engineered ConfigAuditLog write failure. |
| Expected Result | The failed write is tagged/routed through the dedicated audit-monitoring channel, specifically queryable/alertable as an audit-write failure. |
| Priority | P0 — mirrors TC-9.2-002 for the second named audit-write type |
| Automation Candidate | Yes |

### TC-9.2-005

| Field | Value |
|---|---|
| Test Case ID | TC-9.2-005 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.2 |
| User Story | As Monitoring Governance and Ops, I want the audit write path monitored separately from general application logs, so that an audit-writer degradation is never lost in normal log noise. |
| Acceptance Criteria Reference | "Given a TimelineEvent or ConfigAuditLog write succeeds or fails, When it's logged, Then it's tagged/routed distinctly from general application logs ..." (implies general, non-audit log entries are not miscategorized into the new channel). |
| Test Case Title | General (non-audit) application log entries are not tagged/routed into the new audit-monitoring channel |
| Preconditions | A non-audit application event occurs (e.g. a routine informational log entry unrelated to TimelineEvent/ConfigAuditLog writes). |
| Test Steps | 1. Trigger a representative general application log entry.<br>2. Query the dedicated audit-monitoring channel to confirm this entry is absent from it. |
| Test Data | General log entry: representative non-audit application event. |
| Expected Result | The general log entry does not appear in the audit-monitoring channel — the separation is genuinely two-way, not just audit logs additionally duplicated into a new channel while still mixed into the general one. |
| Priority | P1 — a precision/correctness check on the separation mechanism; false-positive tagging dilutes the new channel's usefulness, a usability issue rather than itself an audit-integrity gap |
| Automation Candidate | Yes |

---

## Story 9.3: Observability — metrics across the full stack (NFR9) — drafted directly from PRD, standard new-capability verification

**User Story:** As an Ops/SRE engineer, I want API, job, DB, file storage, notification delivery, and audit-writer metrics monitored, So that degradation in any subsystem is visible before it becomes an incident.

**Note:** drafted directly from PRD, no existing-code check performed beyond the audit-writer piece already covered in Story 9.2. Treated as standard new-capability test cases, per instruction.

### TC-9.3-001

| Field | Value |
|---|---|
| Test Case ID | TC-9.3-001 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.3 |
| User Story | As an Ops/SRE engineer, I want API, job, DB, file storage, notification delivery, and audit-writer metrics monitored, so that degradation in any subsystem is visible before it becomes an incident. |
| Acceptance Criteria Reference | "Given the application is running in production, When metrics are scraped/exported, Then API latency/error rates, DB health, file-storage (Epic 7) health, notification-delivery (Epic 6) success/failure rates, and audit-writer metrics (Story 9.2) are all observable in one monitoring surface." |
| Test Case Title | Metrics export includes API latency and error-rate metrics, observable in the monitoring surface |
| Preconditions | The application is running in production, serving API traffic. |
| Test Steps | 1. Generate representative API traffic, including at least one error response.<br>2. Scrape/export metrics.<br>3. Inspect the monitoring surface for API latency and error-rate data. |
| Test Data | API traffic: representative requests, including one deliberately erroring request. |
| Expected Result | API latency and error-rate metrics are observable in the monitoring surface, reflecting the generated traffic. |
| Priority | P1 — new observability-capability correctness; a visibility gap is an operational-reliability concern, not a leak or loss |
| Automation Candidate | Yes |

### TC-9.3-002

| Field | Value |
|---|---|
| Test Case ID | TC-9.3-002 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.3 |
| User Story | As an Ops/SRE engineer, I want API, job, DB, file storage, notification delivery, and audit-writer metrics monitored, so that degradation in any subsystem is visible before it becomes an incident. |
| Acceptance Criteria Reference | "... Then API latency/error rates, DB health, file-storage (Epic 7) health, notification-delivery (Epic 6) success/failure rates, and audit-writer metrics (Story 9.2) are all observable in one monitoring surface." |
| Test Case Title | Metrics export includes DB health metrics, observable in the monitoring surface |
| Preconditions | The application is running in production, connected to the database. |
| Test Steps | 1. Scrape/export metrics.<br>2. Inspect the monitoring surface for DB health data. |
| Test Data | N/A — DB health metrics under normal operating conditions. |
| Expected Result | DB health metrics are observable in the monitoring surface. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-9.3-003

| Field | Value |
|---|---|
| Test Case ID | TC-9.3-003 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.3 |
| User Story | As an Ops/SRE engineer, I want API, job, DB, file storage, notification delivery, and audit-writer metrics monitored, so that degradation in any subsystem is visible before it becomes an incident. |
| Acceptance Criteria Reference | "... Then API latency/error rates, DB health, file-storage (Epic 7) health, notification-delivery (Epic 6) success/failure rates, and audit-writer metrics (Story 9.2) are all observable in one monitoring surface." |
| Test Case Title | Metrics export includes file-storage (Epic 7) health metrics, observable in the monitoring surface |
| Preconditions | The application is running in production, with Epic 7's object storage integration active. |
| Test Steps | 1. Scrape/export metrics.<br>2. Inspect the monitoring surface for file-storage health data. |
| Test Data | N/A — file-storage health metrics under normal operating conditions. |
| Expected Result | File-storage health metrics are observable in the monitoring surface. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-9.3-004

| Field | Value |
|---|---|
| Test Case ID | TC-9.3-004 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.3 |
| User Story | As an Ops/SRE engineer, I want API, job, DB, file storage, notification delivery, and audit-writer metrics monitored, so that degradation in any subsystem is visible before it becomes an incident. |
| Acceptance Criteria Reference | "... Then API latency/error rates, DB health, file-storage (Epic 7) health, notification-delivery (Epic 6) success/failure rates, and audit-writer metrics (Story 9.2) are all observable in one monitoring surface." |
| Test Case Title | Metrics export includes notification-delivery (Epic 6) success/failure-rate metrics, observable in the monitoring surface |
| Preconditions | The application is running in production, with Epic 6's notification delivery mechanism active. |
| Test Steps | 1. Trigger representative notification deliveries, including at least one failure.<br>2. Scrape/export metrics.<br>3. Inspect the monitoring surface for notification-delivery success/failure-rate data. |
| Test Data | Notification deliveries: representative successes and at least one failure. |
| Expected Result | Notification-delivery success/failure-rate metrics are observable in the monitoring surface, reflecting the generated activity. |
| Priority | P1 |
| Automation Candidate | Yes |

### TC-9.3-005

| Field | Value |
|---|---|
| Test Case ID | TC-9.3-005 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.3 |
| User Story | As an Ops/SRE engineer, I want API, job, DB, file storage, notification delivery, and audit-writer metrics monitored, so that degradation in any subsystem is visible before it becomes an incident. |
| Acceptance Criteria Reference | "... Then API latency/error rates, DB health, file-storage (Epic 7) health, notification-delivery (Epic 6) success/failure rates, and audit-writer metrics (Story 9.2) are all observable in one monitoring surface." |
| Test Case Title | Audit-writer metrics (Story 9.2) are observable in the same unified monitoring surface alongside the other subsystem metrics |
| Preconditions | The application is running in production, with Story 9.2's dedicated audit-monitoring channel active. |
| Test Steps | 1. Trigger a TimelineEvent or ConfigAuditLog write.<br>2. Scrape/export metrics.<br>3. Inspect the monitoring surface for audit-writer metrics, alongside API/DB/file-storage/notification metrics in the same view. |
| Test Data | Audit write: representative TimelineEvent write. |
| Expected Result | Audit-writer metrics appear in the same unified monitoring surface as the other subsystems — confirms the "one monitoring surface" requirement specifically, distinct from Story 9.2's own separate-channel requirement: here the point is these metrics are also surfaced for unified ops visibility, not siloed away entirely. |
| Priority | P1 |
| Automation Candidate | Yes |

---

## Story 9.4: Durability guarantees across all write paths (NFR3) — DB-write regression, plus a forward-looking case dependent on Epic 7 shipping

**User Story:** As a platform stakeholder, I want incident, evidence, workflow-decision, and audit writes to be durable before a success response is returned, So that a client-visible "success" never masks a write that didn't actually persist.

**Note:** reuses Epic 8's Story 8.2 finding — incident/workflow/audit writes are already durable-before-response by construction (atomic `SaveChangesAsync`). Evidence durability additionally depends on Epic 7's object storage write completing before the API returns success; this story verifies that dependency is respected once Epic 7 ships, not a separate mechanism. Per instruction, TC-9.4-002 below is explicitly marked as dependent on Epic 7 shipping.

### TC-9.4-001

| Field | Value |
|---|---|
| Test Case ID | TC-9.4-001 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.4 |
| User Story | As a platform stakeholder, I want incident, evidence, workflow-decision, and audit writes to be durable before a success response is returned, so that a client-visible "success" never masks a write that didn't actually persist. |
| Acceptance Criteria Reference | "Given any incident/workflow/audit-writing operation, When it returns success to the caller, Then the write is already durably persisted — already true today for DB writes (Epic 8 Story 8.2) ..." |
| Test Case Title | An incident/workflow/audit-writing DB operation's write is already durably persisted at the moment success is returned to the caller |
| Preconditions | None beyond a running application connected to its database. |
| Test Steps | 1. Trigger an incident/workflow/audit-writing DB operation (e.g. incident creation).<br>2. At the instant the success response is returned, independently query the database directly (not via the same request/connection) to confirm the write is already present. |
| Test Data | Operation: representative incident creation. |
| Expected Result | The write is already durably persisted in the database at the moment success is returned — a client-visible "success" never masks a write that hasn't actually happened. This is a cross-epic regression on Epic 8's Story 8.2 atomic `SaveChangesAsync` guarantee, re-verified here from this story's own durability-contract angle. |
| Priority | P0 — a regression here means a client-visible "success" could mask a write that didn't actually persist, the exact failure mode this story exists to prevent; same severity class as Epic 8's TC-8.2-001 |
| Automation Candidate | Yes |

### TC-9.4-002

| Field | Value |
|---|---|
| Test Case ID | TC-9.4-002 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.4 |
| User Story | As a platform stakeholder, I want incident, evidence, workflow-decision, and audit writes to be durable before a success response is returned, so that a client-visible "success" never masks a write that didn't actually persist. |
| Acceptance Criteria Reference | "... and must hold for Epic 7's object storage writes too once built." |
| Test Case Title | An evidence-upload operation's Epic 7 object storage write is already durably persisted at the moment success is returned to the caller |
| Preconditions | **DEPENDENT ON EPIC 7 SHIPPING** — Epic 7's `IFileStorage`-based object storage write path (Story 7.1) must be implemented before this test case is executable. Until then, this case cannot be run and should be tracked as blocked-on-dependency, not failed or skipped for any other reason. |
| Test Steps | 1. Trigger an evidence-upload operation whose bytes are written via Epic 7's object storage integration.<br>2. At the instant the success response is returned, independently verify the object storage backend directly (not via the same request) to confirm the file bytes are already durably stored. |
| Test Data | Evidence upload: representative valid file, once Epic 7's storage endpoint exists. |
| Expected Result | The object storage write is already durably persisted at the moment success is returned — the same "success never masks an unpersisted write" guarantee extended to Epic 7's storage layer, once that layer exists. |
| Priority | P0 — same severity class as TC-9.4-001 (a masked, unpersisted "success" is direct evidence data loss), but this case is explicitly forward-looking and blocked until Epic 7 ships its object storage write path |
| Automation Candidate | Yes, once Epic 7's Story 7.1 is implemented — not executable before then |

---

## Story 9.5: Scalability targets (NFR5) — drafted directly from PRD, load-testing/infra-sizing, not code-correctness

**User Story:** As Ops/SRE, I want the platform to support multiple factories, departments, lines, and thousands of incidents per month, So that growth doesn't require an architecture rework.

**Note:** drafted directly from PRD, no existing-code check performed — this is a load-testing/infra-sizing story, not a code-correctness one. Treated as standard new-capability test cases, per instruction.

### TC-9.5-001

| Field | Value |
|---|---|
| Test Case ID | TC-9.5-001 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.5 |
| User Story | As Ops/SRE, I want the platform to support multiple factories, departments, lines, and thousands of incidents per month, so that growth doesn't require an architecture rework. |
| Acceptance Criteria Reference | "Given production-representative data volume (multiple factories, thousands of incidents/month), When load-tested, Then the system meets NFR2's performance targets (2s initial load, 5s dashboard refresh) at that volume." |
| Test Case Title | Under production-representative data volume, initial load time meets NFR2's 2-second target |
| Preconditions | The system is populated with production-representative data volume: multiple factories, departments, lines, and a data set representing thousands of incidents/month. |
| Test Steps | 1. Populate the system with the production-representative data volume.<br>2. Load-test the initial page/API load.<br>3. Measure the load time. |
| Test Data | Data volume: multiple factories, departments, lines; incident volume representative of thousands/month. |
| Expected Result | Initial load completes within 2 seconds at this data volume. |
| Priority | P1 — performance/scalability correctness; a miss here is a degraded-experience/capacity-planning issue, not a security or data-loss one |
| Automation Candidate | Yes |

### TC-9.5-002

| Field | Value |
|---|---|
| Test Case ID | TC-9.5-002 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.5 |
| User Story | As Ops/SRE, I want the platform to support multiple factories, departments, lines, and thousands of incidents per month, so that growth doesn't require an architecture rework. |
| Acceptance Criteria Reference | "Given production-representative data volume (multiple factories, thousands of incidents/month), When load-tested, Then the system meets NFR2's performance targets (2s initial load, 5s dashboard refresh) at that volume." |
| Test Case Title | Under production-representative data volume, dashboard refresh time meets NFR2's 5-second target |
| Preconditions | The system is populated with production-representative data volume, as in TC-9.5-001. |
| Test Steps | 1. Populate the system with the production-representative data volume.<br>2. Load-test a dashboard refresh operation.<br>3. Measure the refresh time. |
| Test Data | Data volume: same as TC-9.5-001. |
| Expected Result | Dashboard refresh completes within 5 seconds at this data volume. |
| Priority | P1 — second named performance target, tested independently since NFR2 specifies two distinct numeric thresholds |
| Automation Candidate | Yes |

---

## Story 9.6: Backup and recovery (NFR10) — BLOCKED, stub only, no acceptance criteria in epics.md

**User Story:** As Ops/SRE, I want tested backup and restore procedures for the database and evidence storage, So that data loss has a bounded, verified recovery path.

**Note:** explicitly blocked in epics.md, not written to completion. OPS-1 (RTO/RPO and backup frequency/retention targets) remains unresolved, owned by PM + Architect. epics.md states: "Writing concrete ACs here would fabricate numbers nobody has approved. This story is a stub: it exists to hold the FR's place in the coverage map and cannot be estimated or built until OPS-1 resolves." **Acceptance Criteria: none written — pending OPS-1. Placeholder only.** Per instruction, no ACs, test data, or expected results are fabricated below — a single placeholder row is output instead.

### TC-9.6-001

| Field | Value |
|---|---|
| Test Case ID | TC-9.6-001 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.6 |
| User Story | As Ops/SRE, I want tested backup and restore procedures for the database and evidence storage, so that data loss has a bounded, verified recovery path. |
| Acceptance Criteria Reference | None written in epics.md — pending OPS-1. Placeholder only. |
| Test Case Title | BLOCKED — pending OPS-1 resolution, no acceptance criteria defined in epics.md |
| Preconditions | N/A — cannot be defined without approved RTO/RPO and backup frequency/retention targets. |
| Test Steps | BLOCKED — pending OPS-1 resolution, no acceptance criteria defined in epics.md |
| Test Data | N/A — cannot be defined without approved RTO/RPO and backup frequency/retention targets. |
| Expected Result | BLOCKED — pending OPS-1 resolution, no acceptance criteria defined in epics.md |
| Priority | N/A — cannot be sized without approved targets |
| Automation Candidate | No |

---

## Story 9.7: Data retention policies (NFR11) — drafted directly from PRD, standard new-capability verification

**User Story:** As Ops/Compliance, I want retention policies configurable by incident category, evidence type, and regulatory requirement, So that data isn't kept longer (or deleted sooner) than compliance requires.

**Note:** reuses Epic 7's finding — evidence records already carry the metadata (evidence type, upload timestamp) a retention job needs; Epic 7 does not implement retention itself, this story does, consuming that metadata rather than re-deriving it. Drafted directly from PRD, no existing-code check performed, no retention mechanism exists today for this to extend.

### TC-9.7-001

| Field | Value |
|---|---|
| Test Case ID | TC-9.7-001 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.7 |
| User Story | As Ops/Compliance, I want retention policies configurable by incident category, evidence type, and regulatory requirement, so that data isn't kept longer (or deleted sooner) than compliance requires. |
| Acceptance Criteria Reference | "Given a configured retention policy per incident category/evidence type, When the retention period elapses, Then the applicable data is handled per policy (archived/deleted per regulatory requirement)." |
| Test Case Title | A configured "archive" retention policy for an incident category archives matching data once the retention period elapses |
| Preconditions | A retention policy is configured for a specific incident category, specifying "archive" as the action, with a defined retention period. |
| Test Steps | 1. Confirm data exists matching the configured incident category, with an upload/creation timestamp such that the retention period has elapsed.<br>2. Allow the retention job to run.<br>3. Inspect the data's resulting state. |
| Test Data | Retention policy: incident category = representative valid category, action = archive, retention period = representative valid duration (elapsed). |
| Expected Result | The matching data is archived per the configured policy. |
| Priority | P0 — retention/archival mishandling has direct legal-compliance consequences per this story's own stated purpose; incorrect archival is a data-governance failure |
| Automation Candidate | Yes |

### TC-9.7-002

| Field | Value |
|---|---|
| Test Case ID | TC-9.7-002 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.7 |
| User Story | As Ops/Compliance, I want retention policies configurable by incident category, evidence type, and regulatory requirement, so that data isn't kept longer (or deleted sooner) than compliance requires. |
| Acceptance Criteria Reference | "Given a configured retention policy per incident category/evidence type, When the retention period elapses, Then the applicable data is handled per policy (archived/deleted per regulatory requirement)." |
| Test Case Title | A configured "delete" retention policy for an evidence type deletes matching data once the retention period elapses |
| Preconditions | A retention policy is configured for a specific evidence type, specifying "delete" as the action, with a defined retention period. |
| Test Steps | 1. Confirm evidence data exists matching the configured evidence type, with an upload timestamp such that the retention period has elapsed.<br>2. Allow the retention job to run.<br>3. Inspect the data's resulting state. |
| Test Data | Retention policy: evidence type = representative valid type, action = delete, retention period = representative valid duration (elapsed). |
| Expected Result | The matching evidence data is deleted per the configured policy. |
| Priority | P0 — deletion is the more severe/irreversible of the two named actions; a compliance failure here is direct, irreversible data loss |
| Automation Candidate | Yes |

### TC-9.7-003

| Field | Value |
|---|---|
| Test Case ID | TC-9.7-003 |
| Epic | Epic 9: Production Operations & Deployment |
| User Story ID | Story 9.7 |
| User Story | As Ops/Compliance, I want retention policies configurable by incident category, evidence type, and regulatory requirement, so that data isn't kept longer (or deleted sooner) than compliance requires. |
| Acceptance Criteria Reference | "Given a configured retention policy per incident category/evidence type, When the retention period elapses, Then the applicable data is handled per policy ..." (implies data not yet past its retention period must remain untouched). |
| Test Case Title | Data not yet past its configured retention period is not archived or deleted prematurely when the retention job runs |
| Preconditions | A retention policy is configured for a specific incident category/evidence type. Data exists matching that category/type, but with a creation/upload timestamp such that the retention period has NOT yet elapsed. |
| Test Steps | 1. Allow the retention job to run while the data's retention period has not yet elapsed.<br>2. Inspect the data's resulting state. |
| Test Data | Retention policy: representative valid policy. Data: matching category/type, retention period not yet elapsed. |
| Expected Result | The data remains untouched — neither archived nor deleted. |
| Priority | P0 — premature archival/deletion is itself a data-loss/compliance failure mode; this is the "not deleted sooner than compliance requires" half of the story's own stated purpose |
| Automation Candidate | Yes |

---

## Summary

| Story | Test Case Count | P0 | P1 | P2 | P3 |
|---|---|---|---|---|---|
| Story 9.1 | 5 | 3 | 2 | 0 | 0 |
| Story 9.2 | 5 | 4 | 1 | 0 | 0 |
| Story 9.3 | 5 | 0 | 5 | 0 | 0 |
| Story 9.4 | 2 | 2 | 0 | 0 | 0 |
| Story 9.5 | 2 | 0 | 2 | 0 | 0 |
| Story 9.6 | **BLOCKED — 1 placeholder row, not counted toward coverage totals** | — | — | — | — |
| Story 9.7 | 3 | 3 | 0 | 0 | 0 |
| **Epic 9 Total (excluding Story 9.6)** | **22** | **12** | **10** | **0** | **0** |

**Story 9.6 status, called out explicitly rather than folded into the totals above:** Story 9.6 (Backup and Recovery, NFR10) has zero acceptance criteria in epics.md — it is explicitly blocked pending OPS-1 (RTO/RPO and backup frequency/retention targets), an unresolved CRITICAL blocker owned by PM + Architect. One placeholder row (TC-9.6-001) is output above with "BLOCKED — pending OPS-1 resolution, no acceptance criteria defined in epics.md" in both its Test Steps and Expected Result fields, Priority = N/A, and Automation Candidate = No. This placeholder is **not** included in the Epic 9 total or the P0/P1/P2/P3 breakdown above — counting it would misrepresent test coverage that doesn't exist yet. Real test cases for Story 9.6 can only be written once OPS-1 resolves and concrete RTO/RPO/retention numbers are approved.

**Priority reasoning, in short:** Story 9.1's secrets-sourcing cases (JWT signing key, DB connection string, Redis connection string) are P0 — a leaked credential in committed config is a severe, direct security risk, and this story is explicitly the infrastructure-level extension of the exact gap Story 1.4 already fixed at the code level. Story 9.2 is almost entirely P0 because its whole purpose is closing a confirmed observability gap with real audit-integrity consequences: an audit-writer degradation lost in general log noise means Governance/Ops never finds out an audit trail stopped being trustworthy. Story 9.4 is P0 for the same reason as Epic 8's Story 8.2 — a client-visible "success" masking an unpersisted write is direct data loss; its second case (TC-9.4-002) is explicitly marked as dependent on Epic 7 shipping, since Epic 7's object storage write path doesn't exist yet to test against. Story 9.7's retention-policy cases are all P0 because both directions of failure — archiving/deleting too early, or failing to archive/delete when required — are direct compliance/data-governance failures, matching this story's own stated purpose almost word-for-word. By contrast, Stories 9.3 (observability) and 9.5 (scalability/load-testing) are entirely P1 — real new capability, but a missing metric or a missed performance target is an operational-visibility or degraded-experience issue, not a leak, bypass, or loss.

All 22 real (non-blocked) test cases are marked Automation Candidate: Yes, except TC-9.4-002 which is explicitly gated on Epic 7 shipping first. Story 9.6's single placeholder row is marked Automation Candidate: No, since no acceptance criteria exist yet to automate against.
