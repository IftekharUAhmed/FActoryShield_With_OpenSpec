using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Infrastructure.Persistence.Seed;

/// <summary>
/// Idempotent baseline-data seeder for the FactoryShield MVP.
///
/// Runs at application startup immediately after EF Core migrations have been
/// applied (see <c>Program.cs</c>). If the <c>roles</c> or <c>app_users</c>
/// tables are empty, it provisions:
///
/// <list type="bullet">
///   <item>All <see cref="RoleName"/> enum members as <see cref="Role"/> rows.</item>
///   <item>Four baseline personas (admin, reporter, approver, resolver),
///         each mapped to its corresponding role via <see cref="UserRole"/>.</item>
/// </list>
///
/// Subsequent boots are no-ops because of the existence checks — this makes the
/// seeder safe to invoke on every cold start.
/// </summary>
public sealed class DatabaseSeeder
{
    private readonly FactoryShieldDbContext _db;
    private readonly ILogger<DatabaseSeeder> _logger;

    public DatabaseSeeder(FactoryShieldDbContext db, ILogger<DatabaseSeeder> logger)
    {
        _db = db ?? throw new ArgumentNullException(nameof(db));
        _logger = logger ?? throw new ArgumentNullException(nameof(logger));
    }

    /// <summary>
    /// Seeds baseline roles, demo users, and a small set of factories + their
    /// production lines and machine assets. The Reporter wizard's location
    /// step needs real rows behind every cascading dropdown so its
    /// <c>factoryId</c>/<c>lineId</c>/<c>machineId</c> payload round-trips
    /// through the FK constraints without 400-ing.
    /// </summary>
    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        var rolesByName = await SeedRolesAsync(cancellationToken);
        await SeedUsersAsync(rolesByName, cancellationToken);
        await SeedFactoriesAsync(cancellationToken);
        await SeedLinesAsync(cancellationToken);
        await SeedAssetsAsync(cancellationToken);

        await _db.SaveChangesAsync(cancellationToken);

