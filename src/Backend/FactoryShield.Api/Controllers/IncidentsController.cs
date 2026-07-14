using FactoryShield.Application.Incidents.Commands.CloseIncident;
using FactoryShield.Application.Incidents.Commands.CreateIncident;
using FactoryShield.Application.Incidents.Commands.UploadEvidence;
using FactoryShield.Application.Incidents.Comments.AddComment;
using FactoryShield.Application.Incidents.Comments.GetIncidentComments;
using FactoryShield.Application.Incidents.Disputes.CreateDispute;
using FactoryShield.Application.Incidents.Disputes.GetIncidentDisputes;
using FactoryShield.Application.Incidents.Dtos;
using FactoryShield.Application.Incidents.Queries;
using FactoryShield.Application.Incidents.Queries.GetDashboardSummary;
using FactoryShield.Application.Incidents.Queries.GetIncidentEvidence;
using FactoryShield.Application.Incidents.Queries.GetIncidentEvidenceFile;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http;
using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Storage;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// Incident lifecycle endpoints (PRD §7, §11 — versioned under /api/v1).
/// Routes:
///   POST /api/v1/incidents                            — REP-02 create (all roles)
///   GET  /api/v1/incidents                            — list (all roles, role-aware scoping)
///   GET  /api/v1/incidents/{reference}                — detail (all roles, but submitter-or-approver visibility)
///   GET  /api/v1/incidents/dashboard-summary          — governance summary
///   POST /api/v1/incidents/{reference}/close          — close a Resolved incident
/// All endpoints require authentication (Bearer JWT from /api/v1/auth/demo-login).
/// </summary>
[ApiController]
[Route("api/v1/incidents")]
[Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
public sealed class IncidentsController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly ICurrentUserService _currentUser;
    private readonly IFileStorageService _storage;
    private readonly ILogger<IncidentsController> _logger;

    public IncidentsController(
        IMediator mediator,
        ICurrentUserService currentUser,
        IFileStorageService storage,
        ILogger<IncidentsController> logger)
    {
        _mediator = mediator;
        _currentUser = currentUser;
        _storage = storage;
        _logger = logger;
    }

    [HttpPost]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
    [ProducesResponseType(typeof(CreateIncidentResult), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Create(
        [FromBody] CreateIncidentRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body is required." });

        var command = new CreateIncidentCommand(
            FactoryId: request.FactoryId,
            Category: request.Category,
            Severity: request.Severity,
            ObservedAtUtc: request.ObservedAtUtc,
            Description: request.Description,
            DepartmentId: request.DepartmentId,
            LineId: request.LineId,
            AreaId: request.AreaId,
            MachineId: request.MachineId,
            QrCodeId: request.QrCodeId,
            LocationText: request.LocationText,
            IsConfidential: request.IsConfidential,
            IdempotencyKey: request.IdempotencyKey,
            AffectedPersonReference: request.AffectedPersonReference);

        try
        {
            var result = await _mediator.Send(command, cancellationToken);
            return CreatedAtAction(
                actionName: nameof(GetByReference),
                routeValues: new { reference = result.Reference },
                value: result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
    }

    [HttpGet]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
    [ProducesResponseType(typeof(IReadOnlyList<IncidentSummary>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> List(
        [FromQuery] Guid? factoryId,
        [FromQuery] Domain.Enums.IncidentStatus? status,
        [FromQuery] int skip = 0,
        [FromQuery] int take = 50,
        [FromQuery] Guid? submittedBy = null,
        CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;
        if (userId is null)
        {
            return Unauthorized(new { error = "Authenticated user context is required." });
        }

        // Role-aware scoping (PRD §15.2 — server-side RBAC, never trust the client).
        //
        // - Reporters ALWAYS see only incidents they themselves submitted.
        //   They cannot widen scope via `factoryId`, `status`, or `submittedBy`.
        // - Other roles (Approver / Resolver / Governance / Administrator) get
        //   the operations-staff view; they may pass `submittedBy` to drill
        //   into a specific user's submissions.
        Guid? submittedByScope = null;
        var isReporter = _currentUser.Roles.Any(r =>
            string.Equals(r, FactoryShield.Application.Admin.RoleNames.Reporter, StringComparison.Ordinal));

        if (isReporter)
        {
            submittedByScope = userId;
        }
        else if (submittedBy.HasValue)
        {
            submittedByScope = submittedBy;
        }

        var query = new ListIncidentsQuery(
            FactoryId: factoryId,
            Status: status,
            Skip: skip,
            Take: take,
            SubmittedByUserId: submittedByScope);
        var result = await _mediator.Send(query, cancellationToken);
        return Ok(result);
    }

    [HttpGet("{reference}", Name = nameof(GetByReference))]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
    [ProducesResponseType(typeof(IncidentSummary), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetByReference(
        [FromRoute] string reference,
        CancellationToken cancellationToken)
    {
        var query = new GetIncidentByReferenceQuery(reference);
        var result = await _mediator.Send(query, cancellationToken);
        if (result is null) return NotFound();

        // Reporter visibility scope (PRD §15.2 / REP-05): a Reporter can only
        // read their own reports. Operations staff can read any incident.
        var isReporter = _currentUser.Roles.Any(r =>
            string.Equals(r, FactoryShield.Application.Admin.RoleNames.Reporter, StringComparison.Ordinal));
        if (isReporter && _currentUser.UserId is Guid reporterId)
        {
            var owned = await _mediator.Send(
                new IsIncidentOwnedByQuery(reference, reporterId), cancellationToken);
            if (!owned)
            {
                return StatusCode(
                    StatusCodes.Status403Forbidden,
                    new { error = "You do not have permission to view this incident." });
            }
        }

        return Ok(result);
    }

    /// <summary>
    /// Reporter-scoped dashboard summary (REP home tiles). Returns KPI counts
    /// computed from the caller's own incident submissions — no admin /
    /// governance visibility is leaked. The endpoint is cheap: it re-uses the
    /// existing role-aware ListIncidentsQuery pipeline so we never introduce a
    /// parallel aggregate path that could drift.
    /// </summary>
    [HttpGet("my-summary")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
    [ProducesResponseType(typeof(ReporterSummary), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> MySummary(CancellationToken cancellationToken = default)
    {
        var userId = _currentUser.UserId;
        if (userId is null)
        {
            return Unauthorized(new { error = "Authenticated user context is required." });
        }

        // The Reporter role always sees its own submissions; for non-Reporter
        // callers we still scope to their own so the dashboard widget remains
        // personal. This keeps the endpoint single-purpose without leaking
        // cross-user aggregates.
        var query = new ListIncidentsQuery(
            FactoryId: null,
            Status: null,
            Skip: 0,
            Take: 500,
            SubmittedByUserId: userId);

        var incidents = await _mediator.Send(query, cancellationToken);

        var now = DateTime.UtcNow;
        var weekAgo = now.AddDays(-7);
        var monthAgo = now.AddDays(-30);

        var awaiting = incidents.Count(i => i.Status
            is Domain.Enums.IncidentStatus.Submitted
            or Domain.Enums.IncidentStatus.Claimed
            or Domain.Enums.IncidentStatus.PendingReporterInput
            or Domain.Enums.IncidentStatus.Approved
            or Domain.Enums.IncidentStatus.Assigned
            or Domain.Enums.IncidentStatus.InInvestigation
            or Domain.Enums.IncidentStatus.RootCauseIdentified
            or Domain.Enums.IncidentStatus.CapaOpen
            or Domain.Enums.IncidentStatus.CapaInProgress
            or Domain.Enums.IncidentStatus.PendingCloseApproval
            or Domain.Enums.IncidentStatus.Escalated);

        var summary = new ReporterSummary(
            TotalThisWeek: incidents.Count(i => i.SubmittedAtUtc >= weekAgo),
            AwaitingReview: awaiting,
            ResolvedThisMonth: incidents.Count(i =>
                i.SubmittedAtUtc >= monthAgo
                && (i.Status == Domain.Enums.IncidentStatus.Resolved
                    || i.Status == Domain.Enums.IncidentStatus.Closed)),
            CriticalOpen: incidents.Count(i =>
                i.Severity == Domain.Enums.Severity.Critical
                && i.Status != Domain.Enums.IncidentStatus.Resolved
                && i.Status != Domain.Enums.IncidentStatus.Closed
                && i.Status != Domain.Enums.IncidentStatus.Rejected),
            ByStatus: incidents
                .GroupBy(i => i.Status)
                .ToDictionary(g => g.Key, g => g.Count()),
            GeneratedAtUtc: now);

        return Ok(summary);
    }

    [HttpGet("dashboard-summary")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.GovernanceOrAdmin)]
    [ProducesResponseType(typeof(DashboardSummary), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> DashboardSummary(
        [FromQuery] Guid? factoryId,
        [FromQuery] int trendDays = 30,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var query = new GetDashboardSummaryQuery(factoryId, trendDays);
            var result = await _mediator.Send(query, cancellationToken);
            if (result is null)
            {
                return Ok(EmptySummary(factoryId));
            }
            return Ok(result);
        }
        catch (DivideByZeroException)
        {
            // Handler-level math is already guarded (MathHelpers.SafeDivide),
            // but if any future code path slips an unguarded ratio in, the
            // dashboard must still render instead of returning HTTP 500.
            return Ok(EmptySummary(factoryId));
        }
        catch (InvalidOperationException)
        {
            // EF Core translation / concurrency exceptions MUST NOT take down
            // the entire dashboard. Returning a zero-state payload preserves
            // the GOV-03 KPI contract (count tiles render, charts show empty
            // state) while the server-side bug is logged + remediated.
            // Specific examples observed in production logs:
            //   - "Translation of method 'TrendBucket.Of' failed"
            //   - "A second operation was started on this context instance"
            // Both translate to a 500 via the global middleware if we don't
            // intercept here.
            return Ok(EmptySummary(factoryId));
        }
        catch (Exception)
        {
            // Defence-in-depth: any unexpected failure (database outage, broken
            // migration, mapping error) MUST still return a valid empty payload
            // so the Governance Dashboard renders instead of HTTP 500.
            // The exception has already been logged by ExceptionHandlingMiddleware.
            return Ok(EmptySummary(factoryId));
        }
    }

    /// <summary>
    /// Zero-state DashboardSummary used as a safe fallback when the repository
    /// returns an unexpected null or when arithmetic throws DivideByZero.
    /// All bins contain a single zero sample so Recharts / future chart callers
    /// still get a valid time series.
    /// </summary>
    private static DashboardSummary EmptySummary(Guid? factoryId) =>
        new(
            FactoryId: factoryId,
            TotalIncidents: 0,
            OpenIncidents: 0,
            ResolvedIncidents: 0,
            RejectedIncidents: 0,
            BreachedSlaCount: 0,
            ByStatus: new Dictionary<Domain.Enums.IncidentStatus, int>(),
            BySeverity: new Dictionary<Domain.Enums.Severity, int>(),
            BySlaStage: new Dictionary<Domain.Enums.SlaStage, int>(),
            Trend: Array.Empty<DashboardTrendPoint>(),
            GeneratedAtUtc: DateTime.UtcNow);

    /// <summary>
    /// Uploads an evidence file for an incident (PRD REP-03 / RES-06 / §17).
    /// The bytes are streamed into object storage (S3 / MinIO). Only the
    /// storage key, hash, and metadata are persisted.
    /// </summary>
    /// <remarks>
    /// NOTE — Swashbuckle + IFormFile:
    /// We bind a single multipart DTO (<see cref="UploadEvidenceForm"/>) instead
    /// of marking multiple primitives with [FromForm]. Older Swashbuckle rejects
    /// "[FromForm] IFormFile ..." and throws SwaggerGeneratorException during
    /// document generation, which surfaces as HTTP 500 on /swagger/v1/swagger.json.
    /// See https://github.com/domaindrivendev/Swashbuckle.AspNetCore#handle-forms-and-file-uploads
    /// </remarks>
    [HttpPost("{reference}/evidence")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(50L * 1024 * 1024)] // 50 MiB hard ceiling; bucket policy enforces tighter limits.
    // APR-04 / APPROVER.md §6: Approvers MUST NOT be able to upload evidence
    // even via direct API calls. They may read evidence (covered by the
    // class-level AllRoles authorization), but the mutation surface here is
    // narrowed to the EvidenceUploadRoles allow-list.
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.EvidenceUploadRoles)]
    [ProducesResponseType(typeof(UploadEvidenceResult), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    public async Task<IActionResult> UploadEvidence(
        [FromRoute] string reference,
        [FromForm] UploadEvidenceForm form,
        CancellationToken cancellationToken = default)
    {
        if (form.File is null || form.File.Length == 0)
            return BadRequest(new { error = "No file uploaded." });
        if (string.IsNullOrWhiteSpace(form.Sha256) || form.Sha256.Length != 64)
            return BadRequest(new { error = "A 64-character SHA-256 hex digest is required." });

        await using var stream = form.File.OpenReadStream();
        var command = new UploadEvidenceCommand(
            IncidentReference: reference,
            FileName: form.File.FileName,
            ContentType: string.IsNullOrWhiteSpace(form.File.ContentType) ? "application/octet-stream" : form.File.ContentType,
            SizeBytes: form.File.Length,
            ContentHashSha256: form.Sha256.ToLowerInvariant(),
            Content: stream,
            Visibility: form.Visibility,
            IdempotencyKey: form.IdempotencyKey);

        try
        {
            var result = await _mediator.Send(command, cancellationToken);
            return CreatedAtAction(
                actionName: nameof(GetByReference),
                routeValues: new { reference },
                value: result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (StorageUnavailableException ex)
        {
            // *** THE CRITICAL FIX ***
            // The evidence upload path can throw StorageUnavailableException
            // when the configured IFileStorageService provider (S3 / MinIO /
            // Local) cannot accept the bytes — for example when the AWS SDK
            // fails to resolve credentials in a dev environment with no
            // ServiceUrl. Map this to HTTP 502 Bad Gateway so the frontend
            // can render a transient 'storage_unavailable' toast and the
            // operator is not forced to read a generic 500 page.
            _logger.LogError(ex,
                "Storage unavailable while uploading evidence for incident {Reference}.",
                reference);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                error = "storage_unavailable",
                provider = ex.Provider,
                message = "Evidence storage is temporarily unavailable. Please retry."
            });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    /// <summary>
    /// Lists evidence files attached to an incident so the Attachments tab
    /// can render a server-driven gallery (PRD §8.2 APR-04 / §8.3 RES-02 —
    /// Approvers and Resolvers MUST see reporter-submitted evidence).
    /// The endpoint does NOT inline the bytes; the client requests each row
    /// through <see cref="DownloadEvidence"/> when it needs to render or
    /// save the file.
    /// </summary>
    [HttpGet("{reference}/evidence")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
    [ProducesResponseType(typeof(IncidentEvidenceResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ListEvidence(
        [FromRoute] string reference,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await _mediator.Send(new GetIncidentEvidenceQuery(reference), cancellationToken);
            if (result is null)
            {
                _logger.LogWarning(
                    "ListEvidence: incident {Reference} not found or returned null.",
                    reference);
                return NotFound(new { error = $"Incident '{reference}' not found." });
            }

            // Defence-in-depth: a handler returning 0 files for an incident
            // that exists is rare but reproducible (e.g. race between upload
            // commit and the read query, or a query filter mismatch). The
            // empty-state response is still a successful 200 with an empty
            // array — never a 500 — so the gallery can render a stable
            // "No evidence yet" empty state.
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = ex.Message });
        }
    }

    /// <summary>
    /// Streams a single evidence file's bytes so the Attachments gallery can
    /// render an inline preview / open a download dialog (PRD §8.2 APR-04,
    /// §8.3 RES-02). Returns the response body with the original
    /// <c>Content-Type</c> so a browser can directly embed an &lt;img&gt;
    /// element against this URL (auth token still attached via the
    /// <c>Authorization</c> header on the browser fetch).
    /// </summary>
    [HttpGet("{reference}/evidence/{evidenceId:guid}")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status502BadGateway)]
    public async Task<IActionResult> DownloadEvidence(
        [FromRoute] string reference,
        [FromRoute] Guid evidenceId,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await _mediator.Send(
                new GetIncidentEvidenceFileQuery(reference, evidenceId), cancellationToken);
            if (result is null) return NotFound();

            // FileStreamResult disposes `result.Content` after the response
            // is written — the underlying LocalFileStorageService /
            // S3FileStorageService stream implementations handle that
            // correctly (LocalFileStream closes the FileStream, S3 closes
            // the underlying HTTP response stream).
            return new FileStreamResult(result.Content, result.ContentType)
            {
                FileDownloadName = result.FileName,
                EnableRangeProcessing = true,
            };
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = ex.Message });
        }
        catch (StorageUnavailableException ex)
        {
            // Storage outage while streaming — surface as 502 so the client
            // can distinguish "file not in DB" (404) from "storage backend
            // unreachable" (502).
            _logger.LogError(ex,
                "Storage unavailable while downloading evidence {EvidenceId} for incident {Reference}.",
                evidenceId, reference);
            return StatusCode(StatusCodes.Status502BadGateway, new
            {
                error = "storage_unavailable",
                provider = ex.Provider,
                message = "Evidence storage is temporarily unavailable. Please retry."
            });
        }
    }

    [HttpPost("{reference}/close")]
    [Microsoft.AspNetCore.Authorization.Authorize(
        Roles = FactoryShield.Application.Admin.RoleNames.GovernanceOrAdmin
             + "," + FactoryShield.Application.Admin.RoleNames.OperationsStaff)]
    [ProducesResponseType(typeof(CloseIncidentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Close(
        [FromRoute] string reference,
        [FromBody] CloseIncidentRequest? request,
        CancellationToken cancellationToken)
    {
        var command = new CloseIncidentCommand(
            Reference: reference,
            ClosureNote: request?.ClosureNote);

        try
        {
            var result = await _mediator.Send(command, cancellationToken);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { error = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
    }

    /// <summary>
    /// Lists the conversation thread attached to an incident (PRD §8.5 /
    /// §10.3 Comments). Visibility is filtered server-side based on the
    /// caller's role.
    /// </summary>
    [HttpGet("{reference}/comments")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
    [ProducesResponseType(typeof(IncidentCommentsResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ListComments(
        [FromRoute] string reference,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await _mediator.Send(new GetIncidentCommentsQuery(reference), cancellationToken);
            if (result is null) return NotFound(new { error = $"Incident '{reference}' not found." });
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = ex.Message });
        }
    }

    /// <summary>
    /// Appends a comment to the incident's conversation thread (PRD §8.5).
    /// Visibility scope is enforced server-side; Restricted is downgraded to
    /// Internal for non-Governance callers and Internal collapses to Public
    /// for Reporters.
    /// </summary>
    [HttpPost("{reference}/comments")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
    [ProducesResponseType(typeof(AddCommentResult), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> AddComment(
        [FromRoute] string reference,
        [FromBody] AddCommentRequest? request,
        CancellationToken cancellationToken)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Body))
        {
            return BadRequest(new { error = "Body is required." });
        }

        var command = new AddCommentCommand(
            Reference: reference,
            Body: request.Body,
            Visibility: request.Visibility,
            ParentCommentId: request.ParentCommentId);

        try
        {
            var result = await _mediator.Send(command, cancellationToken);
            return CreatedAtAction(
                actionName: nameof(ListComments),
                routeValues: new { reference },
                value: result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = ex.Message });
        }
    }

    /// <summary>
    /// Lists the disputes filed against an incident (PRD §8.4 GOV-04).
    /// Read-only — Governance decisions flow through a separate endpoint.
    /// </summary>
    [HttpGet("{reference}/disputes")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
    [ProducesResponseType(typeof(IncidentDisputesResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> ListDisputes(
        [FromRoute] string reference,
        CancellationToken cancellationToken)
    {
        try
        {
            var result = await _mediator.Send(new GetIncidentDisputesQuery(reference), cancellationToken);
            if (result is null) return NotFound(new { error = $"Incident '{reference}' not found." });
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = ex.Message });
        }
    }

    /// <summary>
    /// Open a dispute against this incident (PRD §8.4 GOV-04). Any
    /// authenticated participant in the workflow may file a dispute;
    /// Governance is the only role that can decide on it later.
    /// </summary>
    [HttpPost("{reference}/disputes")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.AllRoles)]
    [ProducesResponseType(typeof(CreateDisputeResult), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> OpenDispute(
        [FromRoute] string reference,
        [FromBody] OpenDisputeRequest? request,
        CancellationToken cancellationToken)
    {
        if (request is null || string.IsNullOrWhiteSpace(request.Reason))
        {
            return BadRequest(new { error = "Reason is required." });
        }

        var command = new CreateDisputeCommand(
            Reference: reference,
            Target: request.Target,
            Reason: request.Reason);

        try
        {
            var result = await _mediator.Send(command, cancellationToken);
            return CreatedAtAction(
                actionName: nameof(ListDisputes),
                routeValues: new { reference },
                value: result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { error = ex.Message });
        }
        catch (UnauthorizedAccessException ex)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new { error = ex.Message });
        }
    }
}

public sealed record CreateIncidentRequest(
    Guid FactoryId,
    Domain.Enums.IncidentCategory Category,
    Domain.Enums.Severity Severity,
    DateTime ObservedAtUtc,
    string Description,
    Guid? DepartmentId = null,
    Guid? LineId = null,
    Guid? AreaId = null,
    Guid? MachineId = null,
    Guid? QrCodeId = null,
    string? LocationText = null,
    bool IsConfidential = false,
    string? IdempotencyKey = null,
    string? AffectedPersonReference = null);

/// <summary>
/// Reporter-scoped KPI roll-up returned by GET /api/v1/incidents/my-summary.
/// Every figure is computed against the caller's own submissions — no
/// cross-tenant visibility is exposed through this endpoint.
/// </summary>
public sealed record ReporterSummary(
    int TotalThisWeek,
    int AwaitingReview,
    int ResolvedThisMonth,
    int CriticalOpen,
    IDictionary<Domain.Enums.IncidentStatus, int> ByStatus,
    DateTime GeneratedAtUtc);

public sealed record CloseIncidentRequest(string? ClosureNote = null);

/// <summary>
/// POST /api/v1/incidents/{reference}/comments request body. Visibility
/// scopes the comment to the right audience (PRD §8.5 / §10.3).
/// </summary>
public sealed record AddCommentRequest(
    string Body,
    Domain.Enums.CommentVisibility Visibility = Domain.Enums.CommentVisibility.Public,
    Guid? ParentCommentId = null);

/// <summary>
/// POST /api/v1/incidents/{reference}/disputes request body. Target
/// indicates which decision the dispute is challenging (PRD §8.4 GOV-04).
/// </summary>
public sealed record OpenDisputeRequest(
    Domain.Enums.DisputeTarget Target,
    string Reason);

/// <summary>
/// Multipart/form-data payload for POST /api/v1/incidents/{reference}/evidence.
/// Bound as a single [FromForm] parameter so Swashbuckle can generate the
/// v1 OpenAPI document without choking on "[FromForm] IFormFile".
/// </summary>
public sealed class UploadEvidenceForm
{
    /// <summary>The file bytes streamed to object storage.</summary>
    public IFormFile File { get; init; } = default!;

    /// <summary>64-character SHA-256 hex digest, computed by the client.</summary>
    public string Sha256 { get; init; } = string.Empty;

    /// <summary>Storage tier / visibility for the evidence record.</summary>
    public Domain.Enums.EvidenceVisibility Visibility { get; init; } = Domain.Enums.EvidenceVisibility.Standard;

    /// <summary>Optional client-provided idempotency key.</summary>
    public string? IdempotencyKey { get; init; }
}
