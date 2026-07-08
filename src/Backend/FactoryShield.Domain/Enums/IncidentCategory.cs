namespace FactoryShield.Domain.Enums;

/// <summary>
/// Top-level incident category. Used for routing, analytics, and SLA policy selection.
/// PRD Section 8 / Section 10 align these categories with required reporting subjects.
/// </summary>
public enum IncidentCategory
{
    Safety = 0,
    Quality = 1,
    Maintenance = 2,
    Environmental = 3,
    Security = 4,
    Compliance = 5,
    Production = 6,
    Other = 99
}
