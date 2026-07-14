using FactoryShield.Domain.Entities;
using FactoryShield.Infrastructure.Persistence;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// Public reference-data lookup endpoints (PRD §10.3 — Reporter wizard
/// pre-fill, QR entry resolution). These endpoints are intentionally
/// unauthenticated so that:
///
///   1. The QR entry flow (/r/:shortCode) can resolve a factory before the
///      worker has logged in.
///   2. The factory picker never throws a 403 at a Reporter — instead the
///      wizard's location step can render a real, FK-safe dropdown.
///
/// The response is intentionally narrow: id, code, name, and active flag
/// only. Anything sensitive (timezone, line roster, etc.) is omitted.
/// </summary>
[ApiController]
[Route("api/v1/lookups")]
public sealed class LookupsController : ControllerBase
{
    private readonly FactoryShieldDbContext _db;

    public LookupsController(FactoryShieldDbContext db) => _db = db;

    /// <summary>
    /// Lists active factories the Reporter wizard can attach a report to.
    /// </summary>
    [HttpGet("factories")]
    [ProducesResponseType(typeof(IReadOnlyList<FactoryLookupDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListFactories(CancellationToken cancellationToken)
    {
        var rows = await _db.Factories
            .AsNoTracking()
            .Where(f => f.IsActive)
            .OrderBy(f => f.Code)
            .Select(f => new FactoryLookupDto(f.Id, f.Code, f.Name, f.IsActive))
            .ToListAsync(cancellationToken);

        return Ok(rows);
    }

    /// <summary>
    /// Cascading child lookup: returns the active production lines belonging
    /// to the supplied <paramref name="factoryId"/>. Used by the Reporter
    /// wizard's Step 4 (Location) "Line / Section" dropdown.
    /// </summary>
    [HttpGet("lines")]
    [ProducesResponseType(typeof(IReadOnlyList<LineLookupDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ListLines(
        [FromQuery] Guid factoryId,
        CancellationToken cancellationToken)
    {
        if (factoryId == Guid.Empty)
            return BadRequest(new { error = "factoryId is required." });

        // Verify the factory exists and is active before returning children —
        // a stale FactoryId would otherwise leak orphan lines.
        var factoryExists = await _db.Factories
            .AsNoTracking()
            .AnyAsync(f => f.Id == factoryId && f.IsActive, cancellationToken);

        if (!factoryExists)
            return Ok(Array.Empty<LineLookupDto>());

        var rows = await _db.Lines
            .AsNoTracking()
            .Where(l => l.FactoryId == factoryId && l.IsActive)
            .OrderBy(l => l.Code)
            .Select(l => new LineLookupDto(l.Id, l.Code, l.Name, l.IsActive))
            .ToListAsync(cancellationToken);

        return Ok(rows);
    }

    /// <summary>
    /// Cascading child lookup: returns the active machine / equipment
    /// assets associated with the supplied <paramref name="lineId"/>. Used
    /// by the Reporter wizard's Step 4 "Machine / Equipment" dropdown.
    /// </summary>
    [HttpGet("assets")]
    [ProducesResponseType(typeof(IReadOnlyList<AssetLookupDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> ListAssets(
        [FromQuery] Guid lineId,
        CancellationToken cancellationToken)
    {
        if (lineId == Guid.Empty)
            return BadRequest(new { error = "lineId is required." });

        var lineExists = await _db.Lines
            .AsNoTracking()
            .AnyAsync(l => l.Id == lineId && l.IsActive, cancellationToken);

        if (!lineExists)
            return Ok(Array.Empty<AssetLookupDto>());

        var rows = await _db.Assets
            .AsNoTracking()
            .Where(a => a.LineId == lineId && a.IsActive)
            .OrderBy(a => a.Code)
            .Select(a => new AssetLookupDto(
                a.Id,
                a.LineId!.Value,
                a.Code,
                a.Name,
                a.LocationText))
            .ToListAsync(cancellationToken);

        return Ok(rows);
    }

    /// <summary>
    /// Lightweight active-user directory used by the Reporter wizard's
    /// "report on behalf of" picker (REP-08). Returns up to 200 active users
    /// with their display name and username so the wizard can render a
    /// real list instead of hardcoded strings.
    /// </summary>
    [HttpGet("users")]
    [ProducesResponseType(typeof(IReadOnlyList<UserLookupDto>), StatusCodes.Status200OK)]
    public async Task<IActionResult> ListUsers(
        [FromQuery] int take = 200,
        CancellationToken cancellationToken = default)
    {
        var clamped = Math.Clamp(take, 1, 200);
        var rows = await _db.Users
            .AsNoTracking()
            .Where(u => u.IsActive)
            .OrderBy(u => u.DisplayName ?? u.Username)
            .Take(clamped)
            .Select(u => new UserLookupDto(
                u.Id,
                u.DisplayName ?? u.Username ?? string.Empty,
                u.Username ?? string.Empty))
            .ToListAsync(cancellationToken);

        return Ok(rows);
    }
}

/// <summary>
/// Trimmed factory projection for unauthenticated lookup consumers.
/// Keeps internal fields (timezone, audit timestamps) off the wire.
/// </summary>
public sealed record FactoryLookupDto(
    Guid Id,
    string Code,
    string Name,
    bool IsActive);

/// <summary>
/// Trimmed production-line projection. Mirrors the factory DTO's narrow
/// shape so the wizard can render <c>(Code · Name)</c> chips without
/// pulling the rest of the aggregate.
/// </summary>
public sealed record LineLookupDto(
    Guid Id,
    string Code,
    string Name,
    bool IsActive);

/// <summary>
/// Trimmed machine asset projection. The <see cref="LineId"/> is echoed
/// back so the client can dedupe cascading refreshes if needed.
/// </summary>
public sealed record AssetLookupDto(
    Guid Id,
    Guid LineId,
    string Code,
    string Name,
    string? LocationText);

/// <summary>
/// Trimmed user projection for the Reporter wizard's on-behalf-of picker.
/// Mirrors the auth-controlled user list but is publicly readable so the
/// wizard never 403s on the read-only lookup call.
/// </summary>
public sealed record UserLookupDto(
    Guid Id,
    string DisplayName,
    string Username);
