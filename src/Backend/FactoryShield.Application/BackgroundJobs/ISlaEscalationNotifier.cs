using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;

namespace FactoryShield.Application.BackgroundJobs;

/// <summary>
/// Decouples the SLA worker from the notification subsystem so the worker
/// does not take a direct dependency on SignalR / email providers. The
/// Infrastructure layer implements this with the real delivery pipeline.
/// </summary>
public interface ISlaEscalationNotifier
{
    Task SlaStageChangedAsync(
        Incident incident,
        SlaStage previous,
        SlaStage next,
        CancellationToken cancellationToken = default);

    Task AutoEscalateAsync(
        Incident incident,
        CancellationToken cancellationToken = default);
}
