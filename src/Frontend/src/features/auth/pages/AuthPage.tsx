import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Shield,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
} from 'lucide-react';
import { AxiosError, isAxiosError } from 'axios';
import { http } from '@/services/http';
import {
  useAppStore,
  type AuthUser,
  type Persona,
} from '@/store';
import { Button, ErrorState, Select, cn } from '@/components/ui';

/* --------------------------------------------------------------------------
 * Backend response shape — mirrors `DemoLoginResult` from
 * FactoryShield.Application/Auth/Commands/DemoLogin/DemoLoginCommand.cs
 *
 *   POST /api/v1/auth/demo-login -> {
 *     accessToken, tokenType, expiresInSeconds,
 *     user: { id, username, displayName, roles[], activePersona }
 *   }
 * -------------------------------------------------------------------------- */
interface DemoLoginUserDto {
  id: string;
  username: string;
  displayName: string;
  roles: string[];
  activePersona: string;
}

interface DemoLoginResponseDto {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  user: DemoLoginUserDto;
}

/**
 * Route the user lands on after a successful login. Adheres to the
 * persona→destination mapping in REPORTER.md / FRONTEND_ARCHITECTURE §8.
 */
const PERSONA_ROUTES: Record<Persona, string> = {
  Administrator: '/governance',
  MonitoringGovernance: '/governance',
  Approver: '/approvals',
  Resolver: '/resolver',
  SystemAdmin: '/admin',
  Reporter: '/',
  System: '/',
};

function routeForPersona(persona: Persona): string {
  return PERSONA_ROUTES[persona] ?? '/';
}

const PERSONA_CANDIDATES: Persona[] = [
  'Administrator',
  'MonitoringGovernance',
  'SystemAdmin',
  'Approver',
  'Resolver',
  'Reporter',
  'System',
];

function toPersona(raw: string | undefined | null): Persona | null {
  if (!raw) return null;
  return (PERSONA_CANDIDATES.find((c) => c === raw) as Persona | undefined) ?? null;
}

function extractErrorMessage(err: unknown): string {
  if (isAxiosError(err)) {
    const ax = err as AxiosError<{ error?: string; message?: string; title?: string }>;
    const status = ax.response?.status;
    const data = ax.response?.data;
    const serverMsg = data?.message ?? data?.error ?? data?.title;

    if (status === 401) return serverMsg ?? 'Invalid username or password.';
    if (status === 403) {
      return (
        serverMsg ??
        'Demo login is disabled in this environment. Use the enterprise identity provider.'
      );
    }
    if (status === 400) {
      return serverMsg ?? 'The server rejected the request. Check that both fields are filled in.';
    }
    if (!ax.response) return 'Cannot reach the API. Is the backend running?';
    return serverMsg ?? `Login failed (HTTP ${status}).`;
  }
  return 'Unexpected error. Please try again.';
}

/* --------------------------------------------------------------------------
 * Persona catalog — drives both the dark-side role description cards
 * (left panel) and the right-side "Sign in as" dropdown. The 5 personas
 * mirror the Figma design exactly: SA / RE / AP / RS / MG.
 *
 * `demoUsername` maps each persona to the seeded demo account that
 * /api/v1/auth/demo-login expects. The backend currently seeds four
 * baseline users (admin, reporter, approver, resolver) per
 * DatabaseSeeder.cs — System Admin and Governance are aliased onto the
 * `admin` account so every persona remains demoable end-to-end.
 *
 * `cardSpan` controls how many grid columns the role card occupies on
 * the dark side; the Figma layout gives MG a half-width card so the
 * 2-col grid stays visually balanced with 5 entries.
 * -------------------------------------------------------------------------- */
type PersonaKey = 'SA' | 'RE' | 'AP' | 'RS' | 'MG';

interface PersonaMeta {
  key: PersonaKey;
  initials: string;
  chipClass: string;
  title: string;
  description: string;
  email: string;
  demoUsername: string;
  displayName: string;
  roleLabel: string;
  /** Grid columns this card occupies on the dark side (1 = half, 2 = full). */
  cardSpan: 1 | 2;
}

