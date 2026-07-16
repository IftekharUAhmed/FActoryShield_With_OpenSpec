# UI Automation Test Cases (Draft) — Epic 2: Reporter Incident Submission

**Design-only, pre-frontend.** See `ui-automation-test-cases-summary.md` for methodology, priority-assignment rule, Ready-vs-Pending-confirmation criteria, and the full rollup. No Playwright code or real locators here — no frontend exists yet.

**This epic:** 8 stories reviewed, 7 included (Story 2.8 skipped — see summary), 12 cases derived (8 Ready, 4 ⚠️ Pending screen confirmation).

---

### Story 2.1 — Quick incident submission (REP-02) — **Ready**

**Figma screen:** `ReportIncident.tsx` — Confidence: Name-level only

#### UI-TC-2.1-01: Complete submission succeeds and produces a traceable confirmation
- **Priority:** P0
- **Preconditions:** Reporter is on the incident submission form.
- **Steps:** 1. Fill in all required fields (factory, category, severity, description, observed time). 2. Submit.
- **Expected result:** Submission succeeds; a unique reference and `Submitted` status are shown to the Reporter.
- **Locator placeholder:** submission form fields, submit button, confirmation reference display; TBD.
- **Grounded in:** Story 2.1 AC — required fields present → one incident created with reference/status/timestamp.

#### UI-TC-2.1-02: Missing/invalid required field blocks submission with field-level errors
- **Priority:** P0
- **Steps:** 1. Leave the description empty (or select an unrecognized category, if the UI allows it). 2. Submit.
- **Expected result:** Submission is blocked; field-level validation errors are shown next to the offending field(s); no confirmation/reference is produced.
- **Locator placeholder:** per-field validation error elements; TBD.
- **Grounded in:** Story 2.1 AC — missing/invalid required field → 400 with field-level errors, no incident created.

---

### Story 2.2 — Entry mode configuration — login, guest, QR (REP-01) — **⚠️ Pending screen confirmation**

**Figma screen:** admin-side likely `Administration.tsx`/`IncidentConfig.tsx`; reporter-side effect shows as different states of `LoginPage.tsx`/`ReporterPortal.tsx` — no single dedicated "entry mode" screen (gap-analysis: Open question, high-confidence embed).

#### UI-TC-2.2-01: Reporter-side entry path reflects the factory's configured modes
- **Priority:** P0
- **Preconditions:** Factory/category configured with guest and QR entry enabled, login disabled.
- **Steps:** 1. Attempt to reach the submission flow without logging in, via the guest path. 2. Attempt via a QR-originated path.
- **Expected result:** Both paths succeed and reach the submission form. If login is separately attempted where it's disabled, the flow shows a clear, specific message (not a generic failure) that login entry isn't available for this factory/category.
- **Locator placeholder:** entry-mode selector/landing states on `LoginPage.tsx`/`ReporterPortal.tsx`; TBD.
- **Grounded in:** Story 2.2 AC — guest/QR-enabled factory accepts unauthenticated submission via those paths; login-only factory rejects unauthenticated attempts with a clear (non-generic-401) error.
- **⚠️ Pending screen confirmation:** confirm these reporter-side states actually live on `LoginPage.tsx`/`ReporterPortal.tsx` and aren't a dedicated screen that wasn't inventoried.

#### UI-TC-2.2-02: Admin entry-mode change takes effect without a deployment
- **Priority:** P0
- **Steps:** 1. As admin, change a factory's entry-mode configuration. 2. As a Reporter, immediately re-check which entry paths are available.
- **Expected result:** The new configuration is reflected immediately in the reporter-facing entry options, no deployment/delay needed.
- **Locator placeholder:** admin config toggle elements (screen TBD); reporter-facing entry option list.
- **Grounded in:** Story 2.2 AC — config change takes effect for subsequent submissions without a deployment.

---

### Story 2.3 — Evidence capture, workflow half (REP-03) — **⚠️ Pending screen confirmation**

**Figma screen:** likely a sub-section of `ReportIncident.tsx`, not standalone (gap-analysis: Open question, high-confidence embed).

