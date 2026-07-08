using System.Text.Json;

namespace FactoryShield.Application.Admin;

/// <summary>
/// Tiny JSON snapshot helper for config_audit_log before/after values
/// (PRD §15.4 audit rows must include previous value, new value).
/// </summary>
public static class AuditSnapshotWriter
{
    private static readonly JsonSerializerOptions Options = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        WriteIndented = false,
        DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
    };

    public static string? Serialize(object? value) =>
        value is null ? null : JsonSerializer.Serialize(value, Options);
}