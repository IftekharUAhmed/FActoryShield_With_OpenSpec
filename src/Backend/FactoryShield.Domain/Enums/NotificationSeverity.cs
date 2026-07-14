namespace FactoryShield.Domain.Enums;

/// <summary>
/// Notification severity used by delivery rules — drives whether the
/// notification can be muted and how it is rendered.
/// </summary>
public enum NotificationSeverity
{
    Info = 0,
    Important = 1,
    Critical = 2
}
