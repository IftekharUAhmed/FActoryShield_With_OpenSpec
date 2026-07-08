using FactoryShield.Application.Reports;
using MediatR;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// Reporting endpoints (PRD §13, §11 /api/v1/reports).
/// Routes:
///   GET /api/v1/reports/incident-trend — trend vs closures dataset
///   GET /api/v1/reports/export         — generate a JSON/CSV export
/// Every export writes a row to report_exports (PRD §13 audit requirement).
/// Confidentiality is honored via the IncludeConfidential flag — non-authorized
/// callers cannot request confidential data.
/// </summary>
[ApiController]
[Route("api/v1/reports")]
[Authorize(Roles = FactoryShield.Application.Admin.RoleNames.GovernanceOrAdmin)]
public sealed class ReportsController : ControllerBase
{
    private readonly IMediator _mediator;

    public ReportsController(IMediator mediator) => _mediator = mediator;

    [HttpGet("incident-trend")]
    [ProducesResponseType(typeof(IncidentTrendReport), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> IncidentTrend(
        [FromQuery] DateTime fromUtc,
        [FromQuery] DateTime toUtc,
        [FromQuery] Guid? factoryId,
        [FromQuery] bool includeConfidential = false,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(
            new GetIncidentTrendQuery(fromUtc, toUtc, factoryId, includeConfidential),
            cancellationToken);
        return Ok(result);
    }

    [HttpGet("export")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> Export(
        [FromQuery] string reportKey,
        [FromQuery] string format,
        [FromQuery] DateTime fromUtc,
        [FromQuery] DateTime toUtc,
        [FromQuery] Guid? factoryId,
        [FromQuery] bool includeConfidential = false,
        CancellationToken cancellationToken = default)
    {
        var result = await _mediator.Send(
            new ExportReportRequest(reportKey, format, fromUtc, toUtc, factoryId, includeConfidential),
            cancellationToken);

        var fileName = $"{result.ReportKey}-{result.RequestedAtUtc:yyyyMMddHHmmss}.{result.Format}";
        Response.Headers.Append("X-Report-Export-Id", result.ExportId.ToString());

        return File(
            System.Text.Encoding.UTF8.GetBytes(result.Body),
            result.ContentType,
            fileName);
    }
}