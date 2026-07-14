namespace FactoryShield.Application.Abstractions.Notifications;

/// <summary>
/// Strongly-typed payload sent over the SignalR <c>notification.received</c>
/// event. Mirrored on the React client so both ends share a contract.
///
/// Every field is optional so handlers can broadcast the minimum context that
/// is actually relevant — never invent values. When a field is null it is
/// omitted from the JSON sent to the client.
/// </summary>
public sealed record NotificationPayload(
    string Id,
    string Kind,
    string Severity,
    string Title,
    string Body,
    DateTime OccurredAtUtc,
    Guid? IncidentId,
    string? IncidentReference,
    Guid? RecipientUserId,
    IReadOnlyList<string>? Roles,
    IReadOnlyDictionary<string, string>? Metadata);

/// <summary>
/// Audience selector for a single broadcast. Handlers resolve the audience
/// from the domain state (incident, assignment, escalation) and pass it to the
/// broadcaster. The broadcaster does not query the domain.
/// </summary>
public sealed record NotificationAudience(
    IReadOnlyCollection<Guid> UserIds,
    IReadOnlyCollection<string> Roles);