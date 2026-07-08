using Serilog.Context;

namespace FactoryShield.Api.Middleware;

/// <summary>
/// Captures or generates an <c>X-Correlation-Id</c> for every request and pushes
/// it into the Serilog <see cref="LogContext"/> so structured logs emitted
/// downstream carry the same correlation id end-to-end (PR-3 directive).
/// </summary>
public sealed class CorrelationIdMiddleware
{
    private const string HeaderName = "X-Correlation-Id";
    private readonly RequestDelegate _next;

    public CorrelationIdMiddleware(RequestDelegate next) => _next = next;

    public async Task InvokeAsync(HttpContext context)
    {
        var correlationId =
            context.Request.Headers.TryGetValue(HeaderName, out var incoming) && !string.IsNullOrWhiteSpace(incoming)
                ? incoming.ToString()
                : Guid.NewGuid().ToString("N");

        context.Items[HeaderName] = correlationId;
        context.Response.Headers[HeaderName] = correlationId;

        using (LogContext.PushProperty("correlation_id", correlationId))
        {
            await _next(context);
        }
    }
}
