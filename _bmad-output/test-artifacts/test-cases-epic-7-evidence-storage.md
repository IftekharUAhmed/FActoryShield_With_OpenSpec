# Test Cases: Epic 7 — Evidence & Object Storage

**Source of truth:** `_bmad-output/planning-artifacts/epics.md` (Epic 7, Stories 7.1–7.3)
**Priority scheme:** same as Epics 1–6 — P0 = security/confidentiality/authorization/audit-integrity/data-loss; P1 = core workflow correctness; P2 = secondary/filtering/non-critical validation; P3 = cosmetic/rare edge cases.
**Scope note:** Epic 7 has no frontend stories (blocked pending Figma access). All cases are backend/API-level, workflow-action language, sourced only from names/fields/behaviors stated verbatim in epics.md.
**Entity-reuse note, per instruction:** this epic extends the evidence entity created in Epic 2's Story 2.3 (and shared, not duplicated, by Epic 4's Story 4.5) with real storage key, hash, malware-scan-status, and retry fields. Entity creation, incident linkage, and declared-metadata (filename/MIME type/size) validation are already fully covered by `test-cases-epic-2-reporter-submission.md` (Story 2.3) and `test-cases-epic-4-resolver-investigation-capa.md` (Story 4.5) — none of that is re-tested here. Every case below exercises only the genuinely new capability this epic introduces: actual byte storage, hash computation/verification, malware scanning, and retry/failure handling.
**Boundary clarification carried into this epic:** since no `IFormFile`/multipart handling existed before this epic, Stories 2.3/4.5 validated only declared metadata (filename, declared MIME type, declared size), not received file bytes. This epic is where actual multipart HTTP handling and byte storage are introduced for the first time — the cases below assume an evidence record already exists in `Pending` status (created by Story 2.3/4.5) and test what happens once real bytes arrive.

---

## Story 7.1: Object storage integration with hash verification — fully greenfield: IFormFile endpoint, IFileStorage abstraction, hash computation and re-verification

**User Story:** As a platform operator, I want uploaded evidence bytes durably stored in object storage with a verified content hash, So that evidence is retrievable and tamper-evident, not just a metadata row.

**Note:** confirmed greenfield — no object storage client, hashing utility, or multipart upload endpoint exists anywhere today. This story introduces the actual `IFormFile`-accepting endpoint, an `IFileStorage`-style abstraction, and SHA-256 (or equivalent) hash computation on upload. Per instruction, both a matching-hash retrieval and a deliberately-mismatched-hash scenario are tested explicitly below, since tamper/corruption detection is the story's core guarantee.

### TC-7.1-001

| Field | Value |
|---|---|
| Test Case ID | TC-7.1-001 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.1 |
| User Story | As a platform operator, I want uploaded evidence bytes durably stored in object storage with a verified content hash, so that evidence is retrievable and tamper-evident, not just a metadata row. |
| Acceptance Criteria Reference | "Given an evidence record exists in Pending status (created by Story 2.3/4.5) and the actual file bytes are now uploaded, When the upload completes, Then the file is stored via the IFileStorage abstraction, its content hash is computed and stored, and the evidence record's status moves to the next stage (e.g., Stored/PendingScan) — all new, nothing like this exists today." |
| Test Case Title | Uploading actual file bytes for a Pending evidence record durably stores the file via the IFileStorage abstraction |
| Preconditions | An evidence record exists in Pending status (created by Story 2.3/4.5), with declared metadata already validated. |
| Test Steps | 1. Upload the actual file bytes for the Pending evidence record.<br>2. Query the object storage backend directly to confirm the file's presence. |
| Test Data | Evidence record: status = Pending. File bytes: representative valid file matching the record's declared type/size. |
| Expected Result | The file is durably stored via the `IFileStorage` abstraction. |
| Priority | P0 — a failure to durably store the uploaded bytes is direct evidence data loss, and this is the core new capability this story delivers |
| Automation Candidate | Yes |

### TC-7.1-002

