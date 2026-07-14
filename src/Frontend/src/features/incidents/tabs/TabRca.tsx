import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  GitBranch,
  Save,
  Layers,
  TreePine,
  ListOrdered,
} from 'lucide-react';
import { Card, CardBody, CardHeader, Badge, Button, LoadingState, ErrorState, cn } from '@/components/ui';
import {
  useAssignmentDetail,
  useSaveInvestigation,
} from '@/features/resolver/hooks/useResolver';
import { useAppStore } from '@/store';
import { AccessRestrictedState, isForbidden } from '@/features/incidents/components/AccessRestrictedState';

type Method = 'five-why' | 'fishbone' | 'structured';

interface MethodDef {
  key: Method;
  label: string;
  description: string;
  icon: typeof Layers;
  tone: string;
}

const METHODS: MethodDef[] = [
  {
    key: 'five-why',
    label: '5-Why Analysis',
    description: 'Iteratively ask why until the systemic root cause surfaces.',
    icon: ListOrdered,
    tone: 'text-sky-700 bg-sky-50 border-sky-200',
  },
  {
    key: 'fishbone',
    label: 'Fishbone (Ishikawa)',
    description: 'Categorise causes across People, Process, Machine, Material, Method, Environment.',
    icon: TreePine,
    tone: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  },
  {
    key: 'structured',
    label: 'Structured Narrative',
    description: 'Free-form analysis with explicit hypotheses, evidence, and conclusions.',
    icon: Layers,
    tone: 'text-violet-700 bg-violet-50 border-violet-200',
  },
];

const FIVE_WHY_STORAGE_KEY = 'resolver.five-why';
const FISHBONE_STORAGE_KEY = 'resolver.fishbone';
const STRUCTURED_STORAGE_KEY = 'resolver.structured';

interface FiveWhyState {
  problem: string;
  why1: string;
  why2: string;
  why3: string;
  why4: string;
  why5: string;
}

interface FishboneState {
  problem: string;
  people: string;
  process: string;
  machine: string;
  material: string;
  method: string;
  environment: string;
}

interface StructuredState {
  hypothesis: string;
  evidence: string;
  conclusion: string;
}

const EMPTY_FIVE_WHY: FiveWhyState = {
  problem: '',
  why1: '',
  why2: '',
  why3: '',
  why4: '',
  why5: '',
};
const EMPTY_FISHBONE: FishboneState = {
  problem: '',
  people: '',
  process: '',
  machine: '',
  material: '',
  method: '',
  environment: '',
};
const EMPTY_STRUCTURED: StructuredState = {
  hypothesis: '',
  evidence: '',
  conclusion: '',
};

/**
 * PRD RES-04 — Root Cause Analysis tab.
 *
 * Three methods selectable per Figma resolver RCA mock:
 *   - 5-Why   — sequential "why" ladder
 *   - Fishbone — 6-M category analysis
 *   - Structured — hypothesis / evidence / conclusion narrative
 *
 * Method notes live in localStorage keyed per method so the resolver can
 * sketch mid-investigation without losing context. Once a method is
 * "committed", the chosen root-cause text writes through
 * `useSaveInvestigation` so the value flows back into the Investigation
 * tab and the audit timeline.
 */
