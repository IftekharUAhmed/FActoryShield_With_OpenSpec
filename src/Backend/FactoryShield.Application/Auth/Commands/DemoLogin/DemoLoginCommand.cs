using MediatR;

namespace FactoryShield.Application.Auth.Commands.DemoLogin;

/// <summary>
/// Demo credential login (PRD §7 — Auth Endpoints, MVP baseline).
/// Production replaces this with OIDC / SAML (PRD §15.1); demo-login must be
/// disabled outside the Development environment.
/// </summary>
public sealed record DemoLoginCommand(string Username, string Password) : IRequest<DemoLoginResult>;

public sealed record DemoLoginResult(
    string AccessToken,
    string TokenType,
    int ExpiresInSeconds,
    DemoLoginUser User);

public sealed record DemoLoginUser(
    Guid Id,
    string Username,
    string DisplayName,
    IReadOnlyList<string> Roles,
    string ActivePersona);
