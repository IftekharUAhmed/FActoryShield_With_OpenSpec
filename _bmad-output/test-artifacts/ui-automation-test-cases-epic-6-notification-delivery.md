# UI Automation Test Cases (Draft) — Epic 6: Notification Delivery

**Design-only, pre-frontend.** See `ui-automation-test-cases-summary.md` for methodology, priority-assignment rule, Ready-vs-Pending-confirmation criteria, and the full rollup. No Playwright code or real locators here — no frontend exists yet.

**This epic:** 3 stories reviewed, 2 included (Story 6.2 skipped — see summary), 4 cases derived (2 Ready, 2 ⚠️ Pending screen confirmation).

---

### Story 6.1 — Notification delivery infrastructure — **Ready**

**Figma screen:** `NotificationPanel.tsx` — Confidence: Name-level only

#### UI-TC-6.1-01: Triggered notification appears in the recipient's panel
- **Priority:** P0
- **Steps:** 1. Trigger a notification-worthy event. 2. As the recipient, open the notification panel.
- **Expected result:** The notification appears in the panel.
- **Locator placeholder:** notification-panel list item; TBD.
- **Grounded in:** Story 6.1 AC — delivery-log record created on trigger.

#### UI-TC-6.1-02: Notification referencing a confidential incident never shows the reporter's identity
- **Priority:** P0
- **Steps:** 1. Trigger a notification tied to a confidential incident. 2. Open the notification panel.
- **Expected result:** The notification shows reference/category/severity, but no reporter identity field anywhere in its content — same discipline as Epic 1's Story 1.1 API-level rule, now checked at the rendered-notification level.
- **Locator placeholder:** notification content body; TBD.
- **Grounded in:** Story 6.1 AC — confidential-incident notification content excludes reporter identity fields.

---

### Story 6.3 — Non-mutable critical alerts and digesting (APR-10) — **⚠️ Pending screen confirmation (second-strongest candidate for a genuinely missing screen)**

**Figma screen:** gap-analysis flags this as conceptually distinct from `NotificationPanel.tsx` (which is most likely just the inbox/feed) — a mute/digest *preferences* screen may not exist anywhere in the inventory.

#### UI-TC-6.3-01: Critical notification's mute control is disabled or has no effect
- **Priority:** P0
- **Preconditions:** A notification is classified critical (SLA breach, compliance-relevant escalation).
- **Steps:** 1. Attempt to mute/disable this notification (assuming a mute control exists on screen at all).
- **Expected result:** The mute action is either unavailable/disabled for this category on screen, or attempting it has no effect — the notification continues to be delivered.
- **Locator placeholder:** mute-control element for a critical-category notification; entire preferences screen location unconfirmed.
- **Grounded in:** Story 6.3 AC — critical-category mute rejected or no-effect, enforced server-side.
- **⚠️ Pending screen confirmation:** this is gap-analysis's second-highest-priority candidate for a genuinely missing screen (after Epic 4's Story 4.7) — confirm a mute/preferences UI exists anywhere before treating this as more than a placeholder.

#### UI-TC-6.3-02: Non-critical notifications batch into a single digest
- **Priority:** P0
- **Preconditions:** Multiple non-critical notifications accumulate for a user within the configured digest window.
- **Steps:** 1. Wait for/trigger the digest job. 2. Open the notification panel.
- **Expected result:** The accumulated notifications appear as a single digest entry, not individually delivered.
- **Locator placeholder:** digest-entry element in the notification panel; TBD.
- **Grounded in:** Story 6.3 AC — digest job batches accumulated non-critical notifications.
