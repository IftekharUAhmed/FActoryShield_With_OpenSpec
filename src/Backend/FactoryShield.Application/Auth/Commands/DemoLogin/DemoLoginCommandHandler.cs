using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Auth.Commands.DemoLogin;

/// <summary>
/// Demo credential validator. Returns a mock JWT and the active persona. Password
/// is compared using a placeholder fixed value to keep the build self-contained —
/// production replaces this with the IdP integration path (PRD §15.1).
/// </summary>
public sealed class DemoLoginCommandHandler : IRequestHandler<DemoLoginCommand, DemoLoginResult>
{
    private const string DemoPassword = "demo1234"; // MVP placeholder (PRD §7 demo-login)

    private readonly IUserRepository _userRepository;
    private readonly ITokenIssuer _tokenIssuer;
    private readonly IDateTime _clock;
    private readonly ILogger<DemoLoginCommandHandler> _logger;

    public DemoLoginCommandHandler(
        IUserRepository userRepository,
        ITokenIssuer tokenIssuer,
        IDateTime clock,
        ILogger<DemoLoginCommandHandler> logger)
    {
        _userRepository = userRepository;
        _tokenIssuer = tokenIssuer;
        _clock = clock;
        _logger = logger;
    }

    public async Task<DemoLoginResult> Handle(DemoLoginCommand request, CancellationToken cancellationToken)
    {
        if (!string.Equals(request.Password, DemoPassword, StringComparison.Ordinal))
        {
            _logger.LogWarning("Demo login rejected for username {Username}: invalid password.", request.Username);
            throw new UnauthorizedAccessException("Invalid demo credentials.");
        }

        var user = await _userRepository.GetByUsernameAsync(request.Username, cancellationToken);
        if (user is null)
        {
            _logger.LogWarning("Demo login user not found: {Username}.", request.Username);
            throw new UnauthorizedAccessException("Unknown demo user.");
        }

        if (!user.IsActive)
        {
            throw new UnauthorizedAccessException("User is inactive.");
        }

        user.RecordLogin();

        var roles = user.Roles
            .Select(ur => ur.Role.Name)
            .Distinct()
            .Select(n => n.ToString())
            .ToList();

        var persona = ResolveActivePersona(roles);

        var token = _tokenIssuer.IssueToken(user.Id, user.Username ?? user.ExternalSubject ?? user.Id.ToString(), roles);

        _logger.LogInformation("Demo login succeeded for {Username} as {Persona}.", user.Username, persona);

        return new DemoLoginResult(
            AccessToken: token,
            TokenType: "Bearer",
            ExpiresInSeconds: (int)TimeSpan.FromHours(8).TotalSeconds,
            User: new DemoLoginUser(
                Id: user.Id,
                Username: user.Username ?? string.Empty,
                DisplayName: user.DisplayName ?? user.Username ?? string.Empty,
                Roles: roles,
                ActivePersona: persona));
    }

    private static string ResolveActivePersona(IReadOnlyCollection<string> roles)
    {
        // Demo personas map roughly to MVP §5 roles. Reorder here when the IdP
        // starts providing multi-role principals.
        if (roles.Contains(RoleName.MonitoringGovernance.ToString())) return "MonitoringGovernance";
        if (roles.Contains(RoleName.Approver.ToString())) return "Approver";
        if (roles.Contains(RoleName.Resolver.ToString())) return "Resolver";
        if (roles.Contains(RoleName.Administrator.ToString())) return "Administrator";
        return "Reporter";
    }
}