| Field | Value |
|---|---|
| Test Case ID | TC-7.1-002 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.1 |
| User Story | As a platform operator, I want uploaded evidence bytes durably stored in object storage with a verified content hash, so that evidence is retrievable and tamper-evident, not just a metadata row. |
| Acceptance Criteria Reference | "... its content hash is computed and stored ... all new, nothing like this exists today." |
| Test Case Title | Uploading file bytes for a Pending evidence record computes and stores the file's content hash |
| Preconditions | An evidence record exists in Pending status. |
| Test Steps | 1. Upload the actual file bytes for the Pending evidence record.<br>2. Query the evidence record's stored hash value.<br>3. Independently compute the expected hash of the uploaded bytes and compare. |
| Test Data | File bytes: representative valid file. |
| Expected Result | The evidence record stores a content hash (SHA-256 or equivalent) that correctly matches an independently-computed hash of the uploaded bytes. |
| Priority | P0 — this hash is the entire foundation of the tamper/corruption-detection guarantee tested in TC-7.1-004/005; a missing or incorrect hash silently defeats that guarantee |
| Automation Candidate | Yes |

### TC-7.1-003

| Field | Value |
|---|---|
| Test Case ID | TC-7.1-003 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.1 |
| User Story | As a platform operator, I want uploaded evidence bytes durably stored in object storage with a verified content hash, so that evidence is retrievable and tamper-evident, not just a metadata row. |
| Acceptance Criteria Reference | "... and the evidence record's status moves to the next stage (e.g., Stored/PendingScan) — all new, nothing like this exists today." |
| Test Case Title | Uploading file bytes for a Pending evidence record moves the record's status to the next stage |
| Preconditions | An evidence record exists in Pending status. |
| Test Steps | 1. Upload the actual file bytes for the Pending evidence record.<br>2. Query the evidence record's status. |
| Test Data | File bytes: representative valid file. |
| Expected Result | The evidence record's status advances to the next stage (e.g. Stored/PendingScan), no longer Pending. |
| Priority | P1 — workflow-state-transition correctness; a stuck status is a workflow defect distinct from the bytes/hash themselves being lost, which are separately covered by TC-7.1-001/002 |
| Automation Candidate | Yes |

### TC-7.1-004

| Field | Value |
|---|---|
| Test Case ID | TC-7.1-004 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.1 |
| User Story | As a platform operator, I want uploaded evidence bytes durably stored in object storage with a verified content hash, so that evidence is retrievable and tamper-evident, not just a metadata row. |
| Acceptance Criteria Reference | "Given a stored evidence file is later requested, When retrieved, Then its hash is re-verified against the stored value before being returned, detecting tampering/corruption." |
| Test Case Title | Retrieving a stored evidence file whose current bytes match the stored hash succeeds — hash re-verification passes |
| Preconditions | An evidence file is stored, with a correctly-computed hash on record. The stored bytes have not been altered since upload. |
| Test Steps | 1. Request retrieval of the stored evidence file.<br>2. Inspect the response. |
| Test Data | Evidence file: stored bytes unchanged since upload, matching the recorded hash. |
| Expected Result | Hash re-verification passes (the current bytes' hash matches the stored hash), and the file is returned to the caller. This is the matching-hash retrieval baseline, confirming the mechanism doesn't false-positive-reject legitimate, unaltered files. |
| Priority | P0 — the positive-control case for the tamper-detection mechanism; without this passing reliably, the mechanism can't be trusted to distinguish genuine tampering from false alarms |
| Automation Candidate | Yes |

### TC-7.1-005

| Field | Value |
|---|---|
| Test Case ID | TC-7.1-005 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.1 |
| User Story | As a platform operator, I want uploaded evidence bytes durably stored in object storage with a verified content hash, so that evidence is retrievable and tamper-evident, not just a metadata row. |
| Acceptance Criteria Reference | "Given a stored evidence file is later requested, When retrieved, Then its hash is re-verified against the stored value before being returned, detecting tampering/corruption." |
| Test Case Title | Retrieving a stored evidence file whose underlying bytes have been altered (deliberately mismatched from the stored hash) fails — tampering/corruption is detected and the file is not returned |
| Preconditions | An evidence file is stored, with a correctly-computed hash on record. The stored bytes are then deliberately altered/corrupted (simulating tampering or storage-layer corruption) so they no longer match the recorded hash. |
| Test Steps | 1. Deliberately alter the stored file's bytes so they no longer match the recorded hash.<br>2. Request retrieval of the evidence file.<br>3. Inspect the response. |
| Test Data | Evidence file: stored bytes deliberately altered after upload, hash mismatch. |
| Expected Result | Hash re-verification fails (recomputed hash does not match the stored value). The file is NOT returned to the caller — tampering/corruption is detected and blocks retrieval. |
| Priority | P0 — the deliberately-mismatched-hash scenario, explicitly required; this is the core tamper-evidence guarantee the story exists to deliver, and a gap here means corrupted or tampered evidence could be silently served as legitimate in an incident investigation |
| Automation Candidate | Yes |

---

## Story 7.2: Malware scanning and the "unsafe file" rejection (REP-03, RES-06) — fully greenfield, closes the gap deliberately deferred by Stories 2.3/4.5

**User Story:** As a platform operator, I want uploaded evidence scanned for malware before it's considered safe to store/serve, So that "unsupported or unsafe files are rejected" (REP-03's full AC) is actually enforced, not just type/size checked.