export function TabRca() {
  const { ref } = useParams<{ ref: string }>();
  const { data, isLoading, error } = useAssignmentDetail(ref);
  const save = useSaveInvestigation(ref ?? '');
  const pushToast = useAppStore((s) => s.ui.pushToast);

  const [method, setMethod] = useState<Method>('five-why');

  // Hydrate per-method scratchpads lazily from localStorage on mount/ref change.
  const [fiveWhy, setFiveWhy] = useState<FiveWhyState>(() => readScratchpad<FiveWhyState>(FIVE_WHY_STORAGE_KEY, ref, EMPTY_FIVE_WHY));
  const [fishbone, setFishbone] = useState<FishboneState>(() => readScratchpad<FishboneState>(FISHBONE_STORAGE_KEY, ref, EMPTY_FISHBONE));
  const [structured, setStructured] = useState<StructuredState>(() => readScratchpad<StructuredState>(STRUCTURED_STORAGE_KEY, ref, EMPTY_STRUCTURED));

  useEffect(() => {
    setFiveWhy(readScratchpad<FiveWhyState>(FIVE_WHY_STORAGE_KEY, ref, EMPTY_FIVE_WHY));
    setFishbone(readScratchpad<FishboneState>(FISHBONE_STORAGE_KEY, ref, EMPTY_FISHBONE));
    setStructured(readScratchpad<StructuredState>(STRUCTURED_STORAGE_KEY, ref, EMPTY_STRUCTURED));
  }, [ref]);

  useEffect(() => {
    writeScratchpad(FIVE_WHY_STORAGE_KEY, ref, fiveWhy);
  }, [fiveWhy, ref]);
  useEffect(() => {
    writeScratchpad(FISHBONE_STORAGE_KEY, ref, fishbone);
  }, [fishbone, ref]);
  useEffect(() => {
    writeScratchpad(STRUCTURED_STORAGE_KEY, ref, structured);
  }, [structured, ref]);

  const savedRootCause = data?.investigation?.rootCause ?? '';

  const commit = async (proposedRootCause: string) => {
    try {
      await save.mutateAsync({
        rootCause: proposedRootCause.trim() || null,
        checklistCompleted: data?.investigation?.checklistCompleted ?? false,
      });
      pushToast({
        tone: 'success',
        title: 'Root cause committed',
        description: 'Saved to investigation snapshot.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: `Commit failed: ${(err as Error).message}`,
      });
    }
  };

  if (error) {
    if (isForbidden(error)) {
      return (
        <Card>
          <CardBody>
            <AccessRestrictedState tabLabel="Root Cause Analysis" />
          </CardBody>
        </Card>
      );
    }
    return (
      <Card>
        <CardBody>
          <ErrorState message={(error as Error).message || 'Failed to load RCA snapshot.'} />
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* ---------------- Method picker ---------------- */}
      <Card>
        <CardHeader className="flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-slate-500" />
            <h2 className="text-[14px] font-semibold text-slate-900">Root Cause Analysis</h2>
          </div>
          <Badge tone="info">Persisted via Investigation save</Badge>
        </CardHeader>
        <CardBody>
          {isLoading ? (
            <LoadingState label="Loading RCA context…" />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {METHODS.map((m) => {
                  const Icon = m.icon;
                  const isActive = m.key === method;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setMethod(m.key)}
                      className={cn(
                        'flex flex-col items-start gap-2 rounded-lg border px-3 py-3 text-left transition-colors',
                        isActive
                          ? m.tone
                          : 'border-slate-200 bg-white hover:border-slate-300',
                      )}
                      aria-pressed={isActive}
                    >
                      <span className="flex items-center gap-2">
                        <Icon className="h-4 w-4" />
                        <span className="text-[13px] font-semibold">{m.label}</span>
                      </span>
                      <p className="text-[12px] text-slate-600">{m.description}</p>
                    </button>
                  );
                })}
              </div>

              {/* ---------------- Method bodies ---------------- */}
              <div className="mt-4">
                {method === 'five-why' ? (
                  <FiveWhyForm state={fiveWhy} setState={setFiveWhy} onCommit={commit} />
                ) : null}
                {method === 'fishbone' ? (
                  <FishboneForm state={fishbone} setState={setFishbone} onCommit={commit} />
                ) : null}
                {method === 'structured' ? (
                  <StructuredForm state={structured} setState={setStructured} onCommit={commit} />
                ) : null}
              </div>

              {/* ---------------- Saved root cause ---------------- */}
              <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Saved root cause
                </p>
                <p className="mt-1 text-[13px] font-medium text-emerald-900">
                  {savedRootCause || (
                    <span className="italic text-emerald-700/60">No root cause has been committed yet.</span>
                  )}
                </p>
              </div>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}

function FiveWhyForm({
  state,
  setState,
  onCommit,
}: {
  state: FiveWhyState;
  setState: React.Dispatch<React.SetStateAction<FiveWhyState>>;
  onCommit: (root: string) => Promise<void>;
}) {
  const update = (key: keyof FiveWhyState, value: string) =>
    setState((prev) => ({ ...prev, [key]: value }));
  return (
    <div className="space-y-3">
      <Field label="Problem statement">
        <Textarea rows={2} value={state.problem} onChange={(v) => update('problem', v)} placeholder="Describe the problem in one sentence." />
      </Field>
      <WhyRow index={1} value={state.why1} onChange={(v) => update('why1', v)} />
      <WhyRow index={2} value={state.why2} onChange={(v) => update('why2', v)} />
      <WhyRow index={3} value={state.why3} onChange={(v) => update('why3', v)} />
      <WhyRow index={4} value={state.why4} onChange={(v) => update('why4', v)} />
      <WhyRow index={5} value={state.why5} onChange={(v) => update('why5', v)} />
      <CommitFooter onCommit={() => onCommit(state.why5 || state.why4 || state.why3 || state.why2 || state.why1 || state.problem)} />
    </div>
  );
}

function WhyRow({
  index,
  value,
  onChange,
}: {
  index: number;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Field label={`Why ${index}?`}>
      <Textarea
        rows={2}
        value={value}
        onChange={onChange}
        placeholder={`Because…`}
      />
    </Field>
  );
}

function FishboneForm({
  state,
  setState,
  onCommit,
}: {
  state: FishboneState;
  setState: React.Dispatch<React.SetStateAction<FishboneState>>;
  onCommit: (root: string) => Promise<void>;
}) {
  const update = (key: keyof FishboneState, value: string) =>
    setState((prev) => ({ ...prev, [key]: value }));
  const categories: Array<{ key: keyof FishboneState; label: string }> = [
    { key: 'people', label: 'People' },
    { key: 'process', label: 'Process' },
    { key: 'machine', label: 'Machine' },
    { key: 'material', label: 'Material' },
    { key: 'method', label: 'Method' },
    { key: 'environment', label: 'Environment' },
  ];
  return (
    <div className="space-y-3">
      <Field label="Problem statement">
        <Textarea rows={2} value={state.problem} onChange={(v) => update('problem', v)} placeholder="Headline problem the bone points at." />
      </Field>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {categories.map((c) => (
          <Field key={c.key} label={c.label}>
            <Textarea
              rows={2}
              value={state[c.key]}
              onChange={(v) => update(c.key, v)}
              placeholder={`Cause(s) related to ${c.label.toLowerCase()}.`}
            />
          </Field>
        ))}
      </div>
      <CommitFooter onCommit={() => onCommit(state.problem)} />
    </div>
  );
}

function StructuredForm({
  state,
  setState,
  onCommit,
}: {
  state: StructuredState;
  setState: React.Dispatch<React.SetStateAction<StructuredState>>;
  onCommit: (root: string) => Promise<void>;
}) {
  const update = (key: keyof StructuredState, value: string) =>
    setState((prev) => ({ ...prev, [key]: value }));
  return (
    <div className="space-y-3">
      <Field label="Hypothesis">
        <Textarea rows={2} value={state.hypothesis} onChange={(v) => update('hypothesis', v)} placeholder="Our current best guess at the root cause." />
      </Field>
      <Field label="Supporting evidence">
        <Textarea rows={4} value={state.evidence} onChange={(v) => update('evidence', v)} placeholder="Logs, photos, interviews, sensor data." />
      </Field>
      <Field label="Conclusion">
        <Textarea rows={2} value={state.conclusion} onChange={(v) => update('conclusion', v)} placeholder="What we concluded, and what to act on." />
      </Field>
      <CommitFooter onCommit={() => onCommit(state.conclusion || state.hypothesis)} />
    </div>
  );
}

function CommitFooter({ onCommit }: { onCommit: () => Promise<void> }) {
  const [pending, setPending] = useState(false);
  const handle = async () => {
    setPending(true);
    try {
      await onCommit();
    } finally {
      setPending(false);
    }
  };
  return (
    <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
      <Button
        leftIcon={<Save className="h-4 w-4" />}
        onClick={handle}
        isLoading={pending}
        disabled={pending}
      >
        Commit root cause
      </Button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Textarea({
  rows,
  value,
  onChange,
  placeholder,
}: {
  rows: number;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
    />
  );
}

function readScratchpad<T>(base: string, ref: string | undefined, fallback: T): T {
  if (typeof window === 'undefined' || !ref) return fallback;
  try {
    const raw = window.localStorage.getItem(`${base}.${ref}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function writeScratchpad<T>(base: string, ref: string | undefined, value: T): void {
  if (typeof window === 'undefined' || !ref) return;
  try {
    window.localStorage.setItem(`${base}.${ref}`, JSON.stringify(value));
  } catch {
    // localStorage quota / disabled — silently skip
  }
}