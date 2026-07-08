using FactoryShield.Application.Abstractions.Persistence;
using FactoryShield.Application.Abstractions.Qr;
using FactoryShield.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;

namespace FactoryShield.Application.Qr;

/// <summary>
/// Resolve a short QR code to its underlying asset for context prefill
/// (PRD §8.1 REP-06).
/// </summary>
public sealed record ResolveQrQuery(string ShortCode) : IRequest<ResolvedAssetDto?>;

public sealed record ResolvedAssetDto(
    Guid AssetId,
    string Code,
    string Name,
    string? LocationText,
    Guid? FactoryId,
    Guid? LineId);

public sealed class ResolveQrQueryHandler : IRequestHandler<ResolveQrQuery, ResolvedAssetDto?>
{
    private readonly IQrRepository _repository;
    private readonly IDateTime _clock;

    public ResolveQrQueryHandler(IQrRepository repository, IDateTime clock)
    {
        _repository = repository;
        _clock = clock;
    }

    public async Task<ResolvedAssetDto?> Handle(ResolveQrQuery request, CancellationToken cancellationToken)
    {
        var normalized = (request.ShortCode ?? string.Empty).Trim().ToUpperInvariant();
        if (string.IsNullOrEmpty(normalized)) return null;

        var qr = await _repository.GetByShortCodeAsync(normalized, cancellationToken);
        if (qr is null || !qr.IsActive) return null;
        if (qr.ExpiresAtUtc.HasValue && qr.ExpiresAtUtc.Value < _clock.UtcNow) return null;
        if (!qr.Asset.IsActive) return null;

        return new ResolvedAssetDto(
            qr.Asset.Id,
            qr.Asset.Code,
            qr.Asset.Name,
            qr.Asset.LocationText,
            qr.Asset.FactoryId,
            qr.Asset.LineId);
    }
}

public sealed record GenerateQrLabelCommand(Guid AssetId) : IRequest<GeneratedQrLabelDto>;

public sealed record GeneratedQrLabelDto(
    Guid QrCodeId,
    Guid AssetId,
    string ShortCode,
    string ResolveUrl,
    DateTime CreatedAtUtc,
    DateTime? ExpiresAtUtc);

public sealed class GenerateQrLabelCommandHandler : IRequestHandler<GenerateQrLabelCommand, GeneratedQrLabelDto>
{
    private const int ShortCodeLength = 8;
    private const int MaxCollisions = 8;

    private readonly IQrRepository _repository;
    private readonly FactoryShield.Application.Abstractions.Common.ICurrentUserService _currentUser;
    private readonly Microsoft.Extensions.Logging.ILogger<GenerateQrLabelCommandHandler> _logger;

    public GenerateQrLabelCommandHandler(
        IQrRepository repository,
        FactoryShield.Application.Abstractions.Common.ICurrentUserService currentUser,
        Microsoft.Extensions.Logging.ILogger<GenerateQrLabelCommandHandler> logger)
    {
        _repository = repository;
        _currentUser = currentUser;
        _logger = logger;
    }

    public async Task<GeneratedQrLabelDto> Handle(GenerateQrLabelCommand request, CancellationToken cancellationToken)
    {
        var actorId = _currentUser.UserId
            ?? throw new UnauthorizedAccessException("Authenticated admin required.");

        var asset = await _repository.GetAssetByIdAsync(request.AssetId, cancellationToken)
            ?? throw new KeyNotFoundException($"Asset {request.AssetId} not found.");

        // Generate + insert + retry on unique-constraint violation. The
        // pre-check has a TOCTOU window; the DB unique index on ShortCode is
        // the authoritative guard. MaxCollisions caps the retry loop.
        for (var attempt = 0; attempt < MaxCollisions; attempt++)
        {
            var shortCode = ShortCodeGenerator.Generate(ShortCodeLength);
            var qr = new QrCode(asset.Id, shortCode);
            if (await _repository.TryAddQrCodeAsync(qr, cancellationToken))
            {
                _logger.LogInformation(
                    "Admin {ActorId} generated QR label {ShortCode} for asset {AssetId}.",
                    actorId, shortCode, asset.Id);

                return new GeneratedQrLabelDto(
                    qr.Id,
                    asset.Id,
                    qr.ShortCode,
                    ResolveUrl: $"/r/{qr.ShortCode}",
                    qr.CreatedAtUtc,
                    qr.ExpiresAtUtc);
            }
        }

        throw new InvalidOperationException(
            $"Unable to allocate a unique QR short code after {MaxCollisions} attempts.");
    }
}