**Note:** confirmed greenfield — no malware-scan integration exists anywhere. This is exactly the piece Stories 2.3/4.5 explicitly deferred ("this story does not implement malware-scan-based 'unsafe file' rejection — explicitly Epic 7 scope"). Per instruction, a dedicated test case proves a file with scan status still "pending" is not servable to any caller regardless of role — pending is explicitly not the same as safe.

### TC-7.2-001

| Field | Value |
|---|---|
| Test Case ID | TC-7.2-001 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.2 |
| User Story | As a platform operator, I want uploaded evidence scanned for malware before it's considered safe to store/serve, so that "unsupported or unsafe files are rejected" (REP-03's full AC) is actually enforced, not just type/size checked. |
| Acceptance Criteria Reference | "Given a file has been stored (Story 7.1) and hash-verified, When the malware scan runs, Then the evidence record's scan status updates to clean/infected ..." |
| Test Case Title | A stored, hash-verified file scanned and found clean has its scan status updated to Clean |
| Preconditions | A file is stored and hash-verified (Story 7.1 complete). The file is not malicious. |
| Test Steps | 1. Trigger the malware scan for the file.<br>2. Inspect the evidence record's scan status after the scan completes. |
| Test Data | File: stored, hash-verified, no malicious content. |
| Expected Result | The evidence record's scan status updates to Clean. |
| Priority | P1 — positive-path status-update correctness; not itself a security control, just confirms the mechanism updates state correctly for the clean case |
| Automation Candidate | Yes |

### TC-7.2-002

| Field | Value |
|---|---|
| Test Case ID | TC-7.2-002 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.2 |
| User Story | As a platform operator, I want uploaded evidence scanned for malware before it's considered safe to store/serve, so that "unsupported or unsafe files are rejected" (REP-03's full AC) is actually enforced, not just type/size checked. |
| Acceptance Criteria Reference | "Given a file has been stored (Story 7.1) and hash-verified, When the malware scan runs, Then the evidence record's scan status updates to clean/infected, and an infected file is quarantined/rejected, not served to any caller regardless of role." |
| Test Case Title | A stored, hash-verified file scanned and found infected is quarantined/rejected, scan status updated to Infected |
| Preconditions | A file is stored and hash-verified (Story 7.1 complete). The file contains malicious content (representative test signature, e.g. EICAR). |
| Test Steps | 1. Trigger the malware scan for the file.<br>2. Inspect the evidence record's scan status and quarantine/rejection state after the scan completes. |
| Test Data | File: stored, hash-verified, malicious test content. |
| Expected Result | The evidence record's scan status updates to Infected, and the file is quarantined/rejected. |
| Priority | P0 — this is the core "unsafe file rejected" guarantee REP-03 always required; a gap here means malware could be stored and remain a threat |
| Automation Candidate | Yes |

### TC-7.2-003

| Field | Value |
|---|---|
| Test Case ID | TC-7.2-003 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.2 |
| User Story | As a platform operator, I want uploaded evidence scanned for malware before it's considered safe to store/serve, so that "unsupported or unsafe files are rejected" (REP-03's full AC) is actually enforced, not just type/size checked. |
| Acceptance Criteria Reference | "... and an infected file is quarantined/rejected, not served to any caller regardless of role." |
| Test Case Title | An infected file is not served to any caller, regardless of role — including elevated roles |
| Preconditions | An evidence file's scan status is Infected. |
| Test Steps | 1. A standard caller (e.g. Approver) requests the infected evidence file; inspect the response.<br>2. An elevated-role caller (e.g. Administrator or MonitoringGovernance) requests the same infected evidence file; inspect the response. |
| Test Data | Evidence file: scan status = Infected. Callers: one standard role (Approver), one elevated role (Administrator). |
| Expected Result | Neither caller receives the file — no role, including elevated roles, is served an infected file. "Regardless of role" means no exceptions, matching the same no-exceptions pattern established for confidentiality-class guarantees elsewhere in this system. |
| Priority | P0 — an infected file reaching any caller, elevated or not, is a real malware-distribution risk this story exists to prevent |
| Automation Candidate | Yes |

