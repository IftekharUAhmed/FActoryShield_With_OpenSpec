using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Resolver.Commands.ResolveIncident;

/// <summary>
/// Resolve an assigned incident (PRD RES-07). Allowed when configured criteria
/// pass (investigation saved, CAPA not blocking).
/// </summary>
public sealed record ResolveIncidentCommand(
    string Reference,
    string? ResolutionNote) : IRequest<ResolveIncidentResult>;

public sealed record ResolveIncidentResult(
    Guid IncidentId,
    string Reference,
    IncidentStatus Status,
    Guid ResolverId,
    DateTime ResolvedAtUtc);