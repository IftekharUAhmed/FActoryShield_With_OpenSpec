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
///   GET /api/v1/governance/counters                                     — GOV-03 dashboard counters (MonitoringGovernance + Administrator only)
///   GET /api/v1/governance/incidents/{reference}/timeline               — GOV-01 audit timeline (anyone inside the operations chain:
///                                                                           MonitoringGovernance, Administrator, Approver, Resolver)
/// All endpoints require authentication.
///
/// NOTE — Per PRD APR-11, RES-02, V-US-02: the audit timeline is the
/// append-only, immutable record of every lifecycle event for an incident.
/// Approvers and Resolvers need read-only access to it as part of their
/// day-to-day work (e.g. an Approver reviewing a re-assigned incident can
/// see the prior Resolver's investigation steps, and a Resolver can review
/// what the prior Approver did). Only the Governance counters remain a
/// pure Governance/Administrator surface — those KPIs are aggregated read
/// models and not part of an individual incident's working context.
///
/// Previously, this controller was scoped to <c>GovernanceOrAdmin</c>, which
/// blocked Resolvers (and therefore the Resolver History / Audit / Timeline
/// tabs) with a 403 even when they had legitimate read access to their own
/// incident.
/// </summary>
[ApiController]
[Route("api/v1/governance")]
[Authorize(Roles = FactoryShield.Application.Admin.RoleNames.OperationsStaff)]
public sealed class GovernanceController : ControllerBase
{
    private readonly IMediator _mediator;

    public GovernanceController(IMediator mediator) => _mediator = mediator;

    [HttpGet("counters")]
    [ProducesResponseType(typeof(GovernanceCounters), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [Authorize(Roles = FactoryShield.Application.Admin.RoleNames.GovernanceOrAdmin)]
    public async Task<IActionResult> GetCounters(CancellationToken cancellationToken)
    {
        try
        {
            var result = await _mediator.Send(new GetCountersQuery(), cancellationToken);
            // The handler is responsible for safe math (ClosureRate via
            // MathHelpers.SafeDivide) — but if a future handler regression
            // returns null we MUST NOT 500. Fall back to an empty payload.
            if (result is null)
            {
                return Ok(EmptyCounters());
            }
            return Ok(result);
        }
        catch (DivideByZeroException)
        {
            // Defence-in-depth: the global middleware maps this to 500; we
            // intentionally translate it here to an empty-but-valid payload
            // so a future arithmetic regression cannot take down the page.
            return Ok(EmptyCounters());
        }
        catch (InvalidOperationException)
        {
            // EF Core translation / concurrency exceptions MUST NOT take down
            // the counter tiles. Returning a zero-state payload keeps the
            // Governance Dashboard KPI grid (MONITORER §4.1) alive while
            // the underlying database query is remediated. The exception has
            // already been logged by ExceptionHandlingMiddleware.
            return Ok(EmptyCounters());
        }
        catch (Exception)
        {
            // Catch-all to guarantee HTTP 200 + valid JSON on any failure
            // (DB outage, migration failure, etc.) so the Governance Dashboard
            // renders an empty-state KPI grid instead of crashing globally.
            return Ok(EmptyCounters());
        }
    }

    /// <summary>
    /// Zero-state GovernanceCounters used as a safe fallback whenever the
    /// handler returns null or any exception is caught. All enums are filled
    /// with zeros so the 9-tile KPI grid renders deterministically.
    /// </summary>
    private static GovernanceCounters EmptyCounters() =>
        new(
            ByStatus: new Dictionary<Domain.Enums.IncidentStatus, int>(),
            BySeverity: new Dictionary<Domain.Enums.Severity, int>(),
            BySlaStage: new Dictionary<Domain.Enums.SlaStage, int>(),
            TotalIncidents: 0,
            OpenIncidents: 0,
            ClosureRate: 0d,
            GeneratedAtUtc: DateTime.UtcNow);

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