        _logger.LogInformation(
            "Database seeding completed successfully (roles + users + factories + lines + assets).");
    }

    /// <summary>
    /// Inserts one <see cref="Role"/> per <see cref="RoleName"/> enum value
    /// when the <c>roles</c> table is empty. Returns a name → entity map of
    /// the freshly created roles so callers can avoid a second DB round-trip.
    /// </summary>
    private async Task<IReadOnlyDictionary<RoleName, Role>> SeedRolesAsync(CancellationToken cancellationToken)
    {
        if (await _db.Roles.AnyAsync(cancellationToken))
        {
            _logger.LogDebug("Roles table is not empty — skipping role seed.");
            return await _db.Roles.ToDictionaryAsync(r => r.Name, cancellationToken);
        }

        _logger.LogInformation("Roles table is empty — seeding all RoleName enum values.");

        var roleEntities = Enum.GetValues<RoleName>()
            .Select(name => new Role(
                name: name,
                displayName: name.ToString(),
                description: $"Baseline role: {name}"))
            .ToList();

        await _db.Roles.AddRangeAsync(roleEntities, cancellationToken);

        return roleEntities.ToDictionary(r => r.Name);
    }

    /// <summary>
    /// Inserts the four baseline personas (admin, reporter, approver, resolver)
    /// and wires each to its matching role when the <c>app_users</c> table is
    /// empty. User IDs are generated as fresh, non-null dummy UUIDs by the
    /// <see cref="AppUser"/> constructor.
    /// </summary>
    private async Task SeedUsersAsync(
        IReadOnlyDictionary<RoleName, Role> rolesByName,
        CancellationToken cancellationToken)
    {
        if (await _db.Users.AnyAsync(cancellationToken))
        {
            _logger.LogDebug("app_users table is not empty — skipping user seed.");
            return;
        }

        _logger.LogInformation("app_users table is empty — seeding baseline demo personas.");

        // Username → RoleName mapping for the MVP demo personas.
        var baseline = new[]
        {
            (Username: "admin",    Role: RoleName.Administrator,
             Email: "admin@factoryshield.local",    Name: "System Administrator"),
            (Username: "reporter", Role: RoleName.Reporter,
             Email: "reporter@factoryshield.local", Name: "Demo Reporter"),
            (Username: "approver", Role: RoleName.Approver,
             Email: "approver@factoryshield.local", Name: "Demo Approver"),
            (Username: "resolver", Role: RoleName.Resolver,
             Email: "resolver@factoryshield.local", Name: "Demo Resolver"),
        };

        foreach (var entry in baseline)
        {
            if (!rolesByName.TryGetValue(entry.Role, out var role))
            {
                _logger.LogWarning(
                    "Role {Role} missing for baseline user {Username}; skipping.",
                    entry.Role, entry.Username);
                continue;
            }

            var user = new AppUser(
                externalSubject: null,
                username: entry.Username,
                email: entry.Email,
                displayName: entry.Name);

            // IsActive defaults to true on AppUser, but we invoke Activate()
            // explicitly to make the seed contract self-documenting.
            user.Activate();

            await _db.Users.AddAsync(user, cancellationToken);

            // Map the user to its role via the UserRole join entity.
            var userRole = new UserRole(user, role);
            await _db.UserRoles.AddAsync(userRole, cancellationToken);

            _logger.LogInformation(
                "Seeded baseline user '{Username}' with role {Role} (Id={UserId}).",
                entry.Username, role.Name, user.Id);
        }
    }

    /// <summary>
    /// Seeds a small set of demo factories (with stable IANA timezones) so the
    /// Reporter wizard's location step has real, FK-safe targets to submit.
    /// Without these rows the frontend factory picker would fall back to
    /// placeholder UUIDs that violate the incident.factory_id foreign-key
    /// constraint and surface as HTTP 400 on submit.
    /// </summary>
    private async Task SeedFactoriesAsync(CancellationToken cancellationToken)
    {
        if (await _db.Factories.AnyAsync(cancellationToken))
        {
            _logger.LogDebug("Factories table is not empty — skipping factory seed.");
            return;
        }

        _logger.LogInformation("Factories table is empty — seeding baseline demo factories.");

        var baselines = new[]
        {
            new { Code = "DHK-01", Name = "Main Plant — Dhaka",     Timezone = "Asia/Dhaka"      },
            new { Code = "CTG-01", Name = "Plant 2 — Chittagong",   Timezone = "Asia/Dhaka"      },
            new { Code = "GZP-01", Name = "Plant 3 — Gazipur",      Timezone = "Asia/Dhaka"      },
        };

        foreach (var entry in baselines)
        {
            var factory = new Factory(entry.Code, entry.Name, entry.Timezone);
            await _db.Factories.AddAsync(factory, cancellationToken);

            _logger.LogInformation(
                "Seeded baseline factory '{Code}' (Id={FactoryId}).",
                factory.Code, factory.Id);
        }
    }

    /// <summary>
    /// Seeds a realistic set of production lines under each factory so the
    /// Reporter wizard's "Line / Section" dropdown can show real, FK-safe
    /// options instead of free-text inputs (which previously submitted
    /// non-UUID values and surfaced as HTTP 400).
    ///
    /// Two lines per factory (Cutting / Sewing / Finishing / Packing mix)
    /// keeps the cascade short while still exercising the
    /// <c>factory → line</c> link.
    /// </summary>
    private async Task SeedLinesAsync(CancellationToken cancellationToken)
    {
        if (await _db.Lines.AnyAsync(cancellationToken))
        {
            _logger.LogDebug("Lines table is not empty — skipping line seed.");
            return;
        }

        _logger.LogInformation("Lines table is empty — seeding baseline production lines.");

        var factories = await _db.Factories.ToListAsync(cancellationToken);

        // Per-factory line roster. Keys map to factory.Code, values are the
        // (Code, Name) pairs attached under that factory.
        var perFactory = new Dictionary<string, (string Code, string Name)[]>
        {
            ["DHK-01"] = new[]
            {
                ("DHK-01-L01", "Cutting Line 1"),
                ("DHK-01-L02", "Sewing Line 2"),
                ("DHK-01-L03", "Finishing Line 3"),
            },
            ["CTG-01"] = new[]
            {
                ("CTG-01-L01", "Cutting Line 1"),
                ("CTG-01-L02", "Sewing Line 1"),
            },
            ["GZP-01"] = new[]
            {
                ("GZP-01-L01", "Packing Line 1"),
                ("GZP-01-L02", "Quality Lab"),
            },
        };

        foreach (var factory in factories)
        {
            if (!perFactory.TryGetValue(factory.Code, out var lines)) continue;
            foreach (var (code, name) in lines)
            {
                var line = factory.AddLine(code, name);
                await _db.Lines.AddAsync(line, cancellationToken);

                _logger.LogInformation(
                    "Seeded baseline line '{LineCode}' under factory '{FactoryCode}' (LineId={LineId}).",
                    line.Code, factory.Code, line.Id);
            }
        }
    }

    /// <summary>
    /// Seeds a small set of machine assets per production line so the
    /// Reporter wizard's "Machine / Equipment" dropdown resolves to real
    /// Asset rows. We keep this lightweight (2-3 assets per line) because the
    /// wizard is the primary consumer; the Admin "Factories & Lines" page
    /// has its own CRUD.
    /// </summary>
    private async Task SeedAssetsAsync(CancellationToken cancellationToken)
    {
        if (await _db.Assets.AnyAsync(cancellationToken))
        {
            _logger.LogDebug("Assets table is not empty — skipping asset seed.");
            return;
        }

        _logger.LogInformation("Assets table is empty — seeding baseline machine assets.");

        var factories = await _db.Factories
            .Include(f => f.Lines)
            .ToListAsync(cancellationToken);

        // Machine count per line — kept constant so the cascade is predictable.
        var machinesPerLine = 2;

        foreach (var factory in factories)
        {
            foreach (var line in factory.Lines)
            {
                for (var i = 1; i <= machinesPerLine; i++)
                {
                    var assetCode = $"{line.Code}-M{i:00}";
                    var assetName = $"Machine {i} — {line.Name}";
                    var asset = new Asset(
                        code: assetCode,
                        name: assetName,
                        factoryId: factory.Id,
                        lineId: line.Id,
                        locationText: $"{factory.Name} · {line.Name} · Bay {i}");

                    await _db.Assets.AddAsync(asset, cancellationToken);

                    _logger.LogInformation(
                        "Seeded baseline asset '{AssetCode}' (Id={AssetId}).",
                        asset.Code, asset.Id);
                }
            }
        }
    }
}
