using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Approvals.Commands.ApproveApproval;
using FactoryShield.Application.Approvals.Commands.ClaimApproval;
using FactoryShield.Application.Approvals.Commands.RejectApproval;
using FactoryShield.Application.Approvals.Dtos;
using FactoryShield.Application.Approvals.Queries.GetPendingApprovals;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// Approver workflow endpoints (PRD §8.2, versioned under /api/v1 per PRD §11).
/// Routes:
///   GET  /api/v1/approvals/pending                           — APR-01 routed queue
///   POST /api/v1/approvals/{reference}/claim                 — APR-03 claim lock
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