const PERSONA_CATALOG: readonly PersonaMeta[] = [
  {
    key: 'SA',
    initials: 'SA',
    chipClass: 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40',
    title: 'Sys Admin',
    description: 'Full platform access — all modules, config, and user management',
    email: 'admin@factoryshield.com',
    demoUsername: 'admin',
    displayName: 'System Administrator',
    roleLabel: 'Sys Admin',
    cardSpan: 1,
  },
  {
    key: 'RE',
    initials: 'RE',
    chipClass: 'bg-blue-500/20 text-blue-300 ring-1 ring-blue-400/40',
    title: 'Reporter',
    description: 'Submit incidents, track own reports, add follow-up evidence',
    email: 'reporter@factoryshield.com',
    demoUsername: 'reporter',
    displayName: 'Demo Reporter',
    roleLabel: 'Reporter',
    cardSpan: 1,
  },
  {
    key: 'AP',
    initials: 'AP',
    chipClass: 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40',
    title: 'Approver',
    description: 'Review queue, claim incidents, approve/reject/escalate decisions',
    email: 'approver@factoryshield.com',
    demoUsername: 'approver',
    displayName: 'Demo Approver',
    roleLabel: 'Approver',
    cardSpan: 1,
  },
  {
    key: 'RS',
    initials: 'RS',
    chipClass: 'bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/40',
    title: 'Resolver',
    description: 'Investigation, root cause, CAPA, evidence, escalation',
    email: 'resolver@factoryshield.com',
    demoUsername: 'resolver',
    displayName: 'Demo Resolver',
    roleLabel: 'Resolver',
    cardSpan: 1,
  },
  {
    key: 'MG',
    initials: 'MG',
    chipClass: 'bg-red-500/20 text-red-300 ring-1 ring-red-400/40',
    title: 'Governance',
    description: 'Dashboard, SLA discipline, audit, compliance, analytics oversight',
    email: 'admin@factoryshield.com',
    demoUsername: 'admin',
    displayName: 'Monitoring Governance',
    roleLabel: 'Governance',
    cardSpan: 2,
  },
];

const KPI_TILES = [
  { value: '98.4%', label: 'Closure Rate' },
  { value: '4.2h', label: 'Avg Response' },
  { value: '2,400+', label: 'Incidents Resolved' },
];

const DEFAULT_PERSONA_KEY: PersonaKey = 'SA';

function requirePersona(candidate: PersonaMeta | undefined): PersonaMeta {
  if (!candidate) {
    throw new Error('PERSONA_CATALOG must contain at least the default persona.');
  }
  return candidate;
}

const DEFAULT_PERSONA: PersonaMeta = requirePersona(
  PERSONA_CATALOG.find((p) => p.key === DEFAULT_PERSONA_KEY) ?? PERSONA_CATALOG[0],
);

// Subtle decorative stripe used to break up the otherwise-flat dark panel.
// Built with a CSS-only repeating-linear-gradient so it never re-paints, never
// blurs, and never softens the type. No noise-grain, no opacity stack, no
// backdrop-filter.
const DECORATIVE_STRIPE_STYLE = {
  backgroundImage:
    'repeating-linear-gradient(135deg, rgba(255,255,255,0.025) 0 1px, transparent 1px 14px)',
} as const;

const FIELD_LABEL_CLASS =
  'text-[12.5px] font-semibold uppercase tracking-[0.08em] text-slate-700';

const INPUT_CLASS = cn(
  'block w-full rounded-md border border-slate-300 bg-white',
  'py-2.5 pr-3 text-[13px] text-slate-900 shadow-sm',
  'focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-200',
);

function findPersona(key: PersonaKey): PersonaMeta {
  return PERSONA_CATALOG.find((p) => p.key === key) ?? DEFAULT_PERSONA;
}

function isPersonaKey(value: string): value is PersonaKey {
  return PERSONA_CATALOG.some((p) => p.key === value);
}

/**
 * AuthPage — split-screen login surface (Figma `reporter_13.png` / `reporter_14.png`).
 *
 * Left panel (dark): brand block, the 5 persona description cards, and the
 * 3 KPI tiles at the bottom.
 *
 * Right panel (light): "Welcome back" + persona selector + email + password
 * + "Forgot password?" + red CTA. Submits to /api/v1/auth/demo-login and
 * hands the resulting AuthUser to the Zustand auth slice, then routes the
 * user to their persona-specific landing page.
 */
