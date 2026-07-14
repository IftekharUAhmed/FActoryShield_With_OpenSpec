using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Admin;

/// <summary>
/// Centralized role-name string constants for <c>[Authorize(Roles = "...")]</c>.
/// Keeps the JWT claim values and the RoleName enum in lockstep — a rename of
/// the enum surfaces here at compile time. All members are compile-time
/// constants so they can be used inside attribute arguments.
/// </summary>
public static class RoleNames
{
    public const string Reporter = nameof(RoleName.Reporter);
    public const string Approver = nameof(RoleName.Approver);
    public const string Resolver = nameof(RoleName.Resolver);
    public const string MonitoringGovernance = nameof(RoleName.MonitoringGovernance);
    public const string Administrator = nameof(RoleName.Administrator);

    public const string AllRoles = Reporter + "," + Approver + "," + Resolver + "," + MonitoringGovernance + "," + Administrator;
    public const string ApproverOrAdmin = Approver + "," + Administrator;
    public const string ResolverOrAdmin = Resolver + "," + Administrator;
    public const string GovernanceOrAdmin = MonitoringGovernance + "," + Administrator;
    public const string OperationsStaff = Approver + "," + Resolver + "," + MonitoringGovernance + "," + Administrator;

    /// <summary>
    /// Roles permitted to UPLOAD new evidence against an incident.
    ///
    /// Per PRD §8.2 APR-04, the Approver persona MUST be able to INSPECT
    /// reporter-submitted evidence to make an informed decision but is
    /// strictly READ-ONLY — they cannot upload new evidence. Approvers
    /// therefore appear in the read-side roles (<see cref="AllRoles"/>) but
    /// are intentionally excluded from <see cref="EvidenceUploadRoles"/>.
    /// </summary>
    public const string EvidenceUploadRoles =
        Reporter + "," + Resolver + "," + MonitoringGovernance + "," + Administrator;
}
