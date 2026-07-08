using FactoryShield.Application.Abstractions.Admin;
using FactoryShield.Application.Admin.Dtos;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Admin.Lines;

public sealed record CreateLineCommand(
    Guid FactoryId,
    string Code,
    string Name,
    Guid CoSignerId) : IRequest<LineDto>;

public sealed class CreateLineCommandHandler : IRequestHandler<CreateLineCommand, LineDto>
{
    private readonly IAdminRepository _repository;
    private readonly Abstractions.Common.ICurrentUserService _currentUser;
    private readonly Abstractions.Persistence.IDateTime _clock;
    private readonly ILogger<CreateLineCommandHandler> _logger;

    public CreateLineCommandHandler(
        IAdminRepository repository,
        Abstractions.Common.ICurrentUserService currentUser,
        Abstractions.Persistence.IDateTime clock,
        ILogger<CreateLineCommandHandler> logger)
    {
        _repository = repository;
        _currentUser = currentUser;
        _clock = clock;
        _logger = logger;
    }

    public async Task<LineDto> Handle(CreateLineCommand request, CancellationToken cancellationToken)
    {
        var actorId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Authenticated admin required.");

        DualControlValidator.EnsureValid(actorId, request.CoSignerId);

        var factory = await _repository.GetFactoryByIdAsync(request.FactoryId, cancellationToken)
            ?? throw new KeyNotFoundException($"Factory {request.FactoryId} not found.");

        var line = new Domain.Entities.Line(request.FactoryId, request.Code, request.Name);
        await _repository.AddLineAsync(line, cancellationToken);

        var after = new
        {
            line.FactoryId,
            line.Code,
            line.Name,
            line.IsActive
        };

        await AuditedConfigWritePipeline.ExecuteAsync(
            repository: _repository,
            currentUser: _currentUser,
            clock: _clock,
            logger: _logger,
            entityType: "line",
            entityId: line.Id,
            action: "create",
            coSignerId: request.CoSignerId,
            beforeSnapshot: null,
            afterSnapshot: after,
            summary: $"Line {line.Code} created under factory {factory.Code}.",
            logMessage: "Line created.",
            cancellationToken: cancellationToken);

        return new LineDto(
            line.Id, line.FactoryId, line.Code, line.Name,
            line.IsActive, line.CreatedAtUtc, line.UpdatedAtUtc);
    }
}

public sealed record UpdateLineCommand(
    Guid LineId,
    string Name,
    bool IsActive,
    Guid CoSignerId) : IRequest<LineDto>;

public sealed class UpdateLineCommandHandler : IRequestHandler<UpdateLineCommand, LineDto>
{
    private readonly IAdminRepository _repository;
    private readonly Abstractions.Common.ICurrentUserService _currentUser;
    private readonly Abstractions.Persistence.IDateTime _clock;
    private readonly ILogger<UpdateLineCommandHandler> _logger;

    public UpdateLineCommandHandler(
        IAdminRepository repository,
        Abstractions.Common.ICurrentUserService currentUser,
        Abstractions.Persistence.IDateTime clock,
        ILogger<UpdateLineCommandHandler> logger)
    {
        _repository = repository;
        _currentUser = currentUser;
        _clock = clock;
        _logger = logger;
    }

    public async Task<LineDto> Handle(UpdateLineCommand request, CancellationToken cancellationToken)
    {
        var actorId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Authenticated admin required.");

        DualControlValidator.EnsureValid(actorId, request.CoSignerId);

        var line = await _repository.GetLineByIdAsync(request.LineId, cancellationToken)
            ?? throw new KeyNotFoundException($"Line {request.LineId} not found.");

        var before = new { line.Code, line.Name, line.IsActive };
        line.Update(request.Name, request.IsActive);

        var after = new { line.Code, line.Name, line.IsActive };

        await AuditedConfigWritePipeline.ExecuteAsync(
            repository: _repository,
            currentUser: _currentUser,
            clock: _clock,
            logger: _logger,
            entityType: "line",
            entityId: line.Id,
            action: "update",
            coSignerId: request.CoSignerId,
            beforeSnapshot: before,
            afterSnapshot: after,
            summary: $"Line {line.Code} updated.",
            logMessage: "Line updated.",
            cancellationToken: cancellationToken);

        return new LineDto(
            line.Id, line.FactoryId, line.Code, line.Name,
            line.IsActive, line.CreatedAtUtc, line.UpdatedAtUtc);
    }
}

public sealed record ListLinesQuery(Guid? FactoryId, bool IncludeInactive) : IRequest<IReadOnlyList<LineDto>>;

public sealed class ListLinesQueryHandler : IRequestHandler<ListLinesQuery, IReadOnlyList<LineDto>>
{
    private readonly IAdminRepository _repository;

    public ListLinesQueryHandler(IAdminRepository repository) => _repository = repository;

    public async Task<IReadOnlyList<LineDto>> Handle(ListLinesQuery request, CancellationToken cancellationToken)
    {
        var lines = await _repository.ListLinesAsync(request.FactoryId, request.IncludeInactive, cancellationToken);
        return lines
            .Select(l => new LineDto(
                l.Id, l.FactoryId, l.Code, l.Name, l.IsActive,
                l.CreatedAtUtc, l.UpdatedAtUtc))
            .ToList();
    }
}