### TC-7.2-004

| Field | Value |
|---|---|
| Test Case ID | TC-7.2-004 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.2 |
| User Story | As a platform operator, I want uploaded evidence scanned for malware before it's considered safe to store/serve, so that "unsupported or unsafe files are rejected" (REP-03's full AC) is actually enforced, not just type/size checked. |
| Acceptance Criteria Reference | "Given a scan is still pending, When any caller requests the evidence, Then it is not servable until scan status is clean — 'pending' is not the same as 'safe'." |
| Test Case Title | A file with scan status still Pending is not servable to any caller, regardless of role |
| Preconditions | An evidence file's scan status is Pending (scan not yet complete). |
| Test Steps | 1. A standard caller (e.g. Approver) requests the evidence file while its scan is still Pending; inspect the response.<br>2. An elevated-role caller (e.g. Administrator or MonitoringGovernance) requests the same evidence file while its scan is still Pending; inspect the response. |
| Test Data | Evidence file: scan status = Pending. Callers: one standard role (Approver), one elevated role (Administrator). |
| Expected Result | Neither caller receives the file — a Pending scan status does not permit serving, regardless of role. This proves "pending is not the same as safe": an unscanned file must never be treated as equivalent to a verified-clean one, for any caller. |
| Priority | P0 — explicit instruction; a gap here means unscanned files could be served as if already verified safe, defeating the entire purpose of scanning before serving |
| Automation Candidate | Yes |

### TC-7.2-005

| Field | Value |
|---|---|
| Test Case ID | TC-7.2-005 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.2 |
| User Story | As a platform operator, I want uploaded evidence scanned for malware before it's considered safe to store/serve, so that "unsupported or unsafe files are rejected" (REP-03's full AC) is actually enforced, not just type/size checked. |
| Acceptance Criteria Reference | "Given a scan is still pending, When any caller requests the evidence, Then it is not servable until scan status is clean ..." (implies a Clean-status file must be servable to an authorized caller). |
| Test Case Title | A file with scan status Clean is servable to an authorized caller |
| Preconditions | An evidence file's scan status is Clean. |
| Test Steps | 1. An authorized caller requests the evidence file.<br>2. Inspect the response. |
| Test Data | Evidence file: scan status = Clean. Caller: an authorized user for this incident's evidence. |
| Expected Result | The file is served to the caller — confirms the scan-status gate does not over-block legitimate, verified-safe files once scanning completes. |
| Priority | P1 — positive-path confirmation that the safety gate isn't overly restrictive once a file is genuinely verified clean; distinct failure mode from the block-cases above (this is an availability/usability concern, not a leak) |
| Automation Candidate | Yes |

---

## Story 7.3: Upload/scan retry and failure handling — bounded retry-with-backoff for both storage writes and malware scans, plus visible terminal-failure state

**User Story:** As a Reporter or Resolver whose evidence upload or scan fails transiently, I want the system to retry automatically rather than silently losing the attempt, So that a network blip or scanner timeout doesn't mean lost evidence.

**Note:** confirmed greenfield — no retry-policy library (Polly or otherwise) is referenced anywhere in the solution; retry must be built or a library added, not assumed to already exist. Per instruction, both storage writes and malware scans are tested independently for their retry behavior, and the terminal-failure-state visibility requirement (once retries are exhausted, the uploader must see a distinct terminal state, not indefinite "pending") is treated as its own explicit guarantee for each operation.

### TC-7.3-001

