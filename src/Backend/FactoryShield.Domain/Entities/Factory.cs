namespace FactoryShield.Domain.Entities;

/// <summary>
/// Top of the factory hierarchy (PRD §10.3 — factories). Holds factory-level
/// configuration such as display name, code, timezone, and active state.
/// </summary>
public sealed class Factory
{
    public Guid Id { get; private init; }
    public string Code { get; private set; } = default!;
    public string Name { get; private set; } = default!;
    public string? Timezone { get; private set; }
    public bool IsActive { get; private set; } = true;
    public DateTime CreatedAtUtc { get; private init; }
    public DateTime UpdatedAtUtc { get; private set; }

    private readonly List<Line> _lines = new();
    public IReadOnlyCollection<Line> Lines => _lines.AsReadOnly();

    private Factory() { }

    public Factory(string code, string name, string? timezone = null)
    {
        if (string.IsNullOrWhiteSpace(code))
            throw new ArgumentException("Code is required.", nameof(code));
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required.", nameof(name));

        Id = Guid.NewGuid();
        Code = code.Trim().ToUpperInvariant();
        Name = name.Trim();
        Timezone = string.IsNullOrWhiteSpace(timezone) ? null : timezone.Trim();
        CreatedAtUtc = DateTime.UtcNow;
        UpdatedAtUtc = CreatedAtUtc;
    }

    public void Update(string name, string? timezone, bool isActive)
    {
        if (string.IsNullOrWhiteSpace(name))
            throw new ArgumentException("Name is required.", nameof(name));
        Name = name.Trim();
        Timezone = string.IsNullOrWhiteSpace(timezone) ? null : timezone.Trim();
        IsActive = isActive;
        UpdatedAtUtc = DateTime.UtcNow;
    }

    public Line AddLine(string code, string name)
    {
        var line = new Line(Id, code, name);
        _lines.Add(line);
        UpdatedAtUtc = DateTime.UtcNow;
        return line;
    }
}