using FactoryShield.Application.Admin;
using FactoryShield.Application.Admin.Dtos;
using FactoryShield.Application.Admin.Factories;
using FactoryShield.Application.Admin.Lines;
using FactoryShield.Application.Admin.Roles;
using FactoryShield.Application.Admin.Users;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// Admin configuration endpoints (PRD §11 — /api/v1/admin/config,
/// §10.3 / GOV-09 — every write is recorded in ConfigAuditLog).
/// All endpoints are restricted to the Administrator role.
/// Every write requires a co-signer (dual-control); actor != co-signer
/// is enforced inside the handlers.
/// </summary>
[ApiController]
[Route("api/v1/admin")]
[Authorize(Roles = FactoryShield.Application.Admin.RoleNames.Administrator)]
public sealed class AdminController : ControllerBase
{
    private readonly IMediator _mediator;

    public AdminController(IMediator mediator) => _mediator = mediator;

    // --- Users ---

    [HttpGet("users")]
    [ProducesResponseType(typeof(IReadOnlyList<UserSummaryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListUsers(
        [FromQuery] int skip = 0,
        [FromQuery] int take = 50,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new ListUsersQuery(skip, take), cancellationToken);
        return Ok(result);
    }

    [HttpPost("users/{userId:guid}/deactivate")]
    [ProducesResponseType(typeof(UserSummaryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeactivateUser(
        [FromRoute] Guid userId,
        [FromBody] CoSignRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body required." });

        // Dual-control (coSignerId != actor) is enforced inside the handler.
        var result = await _mediator.Send(
            new DeactivateUserCommand(userId, request.CoSignerId),
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("roles")]
    [ProducesResponseType(typeof(IReadOnlyList<RoleDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListRoles(CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new ListRolesQuery(), cancellationToken);
        return Ok(result);
    }

    // --- Factories ---

    [HttpGet("factories")]
    [ProducesResponseType(typeof(IReadOnlyList<FactoryDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListFactories(
        [FromQuery] bool includeInactive = false,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new ListFactoriesQuery(includeInactive), cancellationToken);
        return Ok(result);
    }

    [HttpPost("factories")]
    [ProducesResponseType(typeof(FactoryDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateFactory(
        [FromBody] CreateFactoryRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body required." });

        var result = await _mediator.Send(
            new CreateFactoryCommand(request.Code, request.Name, request.Timezone, request.CoSignerId),
            cancellationToken);
        return CreatedAtAction(nameof(ListFactories), new { includeInactive = true }, result);
    }

    [HttpPut("factories/{factoryId:guid}")]
    [ProducesResponseType(typeof(FactoryDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateFactory(
        [FromRoute] Guid factoryId,
        [FromBody] UpdateFactoryRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body required." });

        var result = await _mediator.Send(
            new UpdateFactoryCommand(factoryId, request.Name, request.Timezone, request.IsActive, request.CoSignerId),
            cancellationToken);
        return Ok(result);
    }

    // --- Lines ---

    [HttpGet("lines")]
    [ProducesResponseType(typeof(IReadOnlyList<LineDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListLines(
        [FromQuery] Guid? factoryId = null,
        [FromQuery] bool includeInactive = false,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(new ListLinesQuery(factoryId, includeInactive), cancellationToken);
        return Ok(result);
    }

    [HttpPost("lines")]
    [ProducesResponseType(typeof(LineDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> CreateLine(
        [FromBody] CreateLineRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body required." });

        var result = await _mediator.Send(
            new CreateLineCommand(request.FactoryId, request.Code, request.Name, request.CoSignerId),
            cancellationToken);
        return CreatedAtAction(nameof(ListLines), new { factoryId = request.FactoryId }, result);
    }

    [HttpPut("lines/{lineId:guid}")]
    [ProducesResponseType(typeof(LineDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateLine(
        [FromRoute] Guid lineId,
        [FromBody] UpdateLineRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body required." });

        var result = await _mediator.Send(
            new UpdateLineCommand(lineId, request.Name, request.IsActive, request.CoSignerId),
            cancellationToken);
        return Ok(result);
    }
}

public sealed record CoSignRequest(Guid CoSignerId);

public sealed record CreateFactoryRequest(string Code, string Name, string? Timezone, Guid CoSignerId);
public sealed record UpdateFactoryRequest(string Name, string? Timezone, bool IsActive, Guid CoSignerId);

public sealed record CreateLineRequest(Guid FactoryId, string Code, string Name, Guid CoSignerId);
public sealed record UpdateLineRequest(string Name, bool IsActive, Guid CoSignerId);