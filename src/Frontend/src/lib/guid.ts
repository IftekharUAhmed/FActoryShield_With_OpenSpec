/**
 * GUID helpers — single source of truth for UUID validation across the
 * frontend.
 *
 * Why this file exists (PRD §5.1 / REPORTER.md §4):
 *   Factory workers must never see GUIDs, GUID validation errors, or
 *   empty-input handling inconsistencies in the Reporter wizard. These
 *   helpers encode the same semantics we would otherwise get from
 *   `z.preprocess((val) => val === '' ? undefined : val,
 *      z.string().uuid().optional())` — without pulling in a runtime
 *   validation library (this codebase uses raw `useState`; Zod and
 *   react-hook-form are intentionally not adopted yet).
 */

/** Case-insensitive UUID shape. Accepts any RFC-4122-ish 8-4-4-4-12 form. */
export const GUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Normalize an optional, user-entered GUID string for the wire payload.
 *
 * Behaviour matrix — mirrors the `z.preprocess(..., z.string().uuid().optional())`
 * contract the user originally asked for:
 *
 * | input              | output      |
 * | ------------------ | ----------- |
 * | `null` / `undefined` | `undefined` |
 * | `''` (empty)       | `undefined` |
 * | `'   '` (whitespace) | `undefined` |
 * | `'not-a-guid'`     | `undefined` (silently dropped; never shown to workers) |
 * | `'7c2e1b3a-...'`   | `'7c2e1b3a-...'` (trimmed + lowercased) |
 *
 * Returning `undefined` rather than throwing means the wizard can safely
 * wire `<select>` placeholders (which emit `''`) into this helper without
 * ever surfacing a UUID validation error to a worker.
 */
export function safeOptionalGuid(
  value: string | null | undefined,
): string | undefined {
  if (value == null) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (!GUID_REGEX.test(trimmed)) return undefined;
  return trimmed.toLowerCase();
}

/**
 * True when the value is a non-empty, well-formed GUID.
 *
 * NB: unlike the legacy `isGuid('')` (which returned `true` so the wizard
 * never blocked an untouched field) this returns `false` for empty input.
 * Dropdown selections and the placeholder option drive validation now —
 * an empty select means "not picked yet" and is allowed only when paired
 * with the free-text location fallback.
 */
export function isGuid(value: string | null | undefined): boolean {
  if (!value) return false;
  return GUID_REGEX.test(value.trim());
}