import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  EyeOff,
  Loader2,
  Lock,
  MessageSquare,
  RefreshCcw,
  Send,
  ShieldAlert,
  Users,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  LoadingState,
  Select,
  cn,
} from '@/components/ui';
import {
  useAddComment,
  useIncidentComments,
} from '@/features/incidents/hooks/useIncidents';
import {
  CommentVisibility,
  type CommentVisibilityCode,
  type IncidentCommentSummary,
} from '@/features/incidents/api/incidents.api';
import { useAppStore } from '@/store';

/**
 * PRD §8.5 / §10.3 — Comments tab.
 *
 * A server-driven conversation thread. Visibility scopes (Public /
 * Internal / Restricted) are filtered by the backend based on the
 * caller's role. The reporter's input form is rendered with:
 *
 *   - Body textarea (required, 4000 char max).
 *   - Visibility select — the available scopes depend on the caller's
 *     role, mirroring the server-side downgrade rules in
 *     `AddCommentCommandHandler.ResolveEffectiveVisibility`.
 *   - Submit button + inline validation feedback.
 *
 * No static / placeholder data — every row is rendered from
 * `useIncidentComments` and every submit hits
 * `POST /api/v1/incidents/{reference}/comments`.
 */

const VISIBILITY_OPTIONS: { value: string; label: string; icon: typeof Users; helper: string }[] = [
  {
    value: String(CommentVisibility.Public),
    label: 'Public',
    icon: Users,
    helper: 'Visible to the reporter and the operations chain.',
  },
  {
    value: String(CommentVisibility.Internal),
    label: 'Internal',
    icon: Lock,
    helper: 'Operations staff only — not visible to the reporter.',
  },
  {
    value: String(CommentVisibility.Restricted),
    label: 'Restricted',
    icon: ShieldAlert,
    helper: 'Governance only — not visible to Approvers / Resolvers.',
  },
];

const MAX_BODY = 4000;

