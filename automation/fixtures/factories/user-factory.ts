// Data factory for AppUser + UserRole. Field names taken verbatim from epics.md's own
// architecture notes: UserRole.ScopeFactoryId (persisted, unique-indexed factory-scoping
// primitive per Epic 1 Story 1.3), AppUser.Username, AppUser.ExternalSubject (null for guest
// sessions per its own doc comment, referenced in Epic 2 Story 2.2's cross-epic note).
//
// Confidence gate: Confidence 7 — Rationale: field names and RoleNames constants
// (AllRoles/OperationsStaff/ApproverOrAdmin/ResolverOrAdmin/GovernanceOrAdmin) are named
// directly in epics.md's Additional Context section describing RBAC composite groups.
// Unknowns: exact role-name string values (e.g. is it "Approver" or "APPROVER") are not fixed
// anywhere in the manual test cases — left as string overrides, not guessed.

import { faker } from '@faker-js/faker';

export type AppUserInput = {
  username: string;
  role: string; // e.g. 'Approver' | 'Resolver' | 'MonitoringGovernance' | 'Administrator' | 'Reporter'
  scopeFactoryId?: string | null; // null = unscoped/global grant, per Story 1.3
  externalSubject?: string | null; // null for guest sessions, per Story 2.2's cross-epic note
};

export const createAppUserInput = (overrides: Partial<AppUserInput> = {}): AppUserInput => ({
  username: overrides.username ?? `${faker.internet.username()}.${faker.string.alphanumeric(6)}`,
  role: overrides.role ?? 'REQUIRED_OVERRIDE', // no invented default role — caller must supply
  scopeFactoryId: overrides.scopeFactoryId, // undefined by default; pass null explicitly for unscoped
  externalSubject: overrides.externalSubject ?? faker.string.uuid(),
  ...overrides,
});

/** Convenience composition — per data-factories.md's "factory composition" pattern. */
export const createUnscopedAdmin = (overrides: Partial<AppUserInput> = {}): AppUserInput =>
  createAppUserInput({ role: 'Administrator', scopeFactoryId: null, ...overrides });

export const createFactoryScopedApprover = (
  scopeFactoryId: string,
  overrides: Partial<AppUserInput> = {},
): AppUserInput => createAppUserInput({ role: 'Approver', scopeFactoryId, ...overrides });