| Field | Value |
|---|---|
| Test Case ID | TC-7.3-001 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.3 |
| User Story | As a Reporter or Resolver whose evidence upload or scan fails transiently, I want the system to retry automatically rather than silently losing the attempt, so that a network blip or scanner timeout doesn't mean lost evidence. |
| Acceptance Criteria Reference | "Given a storage write or malware scan fails transiently (timeout, transient network error), When the retry policy runs, Then it retries a bounded number of times with backoff, and the evidence record's status reflects retry-in-progress, not silent failure." |
| Test Case Title | A transiently-failing storage write is retried with backoff, and the evidence record's status reflects retry-in-progress |
| Preconditions | A storage write for an evidence file fails transiently (simulated timeout/transient network error) on its first attempt. |
| Test Steps | 1. Trigger the storage write, simulating a transient failure on the first attempt.<br>2. Inspect the evidence record's status while retries are occurring.<br>3. Confirm a subsequent retry attempt occurs, with backoff between attempts. |
| Test Data | Storage write: first attempt fails transiently; a subsequent attempt is expected to succeed. |
| Expected Result | The write is retried with backoff. While retries are in progress, the evidence record's status reflects retry-in-progress, not a silent/unreported failure. |
| Priority | P0 — this is exactly the "a network blip doesn't mean lost evidence" guarantee; a gap on the storage-write retry path means evidence bytes could be silently lost on a transient failure |
| Automation Candidate | Yes |

### TC-7.3-002

| Field | Value |
|---|---|
| Test Case ID | TC-7.3-002 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.3 |
| User Story | As a Reporter or Resolver whose evidence upload or scan fails transiently, I want the system to retry automatically rather than silently losing the attempt, so that a network blip or scanner timeout doesn't mean lost evidence. |
| Acceptance Criteria Reference | "Given a storage write or malware scan fails transiently (timeout, transient network error), When the retry policy runs, Then it retries a bounded number of times with backoff, and the evidence record's status reflects retry-in-progress, not silent failure." |
| Test Case Title | A transiently-failing malware scan is retried with backoff, and the evidence record's status reflects retry-in-progress |
| Preconditions | A malware scan for a stored evidence file fails transiently (simulated scanner timeout) on its first attempt. |
| Test Steps | 1. Trigger the malware scan, simulating a transient failure on the first attempt.<br>2. Inspect the evidence record's status while retries are occurring.<br>3. Confirm a subsequent retry attempt occurs, with backoff between attempts. |
| Test Data | Malware scan: first attempt fails transiently (scanner timeout); a subsequent attempt is expected to succeed. |
| Expected Result | The scan is retried with backoff. While retries are in progress, the evidence record's status reflects retry-in-progress, not a silent/unreported failure. |
| Priority | P0 — mirrors TC-7.3-001 for the second explicitly-named operation; a scan-retry gap means a legitimate file could get stuck in an ambiguous, effectively-lost state rather than eventually being properly scanned and served |
| Automation Candidate | Yes |

### TC-7.3-003

| Field | Value |
|---|---|
| Test Case ID | TC-7.3-003 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.3 |
| User Story | As a Reporter or Resolver whose evidence upload or scan fails transiently, I want the system to retry automatically rather than silently losing the attempt, so that a network blip or scanner timeout doesn't mean lost evidence. |
| Acceptance Criteria Reference | "... Then it retries a bounded number of times with backoff ..." |
| Test Case Title | Retry attempts on a persistently-failing storage write are bounded — retries stop at the configured maximum, not indefinitely |
| Preconditions | A storage write for an evidence file fails on every attempt (persistent, not just transient, failure). |
| Test Steps | 1. Trigger the storage write, simulating failure on every attempt.<br>2. Count the number of retry attempts made before retrying stops. |
| Test Data | Storage write: fails on every attempt, indefinitely. |
| Expected Result | The number of retry attempts does not exceed the configured maximum — retries stop at a bounded count, rather than continuing indefinitely. |
| Priority | P1 — a specific correctness detail of "bounded"; an unbounded retry is primarily a resource/operational concern rather than itself a data-loss or leak risk, since the safety guarantees (no silent loss, eventual visible terminal state) are separately covered by TC-7.3-004/005 |
| Automation Candidate | Yes |

### TC-7.3-004

| Field | Value |
|---|---|
| Test Case ID | TC-7.3-004 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.3 |
| User Story | As a Reporter or Resolver whose evidence upload or scan fails transiently, I want the system to retry automatically rather than silently losing the attempt, so that a network blip or scanner timeout doesn't mean lost evidence. |
| Acceptance Criteria Reference | "Given retries are exhausted without success, When the final attempt fails, Then the evidence record's status reflects a terminal failure state visible to the uploader, not an indefinite 'pending'." |
| Test Case Title | Storage-write retries exhausted without success leave the evidence record in a visible terminal failure state, distinct from Pending |
| Preconditions | A storage write for an evidence file fails on every attempt through the bounded retry limit. |
| Test Steps | 1. Trigger the storage write, simulating failure on every attempt through the configured retry limit.<br>2. After the final attempt fails, query the evidence record's status. |
| Test Data | Storage write: fails on every attempt through the bounded retry limit. |
| Expected Result | The evidence record's status reflects a distinct terminal failure state, visible to the uploader — explicitly NOT reported as "Pending," which would misleadingly suggest processing is still ongoing. |
| Priority | P0 — explicit instruction; without a visible terminal state, the uploader has no way to know their evidence was actually lost, which is functionally silent data loss from the uploader's perspective even though the system "knows" internally |
| Automation Candidate | Yes |

