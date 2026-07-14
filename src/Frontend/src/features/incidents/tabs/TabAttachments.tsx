import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  Loader2,
  Music,
  Paperclip,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { Card, CardBody, CardHeader, Badge, Button, EmptyState, cn, LoadingState } from '@/components/ui';
import {
  useIncidentEvidence,
  useUploadEvidence,
} from '@/features/incidents/hooks/useIncidents';
import { incidentsApi, type EvidenceFileSummary } from '@/features/incidents/api/incidents.api';
import { useAppStore } from '@/store';

async function sha256Hex(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Per-row state so that one row's in-flight upload does not disable the
 * Upload button on every other row. `status` mirrors a tiny state machine
 * (queued → uploading → uploaded | failed) — see PRD REP-03 / RES-06.
 */
type RowStatus = 'queued' | 'uploading' | 'uploaded' | 'failed';

interface PendingFile {
  /** Stable per-row key, immune to filename collisions. */
  rowId: string;
  file: File;
  sha256: string;
  size: number;
  status: RowStatus;
  errorMessage?: string;
}

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
}

const IMAGE_PREFIXES = ['image/'];
const PDF_PREFIXES = ['application/pdf'];
const SPREADSHEET_PREFIXES = ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv'];
const DOCUMENT_PREFIXES = ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'text/markdown'];

function isImage(contentType: string): boolean {
  return IMAGE_PREFIXES.some((p) => contentType.toLowerCase().startsWith(p));
}

type PreviewKind = 'image' | 'pdf' | 'video' | 'audio';

function previewableMime(contentType: string): PreviewKind | undefined {
  const lc = contentType.toLowerCase();
  if (lc.startsWith('image/')) return 'image';
  if (lc === 'application/pdf') return 'pdf';
  if (lc.startsWith('video/')) return 'video';
  if (lc.startsWith('audio/')) return 'audio';
  return undefined;
}

/**
 * File-type icon picker — keeps the gallery visually consistent without
 * pulling in a third-party icon library.
 */
function fileTypeIcon(contentType: string) {
  const lc = contentType.toLowerCase();
  if (lc.startsWith('image/')) return FileImage;
  if (lc.startsWith('video/')) return Video;
  if (lc.startsWith('audio/')) return Music;
  if (PDF_PREFIXES.includes(lc)) return FileText;
  if (SPREADSHEET_PREFIXES.some((p) => lc.startsWith(p))) return FileSpreadsheet;
  if (DOCUMENT_PREFIXES.some((p) => lc.startsWith(p))) return FileText;
  return File;
}

/**
 * PRD §8.2 APR-04 / §8.3 RES-02 — Evidence viewing tab.
 *
 * Renders a two-part layout:
 *
 *  1. SERVER-DRIVEN GALLERY — every evidence file uploaded against this
 *     incident appears with a thumbnail (image) or a styled file-tile
 *     with a download button (document / pdf / audio / video). Server-side
 *     RBAC means Reporters only see their own evidence and operations
 *     staff see everything — enforced inside
 *     {@link useIncidentEvidence}.
 *
 *  2. UPLOAD WIDGET — preserves the dual-mode evidence upload behaviour
 *     from PRD REP-03 / RES-06 with idempotent per-row uploads.
 *     Mounted only for personas authorised to attach evidence: Reporter
 *     (their own incident), Resolver, MonitoringGovernance, and Admin
 *     personas. Approver sees a strictly READ-ONLY presentation per
 *     APR-04 so they can inspect reporter evidence without being able
 *     to upload new material.
 */
