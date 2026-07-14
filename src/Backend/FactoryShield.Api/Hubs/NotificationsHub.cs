using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace FactoryShield.Api.Hubs;

/// <summary>
/// SignalR hub for real-time notifications (PRD §14).
///
/// Security:
///   - The hub is decorated with <see cref="AuthorizeAttribute"/> so anonymous
///     clients cannot connect. The <c>UserIdentifier</c> from the JWT is the
///     authoritative connection-to-user mapping. We never fall back to the
///     connection id for routing because that would leak a different user's
///     notifications to an attacker who reused a stale JWT.
///   - On connect, the user is added to:
///       * a personal group <c>user:{userId}</c>
///       * one role-group per role they hold
///         (<c>role:Approver</c>, <c>role:Resolver</c>, <c>role:Reporter</c>,
///         <c>role:MonitoringGovernance</c>, <c>role:Administrator</c>)
///     so the broadcaster can dispatch by role without a DB lookup on every push.
///   - On disconnect the same groups are removed. The hub never stores any
///     notification state; the authoritative log lives in
///     <c>notifications</c> / <c>notification_deliveries</c> via
///     <see cref="FactoryShield.Application.Abstractions.Notifications.INotificationLog"/>.
///
/// Wire contract:
///   - Server → client: <c>notification.received</c> with the strongly-typed
///     <see cref="FactoryShield.Application.Abstractions.Notifications.NotificationPayload"/>
///     (see <c>INotificationBroadcaster</c>).
///   - The frontend types the handler so payload shape is compile-checked.
/// </summary>
[Authorize]
public sealed class NotificationsHub : Hub
{
    /// <summary>Server-sent event name. Mirrored on the client listener.</summary>
    public const string ClientEventName = "notification.received";

    private readonly ILogger<NotificationsHub> _logger;

    public NotificationsHub(ILogger<NotificationsHub> logger) => _logger = logger;

    public override async Task OnConnectedAsync()
    {
        var userId = ResolveUserId();
        if (userId is null)
        {
            // Belt-and-braces — [Authorize] should have rejected unauthenticated
            // connections, but we never want a null group key in the routing.
            _logger.LogWarning(
                "SignalR connection {ConnectionId} arrived without a resolvable user id; aborting.",
                Context.ConnectionId);
            Context.Abort();
            return;
        }

        var groups = new List<string>(capacity: 8) { NotificationsGroups.ForUser(userId.Value) };
        foreach (var role in ResolveRoles())
        {
            groups.Add(NotificationsGroups.ForRole(role));
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, NotificationsGroups.ForUser(userId.Value));
        foreach (var role in ResolveRoles())
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, NotificationsGroups.ForRole(role));
        }

        _logger.LogDebug(
            "SignalR connection {ConnectionId} for user {UserId} joined groups [{Groups}].",
            Context.ConnectionId, userId, string.Join(",", groups));

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = ResolveUserId();
        if (userId is not null)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, NotificationsGroups.ForUser(userId.Value));
            foreach (var role in ResolveRoles())
            {
                await Groups.RemoveFromGroupAsync(Context.ConnectionId, NotificationsGroups.ForRole(role));
            }
        }
        await base.OnDisconnectedAsync(exception);
    }

    /// <summary>
    /// Optional subscription helper. Allows a client to subscribe to a
    /// custom channel (e.g. <c>factory:{factoryId}</c>) on demand. The channel
    /// name is not validated here because the broadcaster is the producer
    /// side and gates by tenant scope; the client is just declaring interest.
    /// </summary>
    public Task Subscribe(string channel) =>
        Groups.AddToGroupAsync(Context.ConnectionId, channel);

    public Task Unsubscribe(string channel) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, channel);

    private Guid? ResolveUserId()
    {
        // Prefer the UserIdentifier (NameIdentifier claim). Fall back to a
        // claim scan so we accept tokens issued with either claim name.
        var raw = Context.UserIdentifier
            ?? Context.User?.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? Context.User?.FindFirstValue("sub")
            ?? Context.User?.FindFirstValue("userId");
        return Guid.TryParse(raw, out var id) && id != Guid.Empty ? id : null;
    }

    private IEnumerable<string> ResolveRoles()
    {
        if (Context.User is null) yield break;
        foreach (var claim in Context.User.FindAll(ClaimTypes.Role))
        {
            if (!string.IsNullOrWhiteSpace(claim.Value))
                yield return claim.Value;
        }
    }
}

/// <summary>
/// Centralised SignalR group naming. Keeps the producer and consumer on the
/// same key shape so a refactor is a single-file change.
/// </summary>
public static class NotificationsGroups
{
    public static string ForUser(Guid userId) => $"user:{userId:N}";
    public static string ForRole(string role) => $"role:{role}";
    public static string ForFactory(Guid factoryId) => $"factory:{factoryId:N}";
}
