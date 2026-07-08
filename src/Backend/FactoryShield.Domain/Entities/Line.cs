namespace FactoryShield.Domain.Entities;

/// <summary>
/// Production line within a factory (PRD §10.3 — lines). Lines host machines
/// and QR codes for prefill.
/// </summary>
public sealed class Line
{
    public Guid Id { get; private init; }
    public Guid FactoryId { get; private init; }
    public Factory Factory { get; private set; } = default!;

    public string Code { get; private set; } = default!;
    public string Name { get; private set; } = default!;
    public bool IsActive { get; private set; } = true;
    public DateTime CreatedAtUtc { get; private init; }
    public DateTime UpdatedAtUtc { get; private set; }

    private Line() { }

    public Line(Guid factoryId, string code, string name)
    {
        if (factoryId == Guid.Empty)
            throw new ArgumentException("FactoryId is required.", nameof(factoryId));
        if (string.IsNullOrWhiteSpace(code))
            throw new ArgumentException("Code is required.", nameof(code));
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required.", nameof(name));

        Id = Guid.NewGuid();
        FactoryId = factoryId;
        Code = code.Trim().ToUpperInvariant();
        Name = name.Trim();
        CreatedAtUtc = DateTime.UtcNow;
        UpdatedAtUtc = CreatedAtUtc;
    }

    public void Update(string name, bool isActive)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required.", nameof(name));
        Name = name.Trim();
        IsActive = isActive;
        UpdatedAtUtc = DateTime.UtcNow;
    }
}