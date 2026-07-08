using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Application.Admin.Dtos;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Admin.Factories;

public sealed record UpdateFactoryCommand(
    Guid FactoryId,
    string Name,
    string? Timezone,
    bool IsActive,
    Guid CoSignerId) : IRequest<FactoryDto>;

public sealed class UpdateFactoryCommandHandler : IRequestHandler<UpdateFactoryCommand, FactoryDto>
{
    private readonly IAdminRepository _repository;
    private readonly Abstractions.Common.ICurrentUserService _currentUser;
    private readonly Abstractions.Persistence.IDateTime _clock;
    private readonly ILogger<UpdateFactoryCommandHandler> _logger;

    public UpdateFactoryCommandHandler(
        IAdminRepository repository,
        Abstractions.Common.ICurrentUserService currentUser,
        Abstractions.Persistence.IDateTime clock,
        ILogger<UpdateFactoryCommandHandler> logger)
    {
        _repository = repository;
        _currentUser = currentUser;
        _clock = clock;
        _logger = logger;
    }

    public async Task<FactoryDto> Handle(UpdateFactoryCommand request, CancellationToken cancellationToken)
    {
        var actorId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Authenticated admin required.");

        DualControlValidator.EnsureValid(actorId, request.CoSignerId);

        var factory = await _repository.GetFactoryByIdAsync(request.FactoryId, cancellationToken)
            ?? throw new KeyNotFoundException($"Factory {request.FactoryId} not found.");

        var before = new
        {
            factory.Code,
            factory.Name,
            factory.Timezone,
            factory.IsActive
        };

        factory.Update(request.Name, request.Timezone, request.IsActive);

        var after = new
        {
            factory.Code,
            factory.Name,
            factory.Timezone,
            factory.IsActive
        };

        await AuditedConfigWritePipeline.ExecuteAsync(
            repository: _repository,
            currentUser: _currentUser,
            clock: _clock,
            logger: _logger,
            entityType: "factory",
            entityId: factory.Id,
            action: "update",
            coSignerId: request.CoSignerId,
            beforeSnapshot: before,
            afterSnapshot: after,
            summary: $"Factory {factory.Code} updated.",
            logMessage: "Factory updated.",
            cancellationToken: cancellationToken);

        return new FactoryDto(
            factory.Id, factory.Code, factory.Name, factory.Timezone,
            factory.IsActive, factory.CreatedAtUtc, factory.UpdatedAtUtc);
    }
}

public sealed record ListFactoriesQuery(bool IncludeInactive) : IRequest<IReadOnlyList<FactoryDto>>;

public sealed class ListFactoriesQueryHandler : IRequestHandler<ListFactoriesQuery, IReadOnlyList<FactoryDto>>
{
    private readonly IAdminRepository _repository;

    public ListFactoriesQueryHandler(IAdminRepository repository) => _repository = repository;

    public async Task<IReadOnlyList<FactoryDto>> Handle(ListFactoriesQuery request, CancellationToken cancellationToken)
    {
        var factories = await _repository.ListFactoriesAsync(request.IncludeInactive, cancellationToken);
        return factories
            .Select(f => new FactoryDto(
                f.Id, f.Code, f.Name, f.Timezone, f.IsActive,
                f.CreatedAtUtc, f.UpdatedAtUtc))
            .ToList();
    }
}