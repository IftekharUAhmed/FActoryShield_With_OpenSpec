namespace FactoryShield.Domain.Enums;

/// <summary>
/// Standard role names mapped to the four PRD personas plus system roles.
/// RBAC is enforced server-side and may be extended with permission grants.
/// </summary>
public enum RoleName
{
    Reporter = 0,
    Approver = 1,
    Resolver = 2,
    MonitoringGovernance = 3,
    Administrator = 4,
    System = 99
}
