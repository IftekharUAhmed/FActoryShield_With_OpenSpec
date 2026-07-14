using System.Text;
using System.Threading.RateLimiting;
using FactoryShield.Api.Hubs;
using FactoryShield.Api.Infrastructure;
using FactoryShield.Api.Middleware;
using FactoryShield.Application;
using FactoryShield.Application.Abstractions.Auth;
using FactoryShield.Application.Abstractions.Common;
using FactoryShield.Application.Abstractions.Storage;
using FactoryShield.Application.BackgroundJobs;
using FactoryShield.Infrastructure;
using FactoryShield.Infrastructure.Identity;
using FactoryShield.Infrastructure.Persistence;
using FactoryShield.Infrastructure.Persistence.Seed;
using Hangfire;
using Hangfire.PostgreSql;
using MediatR;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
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

    // --- Auth options (PRD §15.1) ---
    builder.Services.AddOptions<AuthOptions>()
        .Bind(builder.Configuration.GetSection(AuthOptions.SectionName))
        .PostConfigure<IHostEnvironment>((opts, env) =>
        {
            // Demo-login is hard-disabled outside Development per PRD §15.1.
            if (!env.IsDevelopment())
                opts.DemoLogin.Enabled = false;

            // Default to EnterpriseIdP in Production unless explicitly Local.
            if (env.IsProduction() && opts.Mode == AuthMode.Local)
                Log.Logger.Warning(
                    "Auth:Mode is Local in Production. Production should set Auth:Mode=EnterpriseIdP.");
        });

    var authOptions = builder.Configuration.GetSection(AuthOptions.SectionName)
        .Get<AuthOptions>() ?? new AuthOptions();
    builder.Services.AddFactoryShieldAuth(authOptions);

    // Legacy binding for the JWT options snapshot used by Infrastructure.
    builder.Services.Configure<AuthOptions>(builder.Configuration.GetSection(AuthOptions.SectionName));

    var redisConnectionString = builder.Configuration["Redis:ConnectionString"]
                                ?? "localhost:6379";
    builder.Services.AddSingleton<IConnectionMultiplexer>(_ =>
        RedisConnectionFactory.Build(redisConnectionString));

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

    // InApp delivery against the SignalR hub (PRD §14).
    builder.Services.AddScoped<FactoryShield.Application.Abstractions.Notifications.INotificationDeliveryService,
        FactoryShield.Api.Notifications.InAppNotificationDeliveryService>();

    // Real-time broadcaster used by CQRS command handlers to push dynamic
    // payloads to the NotificationsHub the moment the lifecycle transitions.
    builder.Services.AddScoped<FactoryShield.Application.Abstractions.Notifications.INotificationBroadcaster,
        FactoryShield.Api.Notifications.SignalRNotificationBroadcaster>();

    // --- Swagger / OpenAPI ---
    builder.Services.AddSwaggerGen(c =>
    {
        c.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "FactoryShield API",
            Version = "v1",
            Description = "Incident management platform API — Production build."
        });

        // Resolve class name collisions across namespaces (e.g. types sharing a
        // simple name like "IncidentTrendPoint" / "DashboardTrendPoint") by
        // using the full type name as the schema id. Without this, SwaggerGen
        // throws "Can't use schemaId ... for types ..." and /swagger/v1/swagger.json
        // returns HTTP 500.
        c.CustomSchemaIds(type => type.FullName);

        c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
        {
            Description = "JWT issued by /api/v1/auth/demo-login (Development only) or by the enterprise IdP. Format: \"Bearer {token}\"",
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

    // --- Hangfire (PRD §17 SLA, §14 Notifications) ---
    var hangfireConnection = builder.Configuration.GetConnectionString("FactoryShieldDb")
        ?? "Host=localhost;Database=FactoryShieldDb;Username=postgres;Password=postgres";
    builder.Services.AddHangfire(c => c
        .SetDataCompatibilityLevel(CompatibilityLevel.Version_180)
        .UseSimpleAssemblyNameTypeSerializer()
        .UsePostgreSqlStorage(hangfireConnection, new PostgreSqlStorageOptions
        {
            QueuePollInterval = TimeSpan.FromSeconds(15),
            JobExpirationCheckInterval = TimeSpan.FromHours(1)
        }));

    builder.Services.AddHangfireServer(opt =>
    {
        opt.WorkerCount = Math.Max(2, Environment.ProcessorCount);
        opt.ServerName = $"factoryshield-{Environment.MachineName}";
    });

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

    // Hangfire dashboard — protected by Basic Auth (PRD §16/§17 observability).
    var dashboardOptions = new DashboardOptions
    {
        Authorization = new[]
        {
            new HangfireBasicAuthFilter(
                builder.Configuration["Hangfire:DashboardUser"] ?? "admin",
                builder.Configuration["Hangfire:DashboardPassword"] ?? "changeme")
        }
    };
    app.UseHangfireDashboard("/hangfire", dashboardOptions);

    // Lightweight root + health.
    app.MapGet("/", () => Results.Ok(new { service = "FactoryShield.Api", version = "v1" }));
    app.MapGet("/health", () => Results.Ok(new { status = "Healthy" }));

    // SignalR notifications hub.
    app.MapHub<NotificationsHub>("/hubs/notifications");

    app.MapControllers();

    // --- Register recurring Hangfire jobs (PRD §17 — SLA, §14 — Notifications). ---
    var slaCron = app.Services.GetRequiredService<IOptions<SlaOptions>>().Value.CronSchedule;
    RecurringJob.AddOrUpdate<SlaMonitorWorker>(
        recurringJobId: "sla-monitor",
        methodCall: w => w.SweepAsync(CancellationToken.None),
        cronExpression: slaCron,
        queue: "default");

    RecurringJob.AddOrUpdate<NotificationDeliveryWorker>(
        recurringJobId: "notification-delivery-worker",
        methodCall: w => w.DrainAsync(CancellationToken.None),
        cronExpression: "*/1 * * * *", // every minute — drains the failed-delivery log.
        queue: "default");

    // --- Auto-apply EF Core migrations on startup ---
    using (var scope = app.Services.CreateScope())
    {
        var db = scope.ServiceProvider.GetRequiredService<FactoryShieldDbContext>();
        try
        {
            await db.Database.MigrateAsync();
            Log.Information("EF Core migrations applied successfully.");

            // Seeder is idempotent — safe on every cold start.
            var seeder = scope.ServiceProvider.GetRequiredService<DatabaseSeeder>();
            await seeder.SeedAsync();
            Log.Information("Baseline database seeding completed.");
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
