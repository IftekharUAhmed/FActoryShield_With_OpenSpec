using FactoryShield.Domain.Entities;

namespace FactoryShield.Application.Abstractions.Qr;

/// <summary>
/// Persistence boundary for the QR feature. Short codes are globally unique.
/// </summary>
public interface IQrRepository
{
    Task<Asset?> GetAssetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<QrCode?> GetByShortCodeAsync(string shortCode, CancellationToken cancellationToken = default);

    /// <summary>
    /// Adds the QR code and commits. Returns false on a unique-constraint
    /// collision so the caller can retry with a fresh short code without
    /// observing EF Core details (PRD §10.4 atomic write boundary).
    /// </summary>
    Task<bool> TryAddQrCodeAsync(QrCode qrCode, CancellationToken cancellationToken = default);
}