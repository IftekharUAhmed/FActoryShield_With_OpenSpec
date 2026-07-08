using FactoryShield.Application.Auth.Commands.DemoLogin;
using MediatR;
using Microsoft.AspNetCore.Mvc;

namespace FactoryShield.Api.Controllers;

/// <summary>
/// POST /api/v1/auth/demo-login — Demo credential validation (PRD §7, §15.1).
/// Production replaces this with the enterprise IdP, and demo-login should be
/// 403 outside Development environments (enforced at runtime in Program.cs).
/// All API surfaces are versioned under /api/v1 (PRD §11).
/// </summary>
[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly IMediator _mediator;

    public AuthController(IMediator mediator) => _mediator = mediator;

    [HttpPost("demo-login")]
    [ProducesResponseType(typeof(DemoLoginResult), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<IActionResult> DemoLogin(
        [FromBody] DemoLoginRequest request,
        CancellationToken cancellationToken)
    {
        if (request is null) return BadRequest(new { error = "Request body is required." });

        try
        {
            var result = await _mediator.Send(new DemoLoginCommand(request.Username, request.Password), cancellationToken);
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { error = ex.Message });
        }
    }
}

public sealed record DemoLoginRequest(string Username, string Password);
