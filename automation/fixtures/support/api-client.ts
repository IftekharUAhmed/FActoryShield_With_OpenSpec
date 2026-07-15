// Thin, generic API client fixture. Wraps Playwright's built-in `request` context with a
// JWT-bearer-auth helper (FactoryShield uses JWT via a demo-login endpoint, no real IdP — per
// this project's own architecture notes). Deliberately generic: no endpoint paths are hardcoded
// here beyond the demo-login path, which is the one path confirmed to exist by name in this
// session's earlier work (JWT Bearer auth via demo-login only).
//
// This is NOT a test and NOT a page object — it is fixture/framework code, explicitly permitted
// to prepare now per the hard constraint ("fixtures scaffolding for API-level work" is safe;
// "actual test assertions against a live app" is not). It makes no network call at import time.
//
// Confidence gate: Confidence 6 — Rationale: demo-login-only JWT auth is stated directly in
// this project's own established architecture notes (not this file's invention).
// Unknowns: the demo-login endpoint's exact path/request shape is not written down anywhere in
// epics.md or the manual test cases (they're written at workflow-action level — "Approver calls
// the reveal-identity action" — not literal paths, deliberately, per the Test Case Generation
// phase's own sourcing rule). Left as a required constructor argument, not guessed.

import { APIRequestContext } from '@playwright/test';

export type DemoLoginCredentials = {
  username: string;
  password: string;
};

export class ApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly demoLoginPath: string, // caller-supplied — see Unknowns above
  ) {}

  async loginAs(credentials: DemoLoginCredentials): Promise<string> {
    const response = await this.request.post(this.demoLoginPath, { data: credentials });
    if (!response.ok()) {
      throw new Error(`Demo login failed: ${response.status()} ${await response.text()}`);
    }
    const body = (await response.json()) as { token?: string; accessToken?: string };
    const token = body.token ?? body.accessToken;
    if (!token) {
      throw new Error('Demo login response did not include a token/accessToken field.');
    }
    return token;
  }

  authHeaders(token: string): Record<string, string> {
    return { Authorization: `Bearer ${token}` };
  }
}
