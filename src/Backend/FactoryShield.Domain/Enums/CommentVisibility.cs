namespace FactoryShield.Domain.Enums;

/// <summary>
/// Visibility scope for an incident comment (PRD §10.3 / §15.3).
///
/// <list type="bullet">
///   <item><description>
///     <c>Public</c> (default) — visible to everyone with access to the incident
///     including the original reporter.
///   </description></item>
///   <item><description>
///     <c>Internal</c> — visible to the operations chain (Approver, Resolver,
///     Governance, Administrator). Hidden from the Reporter.
///   </description></item>
///   <item><description>
///     <c>Restricted</c> — visible to Governance / Administrator only.
///   </description></item>
/// </list>
/// </summary>
public enum CommentVisibility
{
    Public = 0,
    Internal = 1,
    Restricted = 2
}
