using FactoryShield.Domain.Entities;
using FactoryShield.Domain.Enums;
using MediatR;

namespace FactoryShield.Application.Incidents.Commands.UploadEvidence;

/// <summary>
/// Uploads an evidence file for an incident (PRD REP-03 / RES-06).
/// Handlers push the stream into object storage via
/// <see cref="Abstractions.Storage.IFileStorageService"/> and only persist
/// metadata + storage key in PostgreSQL (PRD §17 — Evidence).
/// </summary>
public sealed record UploadEvidenceCommand(
    string IncidentReference,
    string FileName,
    string ContentType,
    long SizeBytes,
    string ContentHashSha256,
    Stream Content,
    EvidenceVisibility Visibility = EvidenceVisibility.Standard,
    string? IdempotencyKey = null) : IRequest<UploadEvidenceResult>;

public sealed record UploadEvidenceResult(
    Guid EvidenceId,
    string StorageKey,
    string Bucket,
    long SizeBytes,
    string ContentHashSha256,
    EvidenceUploadStatus UploadStatus);
