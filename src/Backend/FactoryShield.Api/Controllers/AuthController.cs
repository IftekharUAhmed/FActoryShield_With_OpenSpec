using FactoryShield.Application.Abstractions.Auth;
using FactoryShield.Application.Auth.Commands.DemoLogin;
using MediatR;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// Authentication endpoints (PRD §11 / §15.1).
/// In production, demo-login is hard-disabled — the API integrates with the
/// enterprise identity provider (OIDC / SAML). For local dev only, a JWT may
/// still be obtained through <c>POST /api/v1/auth/demo-login</c>.
/// </summary>
[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly IMediator _mediator;
    private readonly IHostEnvironment _environment;
    private readonly IOptions<AuthOptions> _authOptions;

    public AuthController(
        IMediator mediator,
        IHostEnvironment environment,
        IOptions<AuthOptions> authOptions)
    {
        _mediator = mediator;
        _environment = environment;
        _authOptions = authOptions;
    }

    /// <summary>
    /// Production hardening (PRD §15.1): demo-login MUST be 403 outside
    /// Development environments, even if misconfigured. The runtime guard
    /// here takes precedence over the configuration flag.
    /// </summary>
    [HttpPost("demo-login")]
    [ProducesResponseType(typeof(DemoLoginResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> DemoLogin(
        [FromBody] DemoLoginRequest request,
        CancellationToken cancellationToken)
    {
        if (!_environment.IsDevelopment() || !_authOptions.Value.DemoLogin.Enabled)
        {
            // §15.1 — Production must use the enterprise IdP. Demo-login is
            // denied with 403 (not 404) so that scanner noise still surfaces
            // the misconfiguration explicitly.
            return StatusCode(
                StatusCodes.Status403Forbidden,
                new
                {
                    error = "demo_login_disabled",
                    message = "Demo-login is disabled. Use the enterprise identity provider."
                });
        }

        if (request is null) return BadRequest(new { error = "Request body is required." });

        try
        {
            var result = await _mediator.Send(
                new DemoLoginCommand(request.Username, request.Password), cancellationToken);
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
    }
}

public sealed record DemoLoginRequest(string Username, string Password);