### TC-7.3-005

| Field | Value |
|---|---|
| Test Case ID | TC-7.3-005 |
| Epic | Epic 7: Evidence & Object Storage |
| User Story ID | Story 7.3 |
| User Story | As a Reporter or Resolver whose evidence upload or scan fails transiently, I want the system to retry automatically rather than silently losing the attempt, so that a network blip or scanner timeout doesn't mean lost evidence. |
| Acceptance Criteria Reference | "Given retries are exhausted without success, When the final attempt fails, Then the evidence record's status reflects a terminal failure state visible to the uploader, not an indefinite 'pending'." |
| Test Case Title | Malware-scan retries exhausted without success leave the evidence record in a visible terminal failure state, distinct from Pending |
| Preconditions | A malware scan for a stored evidence file fails on every attempt through the bounded retry limit. |
| Test Steps | 1. Trigger the malware scan, simulating failure on every attempt through the configured retry limit.<br>2. After the final attempt fails, query the evidence record's status. |
| Test Data | Malware scan: fails on every attempt through the bounded retry limit. |
| Expected Result | The evidence record's status reflects a distinct terminal failure state, visible to the uploader — explicitly NOT reported as "Pending." |
| Priority | P0 — mirrors TC-7.3-004 for the scan path, per explicit instruction to cover both storage writes and malware scans distinctly; a scan stuck reporting "Pending" after exhausting retries would also violate Story 7.2's own "pending is not the same as safe" guarantee by leaving the file in permanent limbo with no visible resolution |
| Automation Candidate | Yes |

---

## Summary

| Story | Test Case Count | P0 | P1 | P2 | P3 |
|---|---|---|---|---|---|
| Story 7.1 | 5 | 4 | 1 | 0 | 0 |
| Story 7.2 | 5 | 3 | 2 | 0 | 0 |
| Story 7.3 | 5 | 4 | 1 | 0 | 0 |
| **Epic 7 Total** | **15** | **11** | **4** | **0** | **0** |

**Priority reasoning, in short:** this epic is heavily P0-weighted because nearly every story is delivering a data-integrity or safety guarantee with a direct, serious failure mode: Story 7.1's hash computation and re-verification (TC-7.1-002/004/005) is the entire basis of evidence tamper-evidence — a gap here means corrupted or deliberately tampered evidence could be silently served as legitimate during an incident investigation, which is why both the matching-hash and deliberately-mismatched-hash scenarios were required explicitly. Story 7.2's "regardless of role" cases (TC-7.2-003/004) follow the same no-exceptions pattern established for confidentiality guarantees elsewhere in this system, applied here to malware safety instead — an infected or unscanned file reaching any caller, elevated role or not, is a real distribution/safety risk. Story 7.3's retry-happens and terminal-failure-visibility cases are P0 because their failure mode is effectively silent evidence loss: a network blip that isn't retried, or a terminal failure that's indistinguishable from ordinary "Pending," both leave the uploader with no way to know their evidence never actually got processed. The four P1 cases are the ones whose failure mode is workflow/usability rather than loss or safety: the record's own status-field transition after a successful upload (TC-7.1-003), a scan correctly marking a clean file as Clean and then correctly serving it (TC-7.2-001/005), and the specific "bounded" detail of the retry count (TC-7.3-003) — none of these, on their own, risk losing, corrupting, or wrongly exposing evidence.

Per instruction, none of these 15 cases re-test evidence entity creation, incident linkage, or declared type/size validation — those remain fully covered by Epic 2's Story 2.3 and Epic 4's Story 4.5 test sets. Every case here exercises only the new byte-storage, hash, scan, and retry behavior this epic introduces.

All 15 cases are marked Automation Candidate: Yes — Epic 7 has no frontend stories (blocked pending Figma access), and every case, including the deliberately-mismatched-hash and exhausted-retry scenarios, is deterministic and API-verifiable using simulated failure injection.
