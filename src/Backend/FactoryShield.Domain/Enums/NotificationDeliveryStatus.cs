namespace FactoryShield.Domain.Enums;

/// <summary>
/// Delivery outcome for a single notification attempt (PRD §14 retry rules).
/// Lives in the Domain layer so the <see cref="Entities.Notification"/>
/// aggregate can record its own delivery state.
/// </summary>
public enum NotificationDeliveryStatus
{
    Pending = 0,
    Delivered = 1,
    Failed = 2,
    Muted = 3
}
