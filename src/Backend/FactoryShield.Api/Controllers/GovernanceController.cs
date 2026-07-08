using FactoryShield.Application.Governance.Dtos;
using FactoryShield.Application.Governance.Queries.GetCounters;
using FactoryShield.Application.Governance.Queries.GetIncidentTimeline;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// Monitoring Governance endpoints (PRD §8.4, versioned under /api/v1 per PRD §11).
/// Routes:
///   GET /api/v1/governance/counters                                     — GOV-03 dashboard counters
///   GET /api/v1/governance/incidents/{reference}/timeline               — GOV-01 audit timeline
/// All endpoints require authentication.
/// </summary>
[ApiController]
[Route("api/v1/governance")]
[Authorize(Roles = FactoryShield.Application.Admin.RoleNames.GovernanceOrAdmin)]
public sealed class GovernanceController : ControllerBase
{
    private readonly IMediator _mediator;

    public GovernanceController(IMediator mediator) => _mediator = mediator;

    [HttpGet("counters")]
    [ProducesResponseType(typeof(GovernanceCounters), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> GetCounters(CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetCountersQuery(), cancellationToken);
        return Ok(result);
    }

    [HttpGet("incidents/{reference}/timeline")]
    [ProducesResponseType(typeof(IReadOnlyList<TimelineEntry>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetIncidentTimeline(
        [FromRoute] string reference,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GetIncidentTimelineQuery(reference), cancellationToken);
        return result is null ? NotFound() : Ok(result);
    }
}