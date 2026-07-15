using System.Reflection;
using Bogus;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;

namespace FactoryShield.Tests.TestData.Factories;

/// <summary>
/// Builds <see cref="AppUser"/> instances with sensible, unique-by-default data.
/// Pass explicit overrides for the fields a given test actually cares about —
/// everything else is generated so parallel test runs never collide on
/// username/email (see data-factories.md: factories with overrides, never
/// hardcoded test data).
/// </summary>
public static class UserFactory
{
    private static readonly Faker Faker = new();

    public static AppUser Create(
        string? username = null,
        string? email = null,
        string? displayName = null,
        Guid? primaryFactoryId = null,
        bool isActive = true)
    {
        var user = new AppUser(
            externalSubject: null,
            username: username ?? Faker.Internet.UserName(),
            email: email ?? Faker.Internet.Email(),
            displayName: displayName ?? Faker.Person.FullName,
            primaryFactoryId: primaryFactoryId);

        if (!isActive) user.Deactivate();

        return user;
    }

    /// <summary>
    /// Attaches roles to an in-memory <see cref="AppUser"/> for handler unit tests.
    /// AppUser.Roles is populated by EF Core's navigation fixup in production (via
    /// the private `_roles` backing field), so pure in-memory tests need this
    /// reflection-based shim to exercise role-dependent handler logic without a DB.
    /// </summary>
    public static AppUser WithRoles(this AppUser user, params RoleName[] roleNames)
    {
        var rolesField = typeof(AppUser).GetField("_roles", BindingFlags.NonPublic | BindingFlags.Instance)
            ?? throw new InvalidOperationException("AppUser._roles backing field not found — has the entity shape changed?");

        var roles = (List<UserRole>)rolesField.GetValue(user)!;

        foreach (var roleName in roleNames)
        {
            var role = new Role(roleName);
            roles.Add(new UserRole(user, role));
        }

        return user;
    }
}
