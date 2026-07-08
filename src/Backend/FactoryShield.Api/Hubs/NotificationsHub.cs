using Microsoft.AspNetCore.SignalR;

namespace FactoryShield.Api.Hubs;

/// <summary>
/// SignalR hub for real-time notifications (PRD §14).
/// Authenticated users subscribe to a tenant-scoped group; the notification
/// publisher service pushes into the appropriate group based on persona,
/// severity, factory scope, and trigger matrix.
/// </summary>
public sealed class NotificationsHub : Hub
{
    public override async Task OnConnectedAsync()
    {
        var userId = Context.UserIdentifier ?? Context.ConnectionId;
        await Groups.AddToGroupAsync(Context.ConnectionId, $"user:{userId}");
        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        var userId = Context.UserIdentifier ?? Context.ConnectionId;
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"user:{userId}");
        await base.OnDisconnectedAsync(exception);
    }

    /// <summary>
    /// Allows a client to subscribe to role- or factory-scoped notification channels.
    /// </summary>
    public Task Subscribe(string channel) =>
        Groups.AddToGroupAsync(Context.ConnectionId, channel);

    public Task Unsubscribe(string channel) =>
        Groups.RemoveFromGroupAsync(Context.ConnectionId, channel);
}
