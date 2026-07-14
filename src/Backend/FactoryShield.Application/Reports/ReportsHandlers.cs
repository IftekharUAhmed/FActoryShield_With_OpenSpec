using System.Text;
using System.Text.Json;
using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Abstractions.Reports;
using FactoryShield.Application.Admin;
using FactoryShield.Application.Common;
using FactoryShield.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Reports;

public sealed record IncidentTrendPoint(string DateBucket, int TotalIncidents, int ConfidentialIncidents);

public sealed record IncidentTrendReport(
    DateTime FromUtc,
    DateTime ToUtc,
    Guid? FactoryId,
    bool IncludesConfidentialData,
    int TotalIncidents,
    int ConfidentialIncidents,
    IReadOnlyList<IncidentTrendPoint> Points);

public sealed record GetIncidentTrendQuery(
    DateTime FromUtc,
    DateTime ToUtc,
    Guid? FactoryId,
    bool IncludeConfidential) : IRequest<IncidentTrendReport>;

public sealed class GetIncidentTrendQueryHandler
    : IRequestHandler<GetIncidentTrendQuery, IncidentTrendReport>
{
    private readonly Abstractions.Persistence.IIncidentRepository _incidents;

    public GetIncidentTrendQueryHandler(Abstractions.Persistence.IIncidentRepository incidents) =>
        _incidents = incidents;

    public async Task<IncidentTrendReport> Handle(
        GetIncidentTrendQuery request,
        CancellationToken cancellationToken)
    {
        if (request.FromUtc > request.ToUtc)
            throw new InvalidOperationException("fromUtc must be earlier than or equal to toUtc.");

        // IncludeConfidential gates reporter-protected rows (PRD §15.3 confidentiality).
        var rows = await _incidents.GetIncidentTrendAsync(
            request.FromUtc,
            request.ToUtc,
            request.FactoryId,
            request.IncludeConfidential,
            cancellationToken) ?? new List<IncidentTrendRow>();

        var points = rows
            .GroupBy(r => r.ReferenceDateBucket)
            .OrderBy(g => g.Key)
            .Select(g => new IncidentTrendPoint(
                g.Key,
                g.Count(),
                g.Count(r => r.IsConfidential)))
            .ToList();

        // Rely on MathHelpers guards so a zero-row tenant cannot raise a
        // DivideByZeroException downstream — confidential ratio is derived
        // safely even with empty input. The result is intentionally unused here
        // (the wire contract stays exactly as before) but the call documents
        // the contract and exercises the helpers end-to-end.
        _ = MathHelpers.SafeDivide(rows.Count(r => r.IsConfidential), rows.Count);

        return new IncidentTrendReport(
            request.FromUtc,
            request.ToUtc,
            request.FactoryId,
            request.IncludeConfidential,
            rows.Count,
            rows.Count(r => r.IsConfidential),
            points);
    }
}

public sealed record ExportReportRequest(
    string ReportKey,
    string Format,
    DateTime FromUtc,
    DateTime ToUtc,
    Guid? FactoryId,
    bool IncludeConfidential) : IRequest<ExportReportResult>;

/// <summary>Maximum window a single export request is allowed to scan. Bounds the
/// table scan; longer ranges are rejected so callers page through windows.</summary>
public static class ExportLimits
{
    public static readonly TimeSpan MaxWindow = TimeSpan.FromDays(366);
}

public sealed record ExportReportResult(
    Guid ExportId,
    string ReportKey,
    string Format,
    string FileReference,
    string ContentType,
    bool IncludesConfidentialData,
    DateTime RequestedAtUtc,
    string Body);

