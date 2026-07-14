using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Infrastructure;

namespace FactoryShield.Api.Middleware;

/// <summary>
/// Global exception handler that returns RFC 7807 ProblemDetails responses.
/// Honors <c>X-Correlation-Id</c> on the response and never leaks the raw
/// stack trace to the client (PRD §15).
/// </summary>
public sealed class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;
    private readonly ProblemDetailsFactory _problemDetailsFactory;

    public ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger,
        ProblemDetailsFactory problemDetailsFactory)
    {
        _next = next;
        _logger = logger;
        _problemDetailsFactory = problemDetailsFactory;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (UnauthorizedAccessException ex)
        {
            _logger.LogWarning(ex, "Unauthorized access on {Path}", context.Request.Path);
            await WriteProblemAsync(context, StatusCodes.Status401Unauthorized, "Unauthorized", ex.Message);
        }
        catch (FluentValidation.ValidationException ex)
        {
            _logger.LogWarning("Validation failed on {Path}: {Errors}",
                context.Request.Path,
                string.Join("; ", ex.Errors.Select(e => e.ErrorMessage)));
            await WriteValidationProblemAsync(context, ex);
        }
        catch (InvalidOperationException ex)
        {
            // Domain invariant violations (maker-checker, status guards,
            // claim-lost races, idempotency-key reuse) → 409 Conflict.
            // We log at Warning because these are expected user-driven
            // outcomes, not server faults.
            _logger.LogWarning(ex, "Conflict on {Path}: {Message}", context.Request.Path, ex.Message);
            await WriteProblemAsync(
                context, StatusCodes.Status409Conflict, "Conflict", ex.Message);
        }
        catch (KeyNotFoundException ex)
        {
            _logger.LogWarning(ex, "Resource not found on {Path}", context.Request.Path);
            await WriteProblemAsync(context, StatusCodes.Status404NotFound, "Not Found", ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Unhandled exception on {Path}", context.Request.Path);
            await WriteProblemAsync(
                context,
                StatusCodes.Status500InternalServerError,
                "Internal Server Error",
                "An unexpected error occurred. Correlation-id has been logged.");
        }
    }

    private async Task WriteProblemAsync(HttpContext ctx, int status, string title, string detail)
    {
        if (ctx.Response.HasStarted) return;

        ctx.Response.StatusCode = status;
        ctx.Response.ContentType = "application/problem+json";

        var problem = new ProblemDetails
        {
            Status = status,
            Title = title,
            Detail = detail,
            Instance = ctx.Request.Path,
            Type = $"https://httpstatuses.com/{status}"
        };

        if (ctx.Items.TryGetValue("X-Correlation-Id", out var cid) && cid is not null)
            problem.Extensions["correlation_id"] = cid.ToString();

        await ctx.Response.WriteAsJsonAsync(problem);
    }

    private async Task WriteValidationProblemAsync(HttpContext ctx, FluentValidation.ValidationException ex)
    {
        if (ctx.Response.HasStarted) return;

        ctx.Response.StatusCode = StatusCodes.Status400BadRequest;
        ctx.Response.ContentType = "application/problem+json";

        var errors = ex.Errors
            .GroupBy(e => e.PropertyName)
            .ToDictionary(
                g => g.Key,
                g => g.Select(e => e.ErrorMessage).ToArray());

        var problem = new ValidationProblemDetails(errors)
        {
            Status = StatusCodes.Status400BadRequest,
            Title = "Validation Failed",
            Instance = ctx.Request.Path,
            Type = "https://httpstatuses.com/400"
        };

        if (ctx.Items.TryGetValue("X-Correlation-Id", out var cid) && cid is not null)
            problem.Extensions["correlation_id"] = cid.ToString();

        await ctx.Response.WriteAsJsonAsync(problem);
    }
}
