namespace FactoryShield.Domain.Entities;

/// <summary>
/// Asset / machine that can carry a QR code (PRD §10.3 — machines, qr_codes).
/// Assets participate in routing and QR prefill.
/// </summary>
public sealed class Asset
{
    public Guid Id { get; private init; }
    public Guid? FactoryId { get; private set; }
    public Guid? LineId { get; private set; }

    public string Code { get; private set; } = default!;
    public string Name { get; private set; } = default!;
    public string? LocationText { get; private set; }
    public bool IsActive { get; private set; } = true;
    public DateTime CreatedAtUtc { get; private init; }
    public DateTime UpdatedAtUtc { get; private set; }

    private Asset() { }

    public Asset(string code, string name, Guid? factoryId = null, Guid? lineId = null, string? locationText = null)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new ArgumentException("Code is required.", nameof(code));
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required.", nameof(name));

        Id = Guid.NewGuid();
        Code = code.Trim().ToUpperInvariant();
        Name = name.Trim();
        FactoryId = factoryId;
        LineId = lineId;
        LocationText = string.IsNullOrWhiteSpace(locationText) ? null : locationText.Trim();
        CreatedAtUtc = DateTime.UtcNow;
        UpdatedAtUtc = CreatedAtUtc;
    }
}