using FactoryShield.Application.Abstractions.Qr;
using FactoryShield.Domain.Entities;
using FactoryShield.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace FactoryShield.Infrastructure.Repositories;

public sealed class QrRepository : IQrRepository
{
    private readonly FactoryShieldDbContext _db;

    public QrRepository(FactoryShieldDbContext db) => _db = db;

    public Task<Asset?> GetAssetByIdAsync(Guid id, CancellationToken ct = default) =>
        _db.Assets.FirstOrDefaultAsync(a => a.Id == id, ct);

    public Task<QrCode?> GetByShortCodeAsync(string shortCode, CancellationToken ct = default) =>
        _db.QrCodes
            .AsNoTracking()
            .Include(q => q.Asset)
            .FirstOrDefaultAsync(q => q.ShortCode == shortCode, ct);

    public async Task<bool> TryAddQrCodeAsync(QrCode qrCode, CancellationToken ct = default)
    {
        try
        {
            await _db.QrCodes.AddAsync(qrCode, ct);
            await _db.SaveChangesAsync(ct);
            return true;
        }
        catch (DbUpdateException)
        {
            _db.ChangeTracker.Clear();
            return false;
        }
    }
}