#### UI-TC-2.3-01: Supported, within-limit file attaches successfully
- **Priority:** P0
- **Steps:** 1. On the submission form, attach a supported evidence file type within size limits. 2. Submit.
- **Expected result:** The evidence appears attached/listed against the incident with a "Pending" status indicator (not yet scanned — that's Epic 7, excluded from this set).
- **Locator placeholder:** file-attach control, attached-file list item, pending-status badge; TBD.
- **Grounded in:** Story 2.3 AC — supported file within limits → evidence record created, linked, status `Pending`.

#### UI-TC-2.3-02: Unsupported type or oversize file is rejected with a specific, named error
- **Priority:** P0
- **Steps:** 1. Attempt to attach a file of an unsupported type, or one over the size limit. 2. Observe the result.
- **Expected result:** A clear, specific error names the actual problem (type vs. size) — not a generic "upload failed" message. No evidence entry appears attached.
- **Locator placeholder:** inline file-rejection error element; TBD.
- **Grounded in:** Story 2.3 AC — unsupported/oversize file rejected with a clear error naming the specific problem, no evidence record created.
- **⚠️ Pending screen confirmation:** confirm this attach control is in fact embedded in `ReportIncident.tsx` and not a separate evidence-upload screen.

---

### Story 2.4 — Offline reporting and duplicate prevention (REP-04, NFR6) — **Ready**

**Figma screen:** `OfflineDrafts.tsx` — Confidence: Name-level only

#### UI-TC-2.4-01: Offline draft is queued locally with "Not Synced" status and later syncs without duplicating
- **Priority:** P0
- **Preconditions:** Reporter's device is offline (or simulated as such).
- **Steps:** 1. Submit an incident while offline. 2. Observe it appear in the Offline Drafts view with a "Not Synced" status. 3. Restore connectivity and trigger/allow sync.
- **Expected result:** The draft shows "Not Synced" while offline. After sync, exactly one incident exists server-side (no duplicate), and the draft's status updates to reflect the synced state.
- **Locator placeholder:** offline-drafts list item, "Not Synced" status badge, post-sync status update; TBD.
- **Grounded in:** Story 2.4 AC — `OfflineQueued` status transition; batch sync dedups already-synced entries, creates new ones with a `Submitted` transition.

#### UI-TC-2.4-02: Retried submission with the same idempotency context does not create a duplicate
- **Priority:** P0
- **Steps:** 1. Submit an incident. 2. Simulate a network-timeout-style retry of the identical submission.
- **Expected result:** The Reporter is shown the original incident's reference on the retried attempt — not a second reference, and no second entry appears anywhere the Reporter can see their submissions.
- **Locator placeholder:** confirmation reference display, consistent across the original and retried attempt.
- **Grounded in:** Story 2.4 AC — retried submission with matching idempotency key returns the original incident, no duplicate.

---

### Story 2.5 — QR and location prefill (REP-06) — **Ready**

**Figma screen:** `QRManagement.tsx` — Confidence: Name-level only

#### UI-TC-2.5-01: Valid QR code prefills location context automatically
- **Priority:** P0
- **Steps:** 1. Scan/resolve a valid, active, non-expired QR code. 2. Land on the submission form.
- **Expected result:** Factory/line/location fields are pre-populated from the QR context, without manual entry.
- **Locator placeholder:** prefilled factory/line/location field elements; TBD.
- **Grounded in:** Story 2.5 AC — valid QR resolves to asset's factory/line/location context.

#### UI-TC-2.5-02: Invalid/expired QR falls back to manual entry; QR-required factory blocks submission without one
- **Priority:** P0
- **Steps:** 1. Scan an invalid/expired/disabled QR code and observe the result. 2. In a factory/category configured to *require* QR (no manual fallback), attempt submission without a valid QR context.
- **Expected result:** Step 1 shows a clear error and still allows manual factory/location entry (where policy permits). Step 2 is rejected — submission is blocked with a message indicating QR context is required.
- **Locator placeholder:** QR-error message, manual-entry fallback fields, QR-required rejection message; TBD.
- **Grounded in:** Story 2.5 AC — invalid QR → 404 + manual fallback accepted; QR-required policy blocks submission without valid QR context.

---

### Story 2.6 — Confirmation and simplified status (REP-07) — **Ready**

**Figma screen:** `ReporterStatus.tsx`, `ReporterDashboard.tsx` — Confidence: Name-level only

#### UI-TC-2.6-01: Reporter sees reference, status, and timestamp after submitting
- **Priority:** P1
- **Steps:** 1. Submit an incident. 2. View the confirmation/status screen.
- **Expected result:** Reference, current status, and submission timestamp are all visible.
- **Locator placeholder:** confirmation reference/status/timestamp display elements; TBD.
- **Grounded in:** Story 2.6 AC — confirmation shows reference/status/timestamp.

#### UI-TC-2.6-02: Rejected incident shows the reason plus a permitted clarification/dispute action
- **Priority:** P1
- **Preconditions:** An Approver has rejected the incident with a reason (Epic 3).
- **Steps:** 1. As the Reporter, check the incident's status.
- **Expected result:** A simplified, reporter-appropriate status is shown along with the rejection reason and any permitted clarification/dispute action (button/link).
- **Locator placeholder:** rejection-reason display, clarification/dispute action element; TBD.
- **Grounded in:** Story 2.6 AC — reporter-facing status projection surfaces Epic 3's rejection reason + permitted next action.

---

### Story 2.7 — Report on behalf (REP-08) — **⚠️ Pending screen confirmation**

**Figma screen:** no distinct file — likely a field/toggle inside `ReportIncident.tsx` (gap-analysis: Open question, high-confidence embed).

#### UI-TC-2.7-01: Submission form supports a distinct "affected person" field from the submitter
- **Priority:** P0
- **Steps:** 1. As an authorized user, fill the submission form including a separate "filed on behalf of" / affected-person field. 2. Submit.
- **Expected result:** The incident reflects both the creator identity and the affected-person value as distinct fields, wherever that distinction is later surfaced (e.g., detail view for authorized viewers).
- **Locator placeholder:** affected-person input field, distinct from any submitter/creator display; TBD.
- **Grounded in:** Story 2.7 AC — `SubmitterId` (creator) and `AffectedPersonReference` stored/shown as separate fields.

#### UI-TC-2.7-02: Unauthorized role cannot use the on-behalf-of option
- **Priority:** P0
- **Steps:** 1. As a role not authorized to file on behalf of others, attempt to use the affected-person field.
- **Expected result:** The field/option is either not offered on screen for this role, or attempting to submit with it populated is rejected with a clear permission message.
- **Locator placeholder:** conditional visibility/disabled state of the affected-person field by role; TBD.
- **Grounded in:** Story 2.7 AC — unauthorized role attempting on-behalf-of submission is rejected (gap explicitly called out as new work in this story).
- **⚠️ Pending screen confirmation:** confirm this is in fact a field on `ReportIncident.tsx` and not a separate flow.
