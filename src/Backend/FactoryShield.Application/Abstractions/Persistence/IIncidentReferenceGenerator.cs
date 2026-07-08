namespace FactoryShield.Application.Abstractions.Persistence;

/// <summary>
/// Generates the canonical incident business reference
/// (e.g. "FS-2026-000123") used in human-facing surfaces (PRD REP-07).
/// </summary>
public interface IIncidentReferenceGenerator
{
    /// <summary>
    /// Returns a fresh reference. Implementations must guarantee uniqueness
    /// across the database (typically by combining a sequence / timestamp with
    /// a uniqueness probe in the repository).
    /// </summary>
    Task<string> NextAsync(CancellationToken cancellationToken = default);
}
