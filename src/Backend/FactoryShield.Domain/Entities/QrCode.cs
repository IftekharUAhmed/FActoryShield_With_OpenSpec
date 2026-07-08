namespace FactoryShield.Domain.Entities;

/// <summary>
/// QR label that resolves a short code to an asset for prefill (PRD §8.1 REP-06,
/// PRD §10.3 — qr_codes). Short codes are unique across the platform.
/// </summary>
public sealed class QrCode
{
    public Guid Id { get; private init; }
    public Guid AssetId { get; private init; }
    public Asset Asset { get; private set; } = default!;

    /// <summary>Short URL-safe code used by /r/{shortCode}.</summary>
    public string ShortCode { get; private init; } = default!;

    public DateTime CreatedAtUtc { get; private init; }
    public DateTime? ExpiresAtUtc { get; private set; }
    public bool IsActive { get; private set; } = true;

    private QrCode() { }

    public QrCode(Guid assetId, string shortCode, DateTime? expiresAtUtc = null)
    {
        if (assetId == Guid.Empty)
            throw new ArgumentException("AssetId is required.", nameof(assetId));
        if (string.IsNullOrWhiteSpace(shortCode))
            throw new ArgumentException("ShortCode is required.", nameof(shortCode));

        Id = Guid.NewGuid();
        AssetId = assetId;
        ShortCode = shortCode.Trim().ToUpperInvariant();
        ExpiresAtUtc = expiresAtUtc;
        CreatedAtUtc = DateTime.UtcNow;
    }

    public void Disable() => IsActive = false;
}