using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Resolver.Commands.CreateCorrectiveAction;
using FactoryShield.Application.Resolver.Commands.EscalateAssignment;
using FactoryShield.Application.Resolver.Commands.ResolveIncident;
using FactoryShield.Application.Resolver.Commands.SaveInvestigation;
using FactoryShield.Application.Resolver.Dtos;
using FactoryShield.Application.Resolver.Queries.GetAssignments;
using FactoryShield.Application.Resolver.Queries.ListAssignableUsers;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// Resolver workflow endpoints (PRD §8.3, versioned under /api/v1 per PRD §11).
/// Routes:
///   GET  /api/v1/resolver/assignments                                      — RES-01 queue
///   GET  /api/v1/resolver/assignments/{reference}                          — RES-02 detail
///   PUT  /api/v1/resolver/assignments/{reference}/investigation            — RES-03 investigation save
///   POST /api/v1/resolver/assignments/{reference}/corrective-actions       — RES-05 CAPA creation
///   POST /api/v1/resolver/assignments/{reference}/resolve                  — RES-07 resolve
///   POST /api/v1/resolver/assignments/{reference}/escalate                 — RES-08 escalate
/// All endpoints require authentication. Ownership enforcement lives in the
/// handlers (Resolver must match the incident's ResolverId).
/// </summary>
[ApiController]
[Route("api/v1/resolver")]
[Authorize(Roles = FactoryShield.Application.Admin.RoleNames.ResolverOrAdmin)]
public sealed class ResolverController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly ICurrentUserService _currentUser;

    public ResolverController(IMediator mediator, ICurrentUserService currentUser)
    {
        _mediator = mediator;
        _currentUser = currentUser;
    }

    [HttpGet("assignments")]
    [ProducesResponseType(typeof(IReadOnlyList<AssignmentSummary>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetAssignments(
        [FromQuery] int skip = 0,
        [FromQuery] int take = 50,
        CancellationToken cancellationToken = default)
    {
        if (_currentUser.UserId is null)
            return Unauthorized(new { error = "Authenticated resolver required." });

        var query = new GetAssignmentsQuery(_currentUser.UserId.Value, skip, take);
        var result = await _mediator.Send(query, cancellationToken);
        return Ok(result);
    }

    [HttpGet("assignments/{reference}")]
    [ProducesResponseType(typeof(AssignmentDetail), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetAssignmentByReference(
        [FromRoute] string reference,
        CancellationToken cancellationToken)
    {
        if (_currentUser.UserId is null)
            return Unauthorized(new { error = "Authenticated resolver required." });

        var query = new GetAssignmentByReferenceQuery(_currentUser.UserId.Value, reference);
        var result = await _mediator.Send(query, cancellationToken);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPut("assignments/{reference}/investigation")]
    [ProducesResponseType(typeof(SaveInvestigationResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> SaveInvestigation(
        [FromRoute] string reference,
        [FromBody] SaveInvestigationRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body is required." });

        var command = new SaveInvestigationCommand(
            Reference: reference,
            StartedAtUtc: request.StartedAtUtc,
            TargetCompletionAtUtc: request.TargetCompletionAtUtc,
            Notes: request.Notes,
            Findings: request.Findings,
            ImmediateAction: request.ImmediateAction,
            LessonsLearned: request.LessonsLearned,
            RiskLevel: request.RiskLevel,
            RootCause: request.RootCause,
            ChecklistCompleted: request.ChecklistCompleted);

        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
    }

    [HttpPost("assignments/{reference}/corrective-actions")]
    [ProducesResponseType(typeof(CreateCorrectiveActionResult), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateCorrectiveAction(
        [FromRoute] string reference,
        [FromBody] CreateCorrectiveActionRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body is required." });

        var command = new CreateCorrectiveActionCommand(
            Reference: reference,
            Title: request.Title,
            Description: request.Description,
            OwnerId: request.OwnerId,
            Priority: request.Priority,
            DueAtUtc: request.DueAtUtc,
            VerificationMethod: request.VerificationMethod,
            EstimatedCost: request.EstimatedCost);

        var result = await _mediator.Send(command, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpPost("assignments/{reference}/resolve")]
    [ProducesResponseType(typeof(ResolveIncidentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Resolve(
        [FromRoute] string reference,
        [FromBody] ResolveIncidentRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body is required." });

        var result = await _mediator.Send(
            new ResolveIncidentCommand(reference, request.ResolutionNote),
            cancellationToken);
        return Ok(result);
    }

    [HttpPost("assignments/{reference}/escalate")]
    [ProducesResponseType(typeof(EscalateAssignmentResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Escalate(
        [FromRoute] string reference,
        [FromBody] EscalateAssignmentRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body is required." });

        var result = await _mediator.Send(
            new EscalateAssignmentCommand(reference, request.Reason),
            cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Worker-friendly CAPA owner directory (PRD RES-05).
    ///
    /// Returns the active users a Resolver is permitted to assign as the
    /// owner of a corrective action: other active Resolvers plus active
    /// Administrators. The UI dropdown renders <c>DisplayName</c> as the
    /// human-readable label and submits the underlying <c>Guid</c> via
    /// <c>CreateCorrectiveActionRequest.OwnerId</c>. Mirrors the structure
    /// of <c>ResolverSummaryDto</c> on the Approver side so the frontend
    /// can reuse the same picker UX.
    /// </summary>
    [HttpGet("assignable-users")]
    [ProducesResponseType(typeof(IReadOnlyList<AssignableUserSummaryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> ListAssignableUsers(
        [FromQuery] int skip = 0,
        [FromQuery] int take = 200,
        CancellationToken cancellationToken = default)
    {
        if (_currentUser.UserId is null)
            return Unauthorized(new { error = "Authenticated resolver required." });

        var result = await _mediator.Send(
            new ListAssignableUsersQuery(skip, take),
            cancellationToken);
        return Ok(result);
    }
}

public sealed record SaveInvestigationRequest(
    DateTime? StartedAtUtc,
    DateTime? TargetCompletionAtUtc,
    string? Notes,
    string? Findings,
    string? ImmediateAction,
    string? LessonsLearned,
    Domain.Enums.Severity? RiskLevel,
    string? RootCause,
    bool ChecklistCompleted);

public sealed record CreateCorrectiveActionRequest(
    string Title,
    string? Description,
    Guid OwnerId,
    Domain.Enums.Severity Priority,
    DateTime? DueAtUtc,
    string? VerificationMethod,
    decimal? EstimatedCost);

public sealed record ResolveIncidentRequest(string? ResolutionNote);

public sealed record EscalateAssignmentRequest(string Reason);

/// <summary>
/// Lightweight projection returned by <c>GET /api/v1/resolver/assignable-users</c>.
/// Same shape as <c>ResolverSummaryDto</c> on the Approver side so the
/// frontend can reuse a single picker component for both Approver-assign-
/// Resolver and Resolver-assign-CAPA-owner flows. No flags, no email
/// leakage — just what the picker needs to render a worker-friendly label.
/// </summary>
public sealed record AssignableUserSummaryDto(
    Guid Id,
    string DisplayName,
    string Username);