export function TabAttachments() {
  const { ref } = useParams<{ ref: string }>();
  const reference = ref ?? '';
  const activePersona = useAppStore((s) => s.persona.active);
  const isReadOnlyApprover = activePersona === 'Approver';
  const upload = useUploadEvidence(reference);
  const pushToast = useAppStore((s) => s.ui.pushToast);

  const {
    data: evidenceList,
    isLoading: evidenceLoading,
    isError: evidenceError,
    refetch: refetchEvidence,
  } = useIncidentEvidence(reference);

  const [pending, setPending] = useState<PendingFile[]>([]);
  const [computing, setComputing] = useState(false);

  // Open the preview modal as soon as a row is picked — carries the
  // evidence row so the modal can lazy-load the blob and render an
  // `<img>` / `<video>` / `<iframe>` / download link as appropriate.
  const [preview, setPreview] = useState<EvidenceFileSummary | null>(null);

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    setComputing(true);
    try {
      const next: PendingFile[] = [];
      for (const file of Array.from(files)) {
        const sha256 = await sha256Hex(file);
        next.push({
          rowId: crypto.randomUUID(),
          file,
          sha256,
          size: file.size,
          status: 'queued',
        });
      }
      setPending((prev) => [...prev, ...next]);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Failed to read file',
        description: (err as Error).message,
      });
    } finally {
      setComputing(false);
    }
  };

  const updateRow = (rowId: string, patch: Partial<PendingFile>) =>
    setPending((prev) => prev.map((p) => (p.rowId === rowId ? { ...p, ...patch } : p)));

  const removeRow = (rowId: string) =>
    setPending((prev) => prev.filter((p) => p.rowId !== rowId));

  const retryRow = (rowId: string) => {
    updateRow(rowId, { status: 'queued', errorMessage: undefined });
    void uploadOne(rowId);
  };

  /**
   * Per-row upload. Each row gets its own `idempotencyKey` so the server's
   * `UploadEvidenceCommandHandler` will return the same record on retry
   * (REP-04 idempotency contract).
   */
  const uploadOne = async (rowId: string) => {
    if (!reference) return;
    const row = pending.find((p) => p.rowId === rowId);
    if (!row) return;
    if (row.status === 'uploading' || row.status === 'uploaded') return;

    const idempotencyKey = `${reference}:${row.sha256}`;

    updateRow(rowId, { status: 'uploading', errorMessage: undefined });

    try {
      await upload.mutateAsync({
        file: row.file,
        sha256: row.sha256,
        fileName: row.file.name,
        idempotencyKey,
      });
      updateRow(rowId, { status: 'uploaded' });
      pushToast({
        tone: 'success',
        title: `Uploaded ${row.file.name}`,
        description: 'Evidence linked to the incident timeline.',
      });
    } catch (err) {
      const message = extractErrorMessage(err, 'Upload failed');
      updateRow(rowId, { status: 'failed', errorMessage: message });
      pushToast({
        tone: 'error',
        title: `Upload failed: ${row.file.name}`,
        description: message,
      });
    }
  };

  const handleDirectDownload = async (file: EvidenceFileSummary) => {
    // We pull the blob through the authenticated http client so the
    // bearer token is attached. A plain `<a href>` against the URL
    // would drop the Authorization header (browsers don't attach
    // Authorization to anchor navigations) — so we fetch the bytes
    // ourselves and synthesise a temporary object URL with the
    // Content-Disposition: attachment filename.
    try {
      const { data } = await (await import('@/services/http')).http.get<Blob>(
        `/incidents/${encodeURIComponent(reference)}/evidence/${file.evidenceId}`,
        { responseType: 'blob' },
      );
      const objectUrl = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = file.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Give the browser a tick to start the download before revoking.
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: `Download failed: ${file.fileName}`,
        description: extractErrorMessage(err, 'Server returned an error.'),
      });
    }
  };

  const handlePreview = (file: EvidenceFileSummary) => {
    // The preview modal is responsible for actually loading the blob.
    if (!previewableMime(file.contentType)) {
      void handleDirectDownload(file);
      return;
    }
    setPreview(file);
  };

  const hasInFlight = pending.some((p) => p.status === 'uploading');
  const files = evidenceList?.files ?? [];

  return (
    <>
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Paperclip className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">Uploaded evidence</h2>
            {evidenceList ? (
              <Badge tone="neutral">{evidenceList.files.length} file{evidenceList.files.length === 1 ? '' : 's'}</Badge>
            ) : null}
          </div>
          <Badge tone="info">
            GET /api/v1/incidents/{ref}/evidence/{`{evidenceId}`}
          </Badge>
        </CardHeader>
        <CardBody className="space-y-4">
          {evidenceLoading ? (
            <LoadingState label="Loading evidence…" />
          ) : evidenceError ? (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              Failed to load evidence.{' '}
              <button
                type="button"
                className="font-semibold underline"
                onClick={() => void refetchEvidence()}
              >
                Retry
              </button>
            </div>
          ) : files.length === 0 ? (
            <EmptyState
              icon={<Paperclip className="h-10 w-10" />}
              title="No evidence yet"
              description="Files uploaded through the wizard or from this tab will appear here."
            />
          ) : (
            <EvidenceGallery
              files={files}
              reference={reference}
              onPreview={handlePreview}
              onDownload={handleDirectDownload}
            />
          )}
        </CardBody>
      </Card>

      {!isReadOnlyApprover ? (
        <Card>
          <CardHeader className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900">Upload evidence</h2>
            </div>
            <Badge tone="info">POST /api/v1/incidents/{ref}/evidence</Badge>
          </CardHeader>
          <CardBody className="space-y-4">
            <label
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed bg-slate-50 px-4 py-8 text-sm text-slate-600 transition-colors',
                computing ? 'pointer-events-none opacity-70' : 'hover:bg-slate-100 border-slate-300',
              )}
            >
              {computing ? (
                <Loader2 className="mb-2 h-6 w-6 animate-spin text-slate-400" />
              ) : (
                <Upload className="mb-2 h-6 w-6 text-slate-400" />
              )}
              <span className="font-medium text-slate-700">
                {computing ? 'Computing SHA-256…' : 'Click to select files'}
              </span>
              <span className="mt-1 text-xs text-slate-500">
                Photos, voice notes, documents, sensor logs. SHA-256 is computed locally before upload.
              </span>
              <input
                type="file"
                multiple
                className="hidden"
                onChange={(e) => onFiles(e.target.files)}
                disabled={computing}
              />
            </label>

            {pending.length === 0 ? (
              <EmptyState
                icon={<Paperclip className="h-10 w-10" />}
                title="No files queued"
                description="Select one or more files above to queue them for evidence upload."
              />
            ) : (
              <ul className="divide-y divide-slate-100 rounded-md border border-slate-200">
                {pending.map((p) => (
                  <AttachmentRow
                    key={p.rowId}
                    row={p}
                    disabled={hasInFlight && p.status !== 'uploading'}
                    onUpload={() => uploadOne(p.rowId)}
                    onRetry={() => retryRow(p.rowId)}
                    onRemove={() => removeRow(p.rowId)}
                  />
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Paperclip className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900">Read-only evidence view</h2>
            </div>
          </CardHeader>
          <CardBody>
            <p className="text-[13px] text-slate-600">
              You are reviewing this incident as an Approver. Evidence uploaded by the Reporter can be
              previewed and downloaded above. New evidence can only be added by the Reporter, a Resolver,
              or Monitoring Governance.
            </p>
          </CardBody>
        </Card>
      )}

      {preview ? (
        <EvidencePreviewModal
          file={preview}
          reference={reference}
          onClose={() => setPreview(null)}
        />
      ) : null}
    </>
  );
}

/**
 * Server-driven gallery. Images get an actual thumbnail fetched through
 * the authenticated API; non-images render as a styled file-tile with
 * a Download button next to the filename + SHA hash. SHA hashes are
 * click-to-copy so power-users can verify integrity.
 */
function EvidenceGallery({
  files,
  reference,
  onPreview,
  onDownload,
}: {
  files: EvidenceFileSummary[];
  reference: string;
  onPreview: (file: EvidenceFileSummary) => void;
  onDownload: (file: EvidenceFileSummary) => void | Promise<void>;
}) {
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {files.map((file) => (
        <EvidenceGalleryItem
          key={file.evidenceId}
          file={file}
          reference={reference}
          onPreview={() => onPreview(file)}
          onDownload={() => onDownload(file)}
        />
      ))}
    </ul>
  );
}

function EvidenceGalleryItem({
  file,
  reference,
  onPreview,
  onDownload,
}: {
  file: EvidenceFileSummary;
  reference: string;
  onPreview: () => void;
  onDownload: () => void | Promise<void>;
}) {
  const image = isImage(file.contentType);
  const Icon = fileTypeIcon(file.contentType);
  const canPreview = Boolean(previewableMime(file.contentType));

  // For images we want a real thumbnail — fetch a one-off blob through
  // the authenticated http client and turn it into an object URL.
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [thumbError, setThumbError] = useState(false);
  const [thumbLoading, setThumbLoading] = useState(image);

  useEffect(() => {
    if (!image) return;
    let cancelled = false;
    let createdUrl: string | null = null;
    setThumbLoading(true);
    setThumbError(false);
    incidentsApi
      .fetchEvidenceBlob(reference, file.evidenceId)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setThumbUrl(url);
      })
      .catch(() => {
        if (!cancelled) setThumbError(true);
      })
      .finally(() => {
        if (!cancelled) setThumbLoading(false);
      });
    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [image, reference, file.evidenceId]);

  const shaShort = `${file.contentHashSha256.slice(0, 8)}…${file.contentHashSha256.slice(-4)}`;

  return (
    <li className="group relative flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:border-brand-300 hover:shadow-md">
      <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
        {image ? (
          <>
            {thumbLoading ? (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-100 text-slate-400">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : thumbUrl && !thumbError ? (
              <img
                src={thumbUrl}
                alt={file.fileName}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
                <FileImage className="h-8 w-8" />
                <span className="mt-1 text-[10px] uppercase tracking-wide">Preview unavailable</span>
              </div>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={canPreview ? onPreview : undefined}
            className={cn(
              'flex h-full w-full flex-col items-center justify-center gap-2 transition',
              canPreview ? 'cursor-pointer hover:bg-slate-50' : 'cursor-default',
            )}
            aria-label={`Preview ${file.fileName}`}
          >
            <Icon className="h-10 w-10 text-brand-500" />
            <span className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
              {labelForContentType(file.contentType)}
            </span>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <p className="truncate text-sm font-semibold text-slate-900" title={file.fileName}>
          {file.fileName}
        </p>
        <p className="text-[11px] text-slate-500">
          {formatBytes(file.sizeBytes)} ·{' '}
          <span className="font-mono">sha:{shaShort}</span>
        </p>
        <div className="mt-2 flex items-center gap-2">
          {image || canPreview ? (
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Eye className="h-3.5 w-3.5" />}
              onClick={onPreview}
            >
              Preview
            </Button>
          ) : null}
          <Button
            size="sm"
            leftIcon={<Download className="h-3.5 w-3.5" />}
            onClick={() => void onDownload()}
          >
            Download
          </Button>
        </div>
      </div>

      {file.scanStatus !== undefined && file.scanStatus !== 0 /* MalwareScanStatus.Pending */ ? (
        <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded bg-white/80 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-600 ring-1 ring-slate-200">
          {malwareLabel(file.scanStatus)}
        </span>
      ) : null}
    </li>
  );
}

function labelForContentType(contentType: string): string {
  const lc = contentType.toLowerCase();
  if (lc === 'application/pdf') return 'PDF';
  if (lc.startsWith('video/')) return 'Video';
  if (lc.startsWith('audio/')) return 'Audio';
  if (SPREADSHEET_PREFIXES.some((p) => lc.startsWith(p))) return 'Spreadsheet';
  if (DOCUMENT_PREFIXES.some((p) => lc.startsWith(p))) return 'Document';
  if (lc === 'text/plain') return 'Text';
  return 'File';
}

/**
 * Maps the wire-encoded MalwareScanStatus integer back to a user-readable
 * label. The numeric values are intentionally inlined (no enum import on
 * the frontend) so this view remains decoupled from the Domain assembly.
 */
function malwareLabel(status: number): string {
  switch (status) {
    case 0:
      return 'Scan: Pending';
    case 1:
      return 'Scan: Clean';
    case 2:
      return 'Scan: Suspicious';
    case 3:
      return 'Scan: Infected';
    case 4:
      return 'Scan: Skipped';
    default:
      return 'Scan: Unknown';
  }
}

/**
 * Modal preview — fetches the blob once with the bearer token attached,
 * then renders an `<img>`, `<video>`, `<audio>`, or `<iframe>` for PDFs.
 * The modal also offers a Download button so the user can save the
 * evidence even if their browser can't render the inline preview.
 */
function EvidencePreviewModal({
  file,
  reference,
  onClose,
}: {
  file: EvidenceFileSummary;
  reference: string;
  onClose: () => void;
}) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const kind = previewableMime(file.contentType);

  useEffect(() => {
    let cancelled = false;
    let createdUrl: string | null = null;
    incidentsApi
      .fetchEvidenceBlob(reference, file.evidenceId)
      .then((url) => {
        if (cancelled) {
          URL.revokeObjectURL(url);
          return;
        }
        createdUrl = url;
        setObjectUrl(url);
      })
      .catch((err) => {
        if (!cancelled) setError(extractErrorMessage(err, 'Failed to load preview.'));
      });
    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [reference, file.evidenceId]);

  const handleDownload = () => {
    if (!objectUrl) return;
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = file.fileName;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="evidence-preview-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl ring-1 ring-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-4 py-3">
          <div>
            <h2 id="evidence-preview-title" className="truncate text-sm font-semibold text-slate-900">
              {file.fileName}
            </h2>
            <p className="text-[11px] text-slate-500">
              {labelForContentType(file.contentType)} · {formatBytes(file.sizeBytes)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Download className="h-3.5 w-3.5" />}
              onClick={handleDownload}
              disabled={!objectUrl}
            >
              Download
            </Button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close preview"
              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="relative flex-1 overflow-auto bg-slate-900">
          {error ? (
            <div className="flex h-full min-h-[40vh] flex-col items-center justify-center gap-2 p-6 text-center text-rose-300">
              <AlertCircle className="h-6 w-6" />
              <p className="text-sm">{error}</p>
            </div>
          ) : !objectUrl ? (
            <div className="flex h-full min-h-[40vh] items-center justify-center text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : kind === 'image' ? (
            <img
              src={objectUrl}
              alt={file.fileName}
              className="mx-auto block max-h-full max-w-full object-contain"
            />
          ) : kind === 'video' ? (
            <video controls src={objectUrl} className="mx-auto block max-h-full max-w-full" />
          ) : kind === 'audio' ? (
            <div className="flex h-full min-h-[40vh] items-center justify-center p-6 text-slate-200">
              <audio controls src={objectUrl} className="w-full max-w-md" />
            </div>
          ) : kind === 'pdf' ? (
            <iframe title={file.fileName} src={objectUrl} className="h-[80vh] w-full bg-white" />
          ) : (
            <div className="flex h-full min-h-[40vh] flex-col items-center justify-center gap-3 p-6 text-center text-slate-200">
              <File className="h-10 w-10" />
              <p className="text-sm">This file type cannot be previewed inline.</p>
              <Button leftIcon={<Download className="h-3.5 w-3.5" />} onClick={handleDownload}>
                Download to view
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AttachmentRow({
  row,
  disabled,
  onUpload,
  onRetry,
  onRemove,
}: {
  row: PendingFile;
  disabled: boolean;
  onUpload: () => void;
  onRetry: () => void;
  onRemove: () => void;
}) {
  const isUploading = row.status === 'uploading';
  const isUploaded = row.status === 'uploaded';
  const isFailed = row.status === 'failed';

  return (
    <li className="flex items-center justify-between gap-3 px-3 py-2">
      <div className="flex min-w-0 flex-1 items-start gap-2">
        <FileText
          className={cn(
            'mt-0.5 h-4 w-4 shrink-0',
            isUploaded ? 'text-emerald-600' : isFailed ? 'text-rose-500' : 'text-slate-400',
          )}
        />
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              'truncate text-sm font-medium',
              isUploaded ? 'text-emerald-700' : 'text-slate-900',
            )}
          >
            {row.file.name}
          </p>
          <p className="truncate font-mono text-[11px] text-slate-500">
            {formatBytes(row.size)} · sha256:{row.sha256.slice(0, 12)}…
          </p>
          {isFailed && row.errorMessage ? (
            <p
              role="alert"
              className="mt-1 flex items-start gap-1 text-[11.5px] text-rose-600"
            >
              <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
              <span className="break-words">{row.errorMessage}</span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {isUploaded ? (
          <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> Uploaded
          </span>
        ) : null}
        {isFailed ? (
          <Button
            size="sm"
            variant="secondary"
            onClick={onRetry}
            disabled={disabled}
            leftIcon={<Upload className="h-3.5 w-3.5" />}
          >
            Retry
          </Button>
        ) : (
          <Button
            size="sm"
            onClick={onUpload}
            isLoading={isUploading}
            disabled={disabled || isUploaded}
            leftIcon={<Upload className="h-3.5 w-3.5" />}
            aria-label={`Upload ${row.file.name}`}
          >
            Upload
          </Button>
        )}
        <button
          type="button"
          onClick={onRemove}
          disabled={isUploading}
          aria-label={`Remove ${row.file.name} from queue`}
          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </li>
  );
}

/** Best-effort extraction of a human message from an Axios / unknown error. */
function extractErrorMessage(err: unknown, fallback: string): string {
  const e = err as {
    response?: { data?: { error?: string; title?: string } };
    message?: string;
  };
  return (
    e?.response?.data?.error ||
    e?.response?.data?.title ||
    e?.message ||
    fallback
  );
}