function formatRelative(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return iso;
  const delta = Date.now() - ts;
  const sec = Math.max(0, Math.round(delta / 1000));
  if (sec < 5) return 'just now';
  if (sec < 60) return `${sec}s ago`;
  const min = Math.round(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.round(hr / 24);
  if (day < 7) return `${day}d ago`;
  return new Date(iso).toLocaleString();
}

function visibilityMeta(code: CommentVisibilityCode) {
  switch (code) {
    case CommentVisibility.Public:
      return { label: 'Public', tone: 'info', Icon: Users };
    case CommentVisibility.Internal:
      return { label: 'Internal', tone: 'warning', Icon: Lock };
    case CommentVisibility.Restricted:
      return { label: 'Restricted', tone: 'danger', Icon: ShieldAlert };
    default:
      return { label: 'Unknown', tone: 'neutral', Icon: EyeOff };
  }
}

export function TabComments() {
  const { ref } = useParams<{ ref: string }>();
  const reference = ref ?? '';
  const pushToast = useAppStore((s) => s.ui.pushToast);
  const activePersona = useAppStore((s) => s.persona.active);
  const currentUserId = useAppStore((s) => s.auth.user?.id ?? null);

  const { data, isLoading, isError, refetch } = useIncidentComments(reference);
  const addComment = useAddComment(reference);

  const [body, setBody] = useState('');
  const [visibility, setVisibility] = useState<CommentVisibilityCode>(CommentVisibility.Public);

  // Reporter scope → Public only. Operations staff get Public + Internal.
  // Governance / Admin can pick any scope.
  const allowedVisibilities = useMemo<CommentVisibilityCode[]>(() => {
    switch (activePersona) {
      case 'MonitoringGovernance':
      case 'Administrator':
        return [CommentVisibility.Public, CommentVisibility.Internal, CommentVisibility.Restricted];
      case 'Approver':
      case 'Resolver':
        return [CommentVisibility.Public, CommentVisibility.Internal];
      case 'Reporter':
      default:
        return [CommentVisibility.Public];
    }
  }, [activePersona]);

  // Make sure the current visibility selection is always allowed; auto-correct
  // if the user switches personas while a draft is being typed.
  const effectiveVisibility: CommentVisibilityCode = allowedVisibilities.includes(visibility)
    ? visibility
    : (allowedVisibilities[0] ?? CommentVisibility.Public);

  const comments = data?.comments ?? [];
  const totalCount = comments.length;
  const canSubmit = body.trim().length > 0 && body.length <= MAX_BODY && !addComment.isPending;

  const submit = async () => {
    if (!canSubmit) return;
    try {
      await addComment.mutateAsync({
        body: body.trim(),
        visibility: effectiveVisibility,
      });
      setBody('');
      pushToast({
        tone: 'success',
        title: 'Comment posted',
        description: 'The thread has been updated.',
      });
    } catch (err) {
      const e = err as { response?: { data?: { error?: string } }; message?: string };
      pushToast({
        tone: 'error',
        title: 'Failed to post comment',
        description: e?.response?.data?.error ?? e?.message ?? 'Unknown error',
      });
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">Comments</h2>
          {data ? (
            <Badge tone="neutral">
              {totalCount} {totalCount === 1 ? 'comment' : 'comments'}
            </Badge>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <Badge tone="info">GET /api/v1/incidents/{ref}/comments</Badge>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50"
            aria-label="Refresh comments"
          >
            <RefreshCcw className="h-3 w-3" />
            Refresh
          </button>
        </div>
      </CardHeader>

      <CardBody className="space-y-4">
        {/* Composer */}
        <div className="space-y-2 rounded-md border border-slate-200 bg-white p-3">
          <label
            htmlFor="comment-body"
            className="text-[11px] font-semibold uppercase tracking-wide text-slate-500"
          >
            Add a comment
          </label>
          <textarea
            id="comment-body"
            value={body}
            onChange={(e) => setBody(e.target.value.slice(0, MAX_BODY))}
            placeholder="Share an update, ask a question, or document your investigation."
            className={cn(
              'block w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900',
              'placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200',
              'min-h-[88px]',
            )}
            aria-label="Comment body"
            maxLength={MAX_BODY}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Select
                aria-label="Visibility scope"
                value={String(effectiveVisibility)}
                onChange={(e) => setVisibility(Number(e.target.value) as CommentVisibilityCode)}
                options={VISIBILITY_OPTIONS.filter((o) =>
                  allowedVisibilities.includes(Number(o.value) as CommentVisibilityCode),
                ).map((o) => ({ value: o.value, label: o.label }))}
                placeholder="Visibility"
                className="min-w-[160px]"
              />
              <span className="hidden text-[11px] text-slate-500 md:inline">
                {
                  VISIBILITY_OPTIONS.find((o) => Number(o.value) === effectiveVisibility)
                    ?.helper
                }
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500">
                {body.length}/{MAX_BODY}
              </span>
              <Button
                size="sm"
                leftIcon={addComment.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                onClick={() => void submit()}
                disabled={!canSubmit}
                aria-label="Post comment"
              >
                Post
              </Button>
            </div>
          </div>
          {addComment.isError ? (
            <p role="alert" className="text-[12px] text-rose-600">
              {(addComment.error as Error | null)?.message ?? 'Failed to post comment.'}
            </p>
          ) : null}
        </div>

        {/* Thread */}
        {isLoading ? (
          <LoadingState label="Loading comments…" />
        ) : isError ? (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            Failed to load comments.{' '}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => void refetch()}
            >
              Retry
            </button>
          </div>
        ) : comments.length === 0 ? (
          <EmptyState
            icon={<MessageSquare className="h-10 w-10" />}
            title="No comments yet"
            description="Be the first to share an update on this incident."
          />
        ) : (
          <CommentThread comments={comments} currentUserId={currentUserId} />
        )}
      </CardBody>
    </Card>
  );
}

/**
 * Thread rendering — groups by `parentCommentId` so replies sit under their
 * parent row. Top-level comments and standalone entries render flat.
 */
function CommentThread({
  comments,
  currentUserId,
}: {
  comments: IncidentCommentSummary[];
  currentUserId: string | null;
}) {
  // Build a quick lookup and an ordered top-level list.
  const byParent = new Map<string | null, IncidentCommentSummary[]>();
  for (const c of comments) {
    const key = c.parentCommentId ?? null;
    const list = byParent.get(key) ?? [];
    list.push(c);
    byParent.set(key, list);
  }
  const topLevel = byParent.get(null) ?? [];

  return (
    <ol className="space-y-3">
      {topLevel.map((c) => (
        <li key={c.commentId}>
          <CommentRow comment={c} currentUserId={currentUserId} />
          {(() => {
            const replies = byParent.get(c.commentId) ?? [];
            if (replies.length === 0) return null;
            return (
              <ol className="ml-4 mt-2 space-y-2 border-l-2 border-slate-200 pl-4 sm:ml-8">
                {replies.map((reply) => (
                  <li key={reply.commentId}>
                    <CommentRow comment={reply} currentUserId={currentUserId} />
                  </li>
                ))}
              </ol>
            );
          })()}
        </li>
      ))}
    </ol>
  );
}

function CommentRow({
  comment,
  currentUserId,
}: {
  comment: IncidentCommentSummary;
  currentUserId: string | null;
}) {
  const meta = visibilityMeta(comment.visibility);
  const Icon = meta.Icon;
  const initials = (comment.authorDisplayName ?? 'Unknown author').slice(0, 2).toUpperCase();
  const isOwn = Boolean(currentUserId) && comment.authorId === currentUserId;

  return (
    <article className="rounded-md border border-slate-200 bg-white p-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-[10px] font-semibold uppercase tracking-wide text-brand-700"
          >
            {initials}
          </span>
          <div className="flex flex-col">
            <span className="text-[12px] font-semibold text-slate-900">
              {comment.authorDisplayName ?? 'Unknown author'}
              {isOwn ? <span className="ml-1 text-[10px] font-medium text-slate-500">(you)</span> : null}
            </span>
            <span className="text-[11px] text-slate-500">
              {formatRelative(comment.createdAtUtc)}
            </span>
          </div>
        </div>
        <Badge tone={meta.tone as 'info' | 'warning' | 'danger' | 'neutral'}>
          <Icon className="mr-1 inline h-3 w-3" />
          {meta.label}
        </Badge>
      </header>
      <p className="mt-2 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-slate-800">
        {comment.body}
      </p>
    </article>
  );
}

export default TabComments;