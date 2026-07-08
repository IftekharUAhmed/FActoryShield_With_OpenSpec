namespace FactoryShield.Domain.Entities;

/// <summary>
/// Audit row written for every report export request (PRD §10.3 report_exports,
/// §13 export requirements). Captures actor, report key, filters, format,
/// generated file reference, and confidentiality handling.
/// </summary>
public sealed class ReportExportLog
{
    public Guid Id { get; private init; }

    public Guid ActorId { get; private init; }
    public AppUser? Actor { get; private set; }

    public string ReportKey { get; private init; } = default!;
    public string Format { get; private init; } = default!;

    /// <summary>Raw filter JSON captured for audit replay.</summary>
    public string? FiltersJson { get; private init; }

    /// <summary>Reference to the generated file (path or external storage key).</summary>
    public string? GeneratedFileReference { get; private init; }

    /// <summary>Whether confidential data was included (PRD §15.3).</summary>
    public bool IncludesConfidentialData { get; private init; }

    public DateTime RequestedAtUtc { get; private init; }
    public DateTime? CompletedAtUtc { get; private set; }
    public string? Status { get; private init; }

    private ReportExportLog() { }

    public ReportExportLog(
        Guid actorId,
        string reportKey,
        string format,
        string? filtersJson,
        bool includesConfidentialData,
        DateTime requestedAtUtc,
        string? generatedFileReference = null,
        DateTime? completedAtUtc = null,
        string? status = null)
    {
        if (actorId == Guid.Empty)
            throw new ArgumentException("ActorId is required.", nameof(actorId));
        if (string.IsNullOrWhiteSpace(reportKey))
            throw new ArgumentException("ReportKey is required.", nameof(reportKey));
        if (string.IsNullOrWhiteSpace(format))
            throw new ArgumentException("Format is required.", nameof(format));

        Id = Guid.NewGuid();
        ActorId = actorId;
        ReportKey = reportKey.Trim().ToLowerInvariant();
        Format = format.Trim().ToLowerInvariant();
        FiltersJson = filtersJson;
        IncludesConfidentialData = includesConfidentialData;
        RequestedAtUtc = requestedAtUtc;
        GeneratedFileReference = generatedFileReference;
        CompletedAtUtc = completedAtUtc;
        Status = status;
    }
}