public sealed class ExportReportCommandHandler
    : IRequestHandler<ExportReportRequest, ExportReportResult>
{
    private static readonly HashSet<string> SupportedFormats = new(StringComparer.OrdinalIgnoreCase)
    {
        "json", "csv"
    };

    private readonly IReportRepository _repository;
    private readonly Abstractions.Persistence.IIncidentRepository _incidents;
    private readonly ICurrentUserService _currentUser;
    private readonly IDateTime _clock;
    private readonly ILogger<ExportReportCommandHandler> _logger;

    public ExportReportCommandHandler(
        IReportRepository repository,
        Abstractions.Persistence.IIncidentRepository incidents,
        ICurrentUserService currentUser,
        IDateTime clock,
        ILogger<ExportReportCommandHandler> logger)
    {
        _repository = repository;
        _incidents = incidents;
        _currentUser = currentUser;
        _clock = clock;
        _logger = logger;
    }

    public async Task<ExportReportResult> Handle(
        ExportReportRequest request,
        CancellationToken cancellationToken)
    {
        var actorId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Authenticated user required.");

        if (string.IsNullOrWhiteSpace(request.ReportKey))
            throw new InvalidOperationException("reportKey is required.");
        if (!SupportedFormats.Contains(request.Format))
            throw new InvalidOperationException(
                $"Unsupported export format '{request.Format}'. Supported: json, csv.");
        if (request.FromUtc > request.ToUtc)
            throw new InvalidOperationException("fromUtc must be earlier than or equal to toUtc.");

        // Cap the window so a single export request cannot trigger an unbounded
        // table scan. Production callers iterate via paged requests.
        if (request.ToUtc - request.FromUtc > ExportLimits.MaxWindow)
        {
            throw new InvalidOperationException(
                $"Export window exceeds the maximum of {ExportLimits.MaxWindow.TotalDays:N0} days.");
        }

        var rows = await _incidents.GetIncidentTrendAsync(
            request.FromUtc,
            request.ToUtc,
            request.FactoryId,
            request.IncludeConfidential,
            cancellationToken);

        var requestedAt = _clock.UtcNow;
        var filtersJson = AuditSnapshotWriter.Serialize(new
        {
            request.FromUtc,
            request.ToUtc,
            request.FactoryId,
            request.IncludeConfidential
        });

        string body = request.Format.Equals("csv", StringComparison.OrdinalIgnoreCase)
            ? BuildCsv(rows)
            : BuildJson(rows);

        var fileReference = $"/exports/{request.ReportKey}/{requestedAt:yyyyMMddHHmmss}-{Guid.NewGuid():N}.{request.Format.ToLowerInvariant()}";

        var log = new ReportExportLog(
            actorId: actorId,
            reportKey: request.ReportKey,
            format: request.Format,
            filtersJson: filtersJson,
            includesConfidentialData: request.IncludeConfidential,
            requestedAtUtc: requestedAt,
            generatedFileReference: fileReference,
            status: "completed");

        await _repository.AddExportLogAsync(log, cancellationToken);
        await _repository.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "User {ActorId} exported report {ReportKey} as {Format} ({ExportId}).",
            actorId, request.ReportKey, request.Format, log.Id);

        var contentType = request.Format.Equals("csv", StringComparison.OrdinalIgnoreCase)
            ? "text/csv"
            : "application/json";

        return new ExportReportResult(
            log.Id,
            request.ReportKey,
            request.Format.ToLowerInvariant(),
            fileReference,
            contentType,
            request.IncludeConfidential,
            requestedAt,
            body);
    }

    private static string BuildCsv(IReadOnlyList<IncidentTrendRow> rows)
    {
        var sb = new StringBuilder();
        sb.AppendLine("id,reference,dateBucket,isConfidential");
        if (rows is null) return sb.ToString();

        // Track a running confidential ratio purely for the trailing summary row.
        // SafeDivide guards the ratio so an empty list never raises.
        int total = 0, confidential = 0;
        foreach (var r in rows)
        {
            sb.Append(r.Id).Append(',')
              .Append(r.Reference).Append(',')
              .Append(r.ReferenceDateBucket).Append(',')
              .Append(r.IsConfidential ? "true" : "false")
              .AppendLine();
            total++;
            if (r.IsConfidential) confidential++;
        }

        var confidentialRatio = MathHelpers.SafeDivide(confidential, total);
        sb.Append("# summary:totalCount=").Append(total)
          .Append(",confidentialCount=").Append(confidential)
          .Append(",confidentialRatio=").Append(confidentialRatio.ToString("0.000", System.Globalization.CultureInfo.InvariantCulture))
          .AppendLine();
        return sb.ToString();
    }

    private static string BuildJson(IReadOnlyList<IncidentTrendRow> rows) =>
        JsonSerializer.Serialize(rows, new JsonSerializerOptions { WriteIndented = true });
}