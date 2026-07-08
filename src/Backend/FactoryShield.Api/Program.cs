using System.Text;
using System.Threading.RateLimiting;
using FactoryShield.Api.Hubs;
using FactoryShield.Api.Infrastructure;
using FactoryShield.Api.Middleware;
using FactoryShield.Application;
using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Infrastructure;
using FactoryShield.Infrastructure.Identity;
using FactoryShield.Infrastructure.Persistence;
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Serilog;
using Serilog.Formatting.Compact;
using StackExchange.Redis;

// --- Serilog bootstrap (replace the default host logger) ---
Log.Logger = new LoggerConfiguration()
    .Enrich.FromLogContext()
    .Enrich.WithCorrelationId()
    .WriteTo.Console(new RenderedCompactJsonFormatter())
    .WriteTo.File(
        formatter: new RenderedCompactJsonFormatter(),
        path: "Logs/factoryshield-.json",
        rollingInterval: RollingInterval.Day,
        retainedFileCountLimit: 14,
        fileSizeLimitBytes: 100_000_000)
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    builder.Host.UseSerilog((ctx, services, cfg) => cfg
        .ReadFrom.Configuration(ctx.Configuration)
        .ReadFrom.Services(services)
        .Enrich.FromLogContext()
        .Enrich.WithCorrelationId()
        .Enrich.WithProperty("application", "FactoryShield.Api")
        .Enrich.WithProperty("environment", ctx.HostingEnvironment.EnvironmentName)
        .WriteTo.Console(new RenderedCompactJsonFormatter())
        .WriteTo.File(
            formatter: new RenderedCompactJsonFormatter(),
            path: "Logs/factoryshield-.json",
            rollingInterval: RollingInterval.Day,
            retainedFileCountLimit: 14,
            fileSizeLimitBytes: 100_000_000));

    // --- Application + Infrastructure layers (DI composition root) ---
    builder.Services.AddFactoryShieldApplication();
    builder.Services.AddFactoryShieldInfrastructure(builder.Configuration);

    // Bind JwtOptions + Redis options from configuration.
    builder.Services.Configure<JwtOptions>(builder.Configuration.GetSection("Jwt"));

    var redisConnectionString = builder.Configuration["Redis:ConnectionString"]
                                ?? "localhost:6379";
    builder.Services.AddSingleton<IConnectionMultiplexer>(_ =>
        RedisConnectionFactory.Build(redisConnectionString));

    // --- AuthN / AuthZ ---
    var jwtSection = builder.Configuration.GetSection("Jwt");
    var jwtSecret = jwtSection["Secret"] ?? "dev-only-secret-please-rotate-32bytes!!";
    var jwtIssuer = jwtSection["Issuer"] ?? "FactoryShield";
    var jwtAudience = jwtSection["Audience"] ?? "FactoryShield.Clients";

    builder.Services
        .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true,
                ValidateAudience = true,
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                ValidIssuer = jwtIssuer,
                ValidAudience = jwtAudience,
                IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
                ClockSkew = TimeSpan.FromSeconds(30)
            };
        });

    builder.Services.AddAuthorization();

    // --- Current user accessor ---
    builder.Services.AddHttpContextAccessor();
    builder.Services.AddScoped<ICurrentUserService, FactoryShield.Api.Extensions.HttpContextCurrentUserService>();

    // --- CORS (React 19 dev origins) ---
    builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
        .WithOrigins(
            "http://localhost:5173",
            "http://localhost:3000")
        .AllowAnyHeader()
        .AllowAnyMethod()
        .AllowCredentials()));

    // --- Rate limiting (Fixed Window, partitioned by remote IP) ---
    builder.Services.AddRateLimiter(opt =>
    {
        opt.AddPolicy(RateLimitingPolicies.FixedWindow, ctx =>
            RateLimitPartition.GetFixedWindowLimiter(
                partitionKey: ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                factory: _ => RateLimitingPolicies.DevFixedWindow()));

        opt.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
        opt.OnRejected = async (context, _) =>
        {
            context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
            context.HttpContext.Response.ContentType = "application/problem+json";
            await context.HttpContext.Response.WriteAsJsonAsync(new
            {
                type = "https://datatracker.ietf.org/doc/html/rfc6585#section-4",
                title = "Too Many Requests",
                status = 429,
                detail = "Rate limit exceeded. Please retry later."
            });
        };
    });

    // --- Web stack ---
    builder.Services.AddControllers();
    builder.Services.AddEndpointsApiExplorer();

    // --- SignalR ---
    builder.Services.AddSignalR();

    // --- Swagger / OpenAPI ---
    builder.Services.AddSwaggerGen(c =>
    {
        c.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "FactoryShield API",
            Version = "v1",
            Description = "Incident management platform API — Phase 3 build."
        });

        c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
        {
            Description = "JWT issued by /api/v1/auth/demo-login. Format: \"Bearer {token}\"",
            Name = "Authorization",
            In = ParameterLocation.Header,
            Type = SecuritySchemeType.ApiKey,
            Scheme = "Bearer"
        });

        c.AddSecurityRequirement(new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
                },
                Array.Empty<string>()
            }
        });
    });

    // --- MediatR pipeline: validation ---
    builder.Services.AddTransient(typeof(IPipelineBehavior<,>), typeof(ValidationBehavior<,>));

    var app = builder.Build();

    // --- Configure the HTTP pipeline ---
    app.UseMiddleware<CorrelationIdMiddleware>();
    app.UseMiddleware<ExceptionHandlingMiddleware>();

    app.UseSerilogRequestLogging(opts =>
    {
        opts.EnrichDiagnosticContext = (diag, http) =>
        {
            diag.Set("client_ip", http.Connection.RemoteIpAddress?.ToString() ?? "unknown");
            diag.Set("user_agent", http.Request.Headers.UserAgent.ToString());
            if (http.Items.TryGetValue("X-Correlation-Id", out var cid) && cid is not null)
                diag.Set("correlation_id", cid.ToString());
        };
    });

    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();
        app.UseSwaggerUI();
    }

    app.UseHttpsRedirection();
    app.UseCors();
    app.UseForwardedHeaders(new ForwardedHeadersOptions
    {
        ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
    });

    app.UseAuthentication();
    app.UseAuthorization();

    app.UseRateLimiter();

    // Lightweight root + health.
    app.MapGet("/", () => Results.Ok(new { service = "FactoryShield.Api", version = "v1" }));
    app.MapGet("/health", () => Results.Ok(new { status = "Healthy" }));

    // SignalR notifications hub.
    app.MapHub<NotificationsHub>("/hubs/notifications");

    app.MapControllers();

    // --- Auto-apply EF Core migrations on startup ---
    using (var scope = app.Services.CreateScope())
    {
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();
        try
        {
            await db.Database.MigrateAsync();
            Log.Information("EF Core migrations applied successfully.");
        }
        catch (Exception ex)
        {
            Log.Error(ex, "Failed to apply EF Core migrations on startup.");
            // Re-throw so the process exits with a non-zero status — silent failure
            // is not acceptable for compliance-critical writes (PRD §10.4).
            throw;
        }
    }

    Log.Information("FactoryShield.Api starting up in {Environment}.", app.Environment.EnvironmentName);
    await app.RunAsync();
}
catch (Exception ex) when (ex is not HostAbortedException)
{
    Log.Fatal(ex, "FactoryShield.Api terminated unexpectedly.");
    throw;
}
finally
{
    await Log.CloseAndFlushAsync();
}

/// <summary>
/// Global MediatR pipeline behavior — runs FluentValidation before the handler.
/// </summary>
internal sealed class ValidationBehavior<TRequest, TResponse>
    : IPipelineBehavior<TRequest, TResponse> where TRequest : notnull
{
    private readonly IEnumerable<FluentValidation.IValidator<TRequest>> _validators;

    public ValidationBehavior(IEnumerable<FluentValidation.IValidator<TRequest>> validators)
        => _validators = validators;

    public async Task<TResponse> Handle(
        TRequest request,
        RequestHandlerDelegate<TResponse> next,
        CancellationToken cancellationToken)
    {
        var context = new FluentValidation.ValidationContext<TRequest>(request);
        var failures = _validators
            .Select(v => v.Validate(context))
            .SelectMany(r => r.Errors)
            .Where(f => f is not null)
            .ToList();

        if (failures.Count > 0)
            throw new FluentValidation.ValidationException(failures);

        return await next();
    }
}

/// <summary>
/// Marker for partial visibility inside Program.cs.
/// </summary>
public partial class Program { }
