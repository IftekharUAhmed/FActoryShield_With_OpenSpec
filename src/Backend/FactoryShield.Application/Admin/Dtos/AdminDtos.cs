using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.Admin.Dtos;

public sealed record FactoryDto(
    Guid Id,
    string Code,
    string Name,
    string? Timezone,
    bool IsActive,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc);

public sealed record LineDto(
    Guid Id,
    Guid FactoryId,
    string Code,
    string Name,
    bool IsActive,
    DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc);

public sealed record UserSummaryDto(
    Guid Id,
    string? Username,
    string? Email,
    string? DisplayName,
    bool IsActive,
    IReadOnlyCollection<string> Roles);

public sealed record RoleDto(
    Guid Id,
    string Name,
    string? Description);