using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Auth.Commands.DemoLogin;
using FactoryShield.Domain.Enums;
using FactoryShield.Tests.TestData.Factories;
using FluentAssertions;
using Microsoft.Extensions.Logging;
using Moq;
using Xunit;

namespace FactoryShield.Tests.Unit.Application;

/// <summary>
/// Handler-level unit tests: mock the persistence/token abstractions, exercise the
/// MediatR handler in isolation. Covers the demo-login MVP auth path (PRD §7, §15.1)
/// which is the entry point for the SEC-1 RBAC risk area.
/// </summary>
public sealed class DemoLoginCommandHandlerTests
{
    private readonly Mock<IUserRepository> _userRepository = new();
    private readonly Mock<ITokenIssuer> _tokenIssuer = new();
    private readonly Mock<IDateTime> _clock = new();
    private readonly DemoLoginCommandHandler _handler;

    public DemoLoginCommandHandlerTests()
    {
        _clock.Setup(c => c.UtcNow).Returns(new DateTime(2026, 7, 8, 0, 0, 0, DateTimeKind.Utc));
        _handler = new DemoLoginCommandHandler(
            _userRepository.Object,
            _tokenIssuer.Object,
            _clock.Object,
            Mock.Of<ILogger<DemoLoginCommandHandler>>());
    }

    [Fact]
    public async Task Handle_returns_token_and_resolves_persona_for_valid_credentials()
    {
        var user = UserFactory.Create(username: "approver1").WithRoles(RoleName.Approver);
        _userRepository.Setup(r => r.GetByUsernameAsync("approver1", It.IsAny<CancellationToken>()))
            .ReturnsAsync(user);
        _tokenIssuer.Setup(t => t.IssueToken(user.Id, It.IsAny<string>(), It.IsAny<IEnumerable<string>>(), null))
            .Returns("fake-jwt");

        var result = await _handler.Handle(new DemoLoginCommand("approver1", "demo1234"), CancellationToken.None);

        result.AccessToken.Should().Be("fake-jwt");
        result.TokenType.Should().Be("Bearer");
        result.User.Id.Should().Be(user.Id);
        result.User.ActivePersona.Should().Be("Approver");
    }

    [Fact]
    public async Task Handle_throws_Unauthorized_for_wrong_password()
    {
        var act = () => _handler.Handle(new DemoLoginCommand("anyone", "wrong-password"), CancellationToken.None);

        await act.Should().ThrowAsync<UnauthorizedAccessException>();
        _userRepository.Verify(r => r.GetByUsernameAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Handle_throws_Unauthorized_for_unknown_username()
    {
        _userRepository.Setup(r => r.GetByUsernameAsync("ghost", It.IsAny<CancellationToken>()))
            .ReturnsAsync((FactoryShield.Domain.Entities.AppUser?)null);

        var act = () => _handler.Handle(new DemoLoginCommand("ghost", "demo1234"), CancellationToken.None);

        await act.Should().ThrowAsync<UnauthorizedAccessException>().WithMessage("Unknown demo user.");
    }

    [Fact]
    public async Task Handle_throws_Unauthorized_for_inactive_user()
    {
        var user = UserFactory.Create(username: "inactive1", isActive: false);
        _userRepository.Setup(r => r.GetByUsernameAsync("inactive1", It.IsAny<CancellationToken>()))
            .ReturnsAsync(user);

        var act = () => _handler.Handle(new DemoLoginCommand("inactive1", "demo1234"), CancellationToken.None);

        await act.Should().ThrowAsync<UnauthorizedAccessException>().WithMessage("User is inactive.");
    }

    [Fact]
    public async Task Handle_defaults_to_Reporter_persona_when_user_has_no_elevated_roles()
    {
        var user = UserFactory.Create(username: "reporter1");
        _userRepository.Setup(r => r.GetByUsernameAsync("reporter1", It.IsAny<CancellationToken>()))
            .ReturnsAsync(user);
        _tokenIssuer.Setup(t => t.IssueToken(user.Id, It.IsAny<string>(), It.IsAny<IEnumerable<string>>(), null))
            .Returns("fake-jwt");

        var result = await _handler.Handle(new DemoLoginCommand("reporter1", "demo1234"), CancellationToken.None);

        result.User.ActivePersona.Should().Be("Reporter");
    }
}
