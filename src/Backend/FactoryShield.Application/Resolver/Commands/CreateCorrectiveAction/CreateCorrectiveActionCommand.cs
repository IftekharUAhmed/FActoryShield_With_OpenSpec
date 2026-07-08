using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Resolver.Commands.CreateCorrectiveAction;

/// <summary>
/// Create a Corrective and Preventive Action (CAPA) on an assigned incident
/// (PRD RES-05). Persists the CAPA and emits the matching timeline event
/// (<see cref="TimelineEventType.CorrectiveActionCreated"/>) atomically.
/// </summary>
public sealed record CreateCorrectiveActionCommand(
    string Reference,
    string Title,
    string? Description,
    Guid OwnerId,
    Severity Priority,
    DateTime? DueAtUtc,
    string? VerificationMethod,
    decimal? EstimatedCost) : IRequest<CreateCorrectiveActionResult>;

public sealed record CreateCorrectiveActionResult(
    Guid IncidentId,
    string Reference,
    Guid CorrectiveActionId,
    CapaStatus Status,
    DateTime CreatedAtUtc);