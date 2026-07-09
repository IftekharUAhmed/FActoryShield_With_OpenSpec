using FactoryShield.Application.Incidents.Commands.CloseIncident;
using FactoryShield.Application.Incidents.Commands.CreateIncident;
using FactoryShield.Application.Incidents.Dtos;
using FactoryShield.Application.Incidents.Queries;
using FactoryShield.Application.Incidents.Queries.GetDashboardSummary;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// Incident lifecycle endpoints (PRD §7, §11 — versioned under /api/v1).
/// Routes:
///   POST /api/v1/incidents                            — REP-02 create
///   GET  /api/v1/incidents                            — list (filterable)
///   GET  /api/v1/incidents/{reference}                — detail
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

    public IncidentsController(IMediator mediator) => _mediator = mediator;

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
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.OperationsStaff)]
    [ProducesResponseType(typeof(IReadOnlyList<IncidentSummary>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> List(
        [FromQuery] Guid? factoryId,
        [FromQuery] Domain.Enums.IncidentStatus? status,
        [FromQuery] int skip = 0,
        [FromQuery] int take = 50,
        CancellationToken cancellationToken = default)
    {
        var query = new ListIncidentsQuery(factoryId, status, skip, take);
        var result = await _mediator.Send(query, cancellationToken);
        return Ok(result);
    }

    [HttpGet("{reference}", Name = nameof(GetByReference))]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.OperationsStaff)]
    [ProducesResponseType(typeof(IncidentSummary), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetByReference(
        [FromRoute] string reference,
        CancellationToken cancellationToken)
    {
        var query = new GetIncidentByReferenceQuery(reference);
        var result = await _mediator.Send(query, cancellationToken);
        return result is null ? NotFound() : Ok(result);
    }

    // ATDD RED-PHASE STUB (REP-05) — route + RBAC are wired for real (trivial,
    // framework-level config), but the handler behind this action is not
    // implemented (throws NotImplementedException -> 500 via ExceptionHandlingMiddleware).
    // See atdd-checklist-rep-05-authorized-identity-reveal.md for full acceptance criteria.
    [HttpPost("{reference}/identity-reveal")]
    [Microsoft.AspNetCore.Authorization.Authorize(Roles = FactoryShield.Application.Admin.RoleNames.GovernanceOrAdmin)]
    [ProducesResponseType(typeof(FactoryShield.Application.Incidents.Commands.RevealIdentity.RevealIdentityResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> RevealIdentity(
        [FromRoute] string reference,
        [FromBody] RevealIdentityRequest? request,
        CancellationToken cancellationToken)
    {
        var command = new FactoryShield.Application.Incidents.Commands.RevealIdentity.RevealIdentityCommand(
            reference, request?.Reason ?? string.Empty);
        var result = await _mediator.Send(command, cancellationToken);
        return Ok(result);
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
        var query = new GetDashboardSummaryQuery(factoryId, trendDays);
        var result = await _mediator.Send(query, cancellationToken);
        return Ok(result);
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

public sealed record CloseIncidentRequest(string? ClosureNote = null);

// ATDD RED-PHASE STUB (REP-05) — see atdd-checklist-rep-05-authorized-identity-reveal.md.
public sealed record RevealIdentityRequest(string Reason);
