using FactoryShield.Domain.Entities;

namespace FactoryShield.Application.Abstractions.Reports;

/// <summary>
/// Persistence boundary for the Reports feature — focused on the immutable
/// export audit log. Trend reads live on <see cref="Persistence.IIncidentRepository"/>
/// so the dashboard and reports share the same projection.
/// </summary>
public interface IReportRepository
{
    Task AddExportLogAsync(ReportExportLog entry, CancellationToken cancellationToken = default);
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}