export function AuthPage() {
  const navigate = useNavigate();
  const setSession = useAppStore((s) => s.auth.setSession);
  const setActivePersona = useAppStore((s) => s.persona.setActive);
  const pushToast = useAppStore((s) => s.ui.pushToast);

  const [selectedPersonaKey, setSelectedPersonaKey] = useState<PersonaKey>(DEFAULT_PERSONA_KEY);
  const [email, setEmail] = useState<string>(DEFAULT_PERSONA.email);
  const [password, setPassword] = useState<string>('demo1234');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const selectedPersona = findPersona(selectedPersonaKey);

  function handleSelectPersona(rawValue: string) {
    if (!isPersonaKey(rawValue)) return;
    setSelectedPersonaKey(rawValue);
    setEmail(findPersona(rawValue).email);
    setError(null);
  }

  function navigateAfterLogin(destination: string) {
    navigate(destination, { replace: true });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Email and password are required.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await http.post<DemoLoginResponseDto>('/auth/demo-login', {
        username: selectedPersona.demoUsername,
        password,
      });
      const { accessToken, user } = res.data;
      if (!accessToken || !user) throw new Error('Malformed login response from server.');

      const mappedRoles = user.roles
        .map((r) => toPersona(r))
        .filter((p): p is Persona => p !== null);
      const personaFromServer = toPersona(user.activePersona);
      const rolesForAuthUser: Persona[] =
        mappedRoles.length > 0
          ? mappedRoles
          : personaFromServer
            ? [personaFromServer]
            : ['Reporter'];

      const authUser: AuthUser = {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        roles: rolesForAuthUser,
      };
      setSession(accessToken, authUser);
      setActivePersona(personaFromServer ?? rolesForAuthUser[0] ?? null);
      pushToast({ tone: 'success', title: `Welcome, ${authUser.displayName || authUser.username}` });
      navigateAfterLogin(routeForPersona(personaFromServer ?? rolesForAuthUser[0] ?? 'Reporter'));
    } catch (err: unknown) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full bg-slate-100 text-slate-900">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col lg:flex-row">
        <aside
          className={cn(
            'relative isolate flex w-full flex-col gap-8 overflow-hidden px-8 py-10 lg:w-[58%] lg:px-14 lg:py-14',
            // Crisp dark surface — single solid base + clean (un-blurred) color
            // stops. No translucent overlays, no backdrop-filter, no noise
            // grain. Type and persona cards render with hard edges.
            'bg-slate-950',
            'before:absolute before:inset-0 before:content-[""]',
            'before:bg-[radial-gradient(circle_at_18%_22%,rgba(220,38,38,0.32),transparent_55%),radial-gradient(circle_at_82%_78%,rgba(37,99,235,0.28),transparent_60%)]',
            'before:pointer-events-none',
            'after:absolute after:inset-0 after:content-[""]',
            'after:bg-[linear-gradient(135deg,#0b1220_0%,#111c33_55%,#1c2a44_100%)]',
            'after:mix-blend-normal after:opacity-90 after:pointer-events-none',
          )}
        >
          {/* Decorative stripe — CSS-only, no blur, no opacity stack. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={DECORATIVE_STRIPE_STYLE}
          />

          <header className="relative z-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg shadow-red-900/40">
              <Shield className="h-6 w-6" />
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-[18px] font-semibold tracking-tight text-white">
                Factory Shield
              </span>
              <span className="text-[12.5px] font-medium text-slate-400">
                RMG Safety &amp; Incident Management
              </span>
            </div>
          </header>

          <section className="relative z-10 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-red-600/15 px-3 py-1 text-[12px] font-semibold text-red-300 ring-1 ring-red-500/30">
              <ShieldCheck className="h-3.5 w-3.5" />
              Factory Shield — Safety Intelligence Platform
            </span>
            <h1 className="max-w-xl text-[34px] font-semibold leading-[1.1] tracking-tight text-white sm:text-[40px]">
              Shield Your Factory.
              <br />
              Zero Incidents. Zero
              <br />
              Compromise.
            </h1>
            <p className="max-w-lg text-[14px] leading-relaxed text-slate-300">
              Role-based incident tracking, root cause analysis, and
              corrective action management purpose-built for RMG
              manufacturing.
            </p>
          </section>

          <section
            aria-label="Role overview"
            className="relative z-10 grid grid-cols-1 gap-3 sm:grid-cols-2"
          >
            {PERSONA_CATALOG.map((persona) => {
              const isActive = selectedPersonaKey === persona.key;
              return (
                <button
                  key={persona.key}
                  type="button"
                  onClick={() => handleSelectPersona(persona.key)}
                  aria-pressed={isActive}
                  aria-label={`Sign in as ${persona.title}`}
                  className={cn(
                    'group flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors',
                    'focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950',
                    isActive
                      ? 'border-red-400 bg-slate-900 ring-1 ring-red-400/60'
                      : 'border-slate-700 bg-slate-900 hover:border-slate-500',
                    persona.cardSpan === 2 ? 'sm:col-span-2 sm:max-w-[calc(50%-0.375rem)]' : '',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tracking-wide',
                      persona.chipClass,
                    )}
                    aria-hidden="true"
                  >
                    {persona.initials}
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <span className="flex items-center gap-2 text-[13.5px] font-semibold text-white">
                      {persona.title}
                      {isActive ? (
                        <CheckCircle className="h-3.5 w-3.5 text-red-300" aria-hidden="true" />
                      ) : null}
                    </span>
                    <span
                      className={cn(
                        'mt-0.5 text-[12px] leading-snug',
                        isActive ? 'text-slate-100' : 'text-slate-300',
                      )}
                    >
                      {persona.description}
                    </span>
                  </div>
                </button>
              );
            })}
          </section>

          <section className="relative z-10 mt-auto grid grid-cols-1 gap-3 sm:grid-cols-3">
            {KPI_TILES.map((tile) => (
              <div
                key={tile.label}
                className="flex flex-col gap-1 rounded-xl border border-slate-700 bg-slate-900 p-4"
              >
                <span className="text-[24px] font-semibold tracking-tight text-white">
                  {tile.value}
                </span>
                <span className="text-[12px] font-medium text-slate-400">
                  {tile.label}
                </span>
              </div>
            ))}
          </section>
        </aside>

        <main className="flex w-full flex-col justify-center bg-white px-6 py-12 lg:w-[42%] lg:px-16">
          <div className="mx-auto w-full max-w-md">
            <header className="space-y-1.5">
              <h2 className="text-[28px] font-semibold tracking-tight text-slate-900">
                Welcome back
              </h2>
              <p className="text-[14px] text-slate-500">
                Sign in to your Factory Shield portal
              </p>
            </header>

            <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
              <div className="space-y-1.5">
                <label htmlFor="persona" className={FIELD_LABEL_CLASS}>
                  Sign in as
                </label>
                <Select
                  id="persona"
                  name="persona"
                  value={selectedPersonaKey}
                  onChange={(e) => handleSelectPersona(e.target.value)}
                  options={PERSONA_CATALOG.map((p) => ({
                    value: p.key,
                    label: `${p.title}    ${p.email}`,
                  }))}
                  leftAdornment={
                    <span
                      className={cn(
                        'flex h-7 w-7 items-center justify-center rounded-md text-[11px] font-bold tracking-wide',
                        selectedPersona.chipClass,
                      )}
                      aria-hidden="true"
                    >
                      {selectedPersona.initials}
                    </span>
                  }
                />
                <p className="pt-1 text-[11.5px] text-slate-400">
                  Demo accounts are pre-filled. Switch personas to explore each portal.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="email" className={FIELD_LABEL_CLASS}>
                  Email Address
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400"
                  >
                    <Mail className="h-4 w-4" />
                  </span>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className={cn(INPUT_CLASS, 'pl-10')}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className={FIELD_LABEL_CLASS}>
                  Password
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400"
                  >
                    <Lock className="h-4 w-4" />
                  </span>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className={cn(INPUT_CLASS, 'pl-10 pr-10')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  className="text-[12.5px] font-semibold text-red-600 hover:text-red-700"
                  onClick={() => {
                    pushToast({
                      tone: 'info',
                      title: 'Password reset link sent to your email.',
                    });
                  }}
                >
                  Forgot password?
                </button>
              </div>

              {error ? (
                <div data-testid="login-error">
                  <ErrorState message={error} />
                </div>
              ) : null}

              <Button
                type="submit"
                isLoading={submitting}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className={cn(
                  'h-11 w-full rounded-md text-[14px] font-semibold',
                  'bg-red-600 text-white shadow-md shadow-red-900/20',
                  'hover:bg-red-700 focus-visible:ring-red-500',
                )}
              >
                Sign in as {selectedPersona.roleLabel}
              </Button>

              <div className="flex items-center justify-center gap-1.5 pt-1 text-[12px] text-emerald-700">
                <CheckCircle className="h-3.5 w-3.5" />
                <span>Demo password is pre-filled for every persona.</span>
              </div>
            </form>

            <footer className="mt-10 border-t border-slate-100 pt-5 text-center text-[11.5px] text-slate-400">
              Factory Shield v2.4.1 — RMG Safety Intelligence Platform
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}

export default AuthPage;