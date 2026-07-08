using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Application.Admin.Dtos;
using FactoryShield.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Admin.Factories;

public sealed record CreateFactoryCommand(
    string Code,
    string Name,
    string? Timezone,
    Guid CoSignerId) : IRequest<FactoryDto>;

public sealed class CreateFactoryCommandHandler : IRequestHandler<CreateFactoryCommand, FactoryDto>
{
    private readonly IAdminRepository _repository;
    private readonly Abstractions.Common.ICurrentUserService _currentUser;
    private readonly Abstractions.Persistence.IDateTime _clock;
    private readonly ILogger<CreateFactoryCommandHandler> _logger;

    public CreateFactoryCommandHandler(
        IAdminRepository repository,
        Abstractions.Common.ICurrentUserService currentUser,
        Abstractions.Persistence.IDateTime clock,
        ILogger<CreateFactoryCommandHandler> logger)
    {
        _repository = repository;
        _currentUser = currentUser;
        _clock = clock;
        _logger = logger;
    }

    public async Task<FactoryDto> Handle(CreateFactoryCommand request, CancellationToken cancellationToken)
    {
        var actorId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Authenticated admin required.");

        // Co-signer is enforced inside the pipeline below; pre-check here so we
        // fail fast on the obvious dual-control violation before allocating.
        DualControlValidator.EnsureValid(actorId, request.CoSignerId);

        var factory = new Factory(request.Code, request.Name, request.Timezone);
        await _repository.AddFactoryAsync(factory, cancellationToken);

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
            action: "create",
            coSignerId: request.CoSignerId,
            beforeSnapshot: null,
            afterSnapshot: after,
            summary: $"Factory {factory.Code} created.",
            logMessage: "Factory created.",
            cancellationToken: cancellationToken);

        return new FactoryDto(
            factory.Id, factory.Code, factory.Name, factory.Timezone,
            factory.IsActive, factory.CreatedAtUtc, factory.UpdatedAtUtc);
    }
}