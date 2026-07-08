namespace FactoryShield.Application.Admin;

/// <summary>
/// Enforces PRD §15.4 dual-control for sensitive configuration writes.
/// Every Admin write must specify a co-signer that is a different person than
/// the actor. Centralized here so callers do not reinvent the check.
/// </summary>
public static class DualControlValidator
{
    public static void EnsureValid(Guid actorId, Guid? coSignerId)
    {
        if (actorId == Guid.Empty)
            throw new InvalidOperationException("Actor is required for configuration changes.");

        if (!coSignerId.HasValue || coSignerId.Value == Guid.Empty)
        {
            throw new InvalidOperationException(
                "Dual-control: a co-signer is required for configuration changes.");
        }

        if (coSignerId.Value == actorId)
        {
            throw new InvalidOperationException(
                "Dual-control violation: actor and co-signer must be different people.");
        }
    }
}