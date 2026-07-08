namespace FactoryShield.Domain.Enums;

/// <summary>
/// SLA measurement stage. PRD Section 9.2 defines HEALTHY/WARNING/CRITICAL/BREACHED/PAUSED/EXEMPT.
/// MVP currently emits ON_TRACK which is mapped to HEALTHY at the persistence boundary.
/// </summary>
public enum SlaStage
{
    OnTrack = 0,
    Healthy = 1,
    Warning = 2,
    Critical = 3,
    Breached = 4,
    Paused = 5,
    Exempt = 6
}
