using FactoryShield.Application.Abstractions.Reports;
using FactoryShield.Domain.Entities;
using FactoryShield.Infrastructure.Persistence;

namespace FactoryShield.Infrastructure.Repositories;

public sealed class ReportRepository : IReportRepository
{
    private readonly FactoryShieldDbContext _db;

    public ReportRepository(FactoryShieldDbContext db) => _db = db;

    public async Task AddExportLogAsync(ReportExportLog entry, CancellationToken ct = default) =>
        await _db.ReportExportLogs.AddAsync(entry, ct);

    public Task<int> SaveChangesAsync(CancellationToken ct = default) => _db.SaveChangesAsync(ct);
}