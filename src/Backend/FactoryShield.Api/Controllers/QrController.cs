using FactoryShield.Application.Qr;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// QR endpoints (PRD §8.1 REP-06, §10.3 qr_codes, §11 /api/v1/qr).
/// Routes:
///   GET  /r/{shortCode}                            — public asset resolve
///   POST /api/v1/admin/assets/{id}/qr              — Administrator generates QR label
/// The resolve endpoint is anonymous so a phone camera can scan without
/// first authenticating; gating happens at the asset policy layer.
/// </summary>
[ApiController]
public sealed class QrController : ControllerBase
{
    private readonly IMediator _mediator;

    public QrController(IMediator mediator) => _mediator = mediator;

    [HttpGet("r/{shortCode}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(Application.Qr.ResolvedAssetDto), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> Resolve(
        [FromRoute] string shortCode,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new ResolveQrQuery(shortCode), cancellationToken);
        return result is null ? NotFound() : Ok(result);
    }

    [HttpPost("api/v1/admin/assets/{assetId:guid}/qr")]
    [Authorize(Roles = FactoryShield.Application.Admin.RoleNames.Administrator)]
    [ProducesResponseType(typeof(Application.Qr.GeneratedQrLabelDto), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GenerateLabel(
        [FromRoute] Guid assetId,
        CancellationToken cancellationToken)
    {
        var result = await _mediator.Send(new GenerateQrLabelCommand(assetId), cancellationToken);
        return StatusCode(StatusCodes.Status201Created, result);
    }
}