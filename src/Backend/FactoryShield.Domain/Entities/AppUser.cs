namespace FactoryShield.Domain.Entities;

/// <summary>
/// Application user identity profile. Auth provider integration is a concern of the
/// Infrastructure layer; this entity holds the local profile cache and stable identity id.
/// </summary>
public sealed class AppUser
{
    public Guid Id { get; private init; }

    /// <summary>
    /// Stable external subject identifier (e.g. OIDC `sub`). Null for guest sessions.
    /// </summary>
    public string? ExternalSubject { get; private init; }

    public string? Username { get; private set; }

    public string? Email { get; private set; }

    /// <summary>
    /// Optional password hash. Production auth flow uses an external IdP; this exists
    /// only for approved local-auth fallback scenarios per PRD Section 15.1.
    /// </summary>
    public string? PasswordHash { get; private set; }

    public string? DisplayName { get; private set; }

    /// <summary>
    /// Primary factory assignment, used for routing, analytics, and SLA scoping.
    /// </summary>
    public Guid? PrimaryFactoryId { get; private set; }

    public bool IsActive { get; private set; } = true;

    public DateTime CreatedAtUtc { get; private init; }
    public DateTime? LastLoginAtUtc { get; private set; }

    private readonly List<UserRole> _roles = new();
    public IReadOnlyCollection<UserRole> Roles => _roles.AsReadOnly();

    private AppUser() { }

    public AppUser(
        string? externalSubject,
        string? username,
        string? email,
        string? displayName = null,
        Guid? primaryFactoryId = null)
    {
        if (string.IsNullOrWhiteSpace(externalSubject) && string.IsNullOrWhiteSpace(username))
            throw new ArgumentException("Either ExternalSubject or Username must be provided.", nameof(externalSubject));

        Id = Guid.NewGuid();
        ExternalSubject = externalSubject?.Trim();
        Username = username?.Trim();
        Email = string.IsNullOrWhiteSpace(email) ? null : email.Trim().ToLowerInvariant();
        DisplayName = displayName?.Trim();
        PrimaryFactoryId = primaryFactoryId;
        CreatedAtUtc = DateTime.UtcNow;
    }

    public void SetPasswordHash(string? passwordHash)
    {
        if (passwordHash is not null && string.IsNullOrWhiteSpace(passwordHash))
            throw new ArgumentException("Password hash cannot be whitespace.", nameof(passwordHash));

        PasswordHash = passwordHash;
    }

    public void UpdateProfile(string? displayName, string? email, Guid? primaryFactoryId)
    {
        DisplayName = string.IsNullOrWhiteSpace(displayName) ? null : displayName.Trim();
        Email = string.IsNullOrWhiteSpace(email) ? null : email.Trim().ToLowerInvariant();
        PrimaryFactoryId = primaryFactoryId;
    }

    public void Deactivate() => IsActive = false;
    public void Activate() => IsActive = true;

    public void RecordLogin() => LastLoginAtUtc = DateTime.UtcNow;
}
