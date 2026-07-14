using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Approvals.Commands.ApproveApproval;
using FactoryShield.Application.Approvals.Commands.ClaimApproval;
using FactoryShield.Application.Approvals.Commands.RejectApproval;
using FactoryShield.Application.Approvals.Commands.ReleaseApproval;
using FactoryShield.Application.Approvals.Dtos;
using FactoryShield.Application.Approvals.Queries.GetApproverSummary;
using FactoryShield.Application.Approvals.Queries.GetDecisionHistory;
using FactoryShield.Application.Approvals.Queries.GetPendingApprovals;
using FactoryShield.Application.Approvals.Queries.ListResolvers;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// Approver workflow endpoints (PRD §8.2, versioned under /api/v1 per PRD §11).
/// Routes:
///   GET  /api/v1/approvals/pending                           — APR-01 routed queue
///   GET  /api/v1/approvals/decisions                         — APR-HOME "My Decisions" projection
///   GET  /api/v1/approvals/summary                           — APR-HOME KPI / sidebar aggregations
///   GET  /api/v1/approvals/resolvers                         — APR-05 Resolver picker directory
///   POST /api/v1/approvals/{reference}/claim                 — APR-03 claim lock
///   POST /api/v1/approvals/{reference}/release               — APR-03 release claim back to queue
///   POST /api/v1/approvals/{reference}/approve               — APR-05 approve + assign Resolver
///   POST /api/v1/approvals/{reference}/reject                — APR-06 reject with reason
/// All endpoints require authentication. Maker-checker enforcement lives in the
/// handlers (Approver != Submitter).
/// </summary>
[ApiController]
[Route("api/v1/approvals")]
[Authorize(Roles = FactoryShield.Application.Admin.RoleNames.ApproverOrAdmin)]
public sealed class ApproverController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly ICurrentUserService _currentUser;

    public ApproverController(IMediator mediator, ICurrentUserService currentUser)
    {
        _mediator = mediator;
        _currentUser = currentUser;
    }

    [HttpGet("pending")]
    [ProducesResponseType(typeof(IReadOnlyList<ApprovalQueueItem>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetPending(
        [FromQuery] int skip = 0,
        [FromQuery] int take = 50,
        CancellationToken cancellationToken = default)
    {
        var approverId = _currentUser.IsAuthenticated ? _currentUser.UserId : null;
        var query = new GetPendingApprovalsQuery(approverId, skip, take);
        var items = await _mediator.Send(query, cancellationToken);
        return Ok(items);
    }

    /// <summary>
    /// Approver "My Decisions" tab payload (APPROVER.md §7). Server-side
    /// paginated over timeline events authored by the authenticated
    /// approver; returns projections translated to the Figma display
    /// strings (Approve / Reject / Requested Info / Escalate).
    /// </summary>
    [HttpGet("decisions")]
    [ProducesResponseType(typeof(IReadOnlyList<DecisionHistoryRow>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetDecisions(
        [FromQuery] int skip = 0,
        [FromQuery] int take = 50,
        CancellationToken cancellationToken = default)
    {
        var approverId = _currentUser.UserId;
        if (approverId is null)
        {
            return Unauthorized(new { error = "Authenticated approver context is required." });
        }

        var rows = await _mediator.Send(
            new GetDecisionHistoryQuery(approverId.Value, skip, take), cancellationToken);
        return Ok(rows);
    }

    /// <summary>
    /// Aggregated Approver counters used by the Figma Home KPI strip,
    /// sidebar tiles, and "My Performance" widget. Returns zeros (never
    /// null) for a fresh install.
    /// </summary>
    [HttpGet("summary")]
    [ProducesResponseType(typeof(ApproverSummaryProjection), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetSummary(CancellationToken cancellationToken)
    {
        var approverId = _currentUser.UserId;
        if (approverId is null)
        {
            return Unauthorized(new { error = "Authenticated approver context is required." });
        }

        var summary = await _mediator.Send(
            new GetApproverSummaryQuery(approverId.Value), cancellationToken);
        return Ok(summary);
    }

    /// <summary>
    /// Active Resolver directory used by the Approver "Approve &amp; assign"
    /// modal (PRD APR-05). Returns the small projection the picker needs
    /// (id, display name, username, email); the backend still enforces that
    /// <c>ApproveApprovalRequest.ResolverId</c> resolves to an active
    /// Resolver-role user inside <c>ApproveApprovalCommandHandler</c>.
    /// </summary>
    [HttpGet("resolvers")]
    [ProducesResponseType(typeof(IReadOnlyList<ResolverSummaryDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> ListResolvers(
        [FromQuery] int skip = 0,
        [FromQuery] int take = 200,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new ListResolversQuery(skip, take), cancellationToken);
        return Ok(result);
    }

    [HttpPost("{reference}/claim")]
    [ProducesResponseType(typeof(ClaimApprovalResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Claim(
        [FromRoute] string reference,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new ClaimApprovalCommand(reference), cancellationToken);
        return Ok(result);
    }

    /// <summary>
    /// Releases a Claimed incident back to the queue (PRD APR-03 release
    /// path). Only the claiming approver can release; attempts from other
    /// approvers return 409 Conflict.
    /// </summary>
    [HttpPost("{reference}/release")]
    [ProducesResponseType(typeof(ReleaseApprovalResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Release(
        [FromRoute] string reference,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new ReleaseApprovalCommand(reference), cancellationToken);
        return Ok(result);
    }

    [HttpPost("{reference}/approve")]
    [ProducesResponseType(typeof(ApproveApprovalResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Approve(
        [FromRoute] string reference,
        [FromBody] ApproveApprovalRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body is required." });

        var result = await _mediator.Send(
            new ApproveApprovalCommand(reference, request.ResolverId, request.HandoffNote),
            cancellationToken);
        return Ok(result);
    }

    [HttpPost("{reference}/reject")]
    [ProducesResponseType(typeof(RejectApprovalResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Reject(
        [FromRoute] string reference,
        [FromBody] RejectApprovalRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body is required." });

        var result = await _mediator.Send(
            new RejectApprovalCommand(reference, request.Reason),
            cancellationToken);
        return Ok(result);
    }
}

public sealed record ApproveApprovalRequest(Guid ResolverId, string? HandoffNote);
public sealed record RejectApprovalRequest(string Reason);