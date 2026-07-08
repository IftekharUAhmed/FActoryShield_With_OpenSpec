using System.Security.Cryptography;

namespace FactoryShield.Application.Qr;

/// <summary>
/// Cryptographically random short-code generator for QR labels.
/// Uses <see cref="RandomNumberGenerator.GetString(ReadOnlySpan{char}, int)"/>
/// (available in .NET 8+) which avoids modulo bias entirely.
/// </summary>
public static class ShortCodeGenerator
{
    // URL-safe alphabet (no 0/O/1/I/L confusion).
    private const string Alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public static string Generate(int length)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(length);
        return RandomNumberGenerator.GetString(Alphabet, length);
    }
}