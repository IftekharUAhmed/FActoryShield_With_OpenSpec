using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Application.Admin.Dtos;
using FactoryShield.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Admin.Users;

public sealed record DeactivateUserCommand(Guid UserId, Guid CoSignerId) : IRequest<UserSummaryDto>;

public sealed class DeactivateUserCommandHandler : IRequestHandler<DeactivateUserCommand, UserSummaryDto>
{
    private readonly IAdminRepository _repository;
    private readonly Abstractions.Common.ICurrentUserService _currentUser;
    private readonly Abstractions.Persistence.IDateTime _clock;
    private readonly ILogger<DeactivateUserCommandHandler> _logger;

    public DeactivateUserCommandHandler(
        IAdminRepository repository,
        Abstractions.Common.ICurrentUserService currentUser,
        Abstractions.Persistence.IDateTime clock,
        ILogger<DeactivateUserCommandHandler> logger)
    {
        _repository = repository;
        _currentUser = currentUser;
        _clock = clock;
        _logger = logger;
    }

    public async Task<UserSummaryDto> Handle(DeactivateUserCommand request, CancellationToken cancellationToken)
    {
        var actorId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Authenticated admin required.");

        DualControlValidator.EnsureValid(actorId, request.CoSignerId);

        var user = await _repository.GetUserByIdAsync(request.UserId, cancellationToken)
            ?? throw new KeyNotFoundException($"User {request.UserId} not found.");

        var before = new { user.IsActive };
        user.Deactivate();
        var after = new { user.IsActive };

        await AuditedConfigWritePipeline.ExecuteAsync(
            repository: _repository,
            currentUser: _currentUser,
            clock: _clock,
            logger: _logger,
            entityType: "user",
            entityId: user.Id,
            action: "deactivate",
            coSignerId: request.CoSignerId,
            beforeSnapshot: before,
            afterSnapshot: after,
            summary: $"User {user.Username ?? user.Id.ToString()} deactivated.",
            logMessage: "User deactivated.",
            cancellationToken: cancellationToken);

        return new UserSummaryDto(
            user.Id, user.Username, user.Email, user.DisplayName, user.IsActive,
            user.Roles.Select(ur => ur.Role.Name.ToString()).Distinct().ToArray());
    }
}