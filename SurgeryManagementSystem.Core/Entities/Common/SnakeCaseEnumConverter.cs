using System.Text;

using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace SurgeryManagementSystem.Core.Entities.Common;

/// <summary>
/// Converts C# PascalCase enum values to lowercase snake_case strings for PostgreSQL varchar columns.
/// </summary>
public sealed class SnakeCaseEnumConverter<TEnum> : ValueConverter<TEnum, string>
    where TEnum : struct, Enum
{
    public SnakeCaseEnumConverter()
        : base(
            v => ToSnakeCase(v.ToString()),
            v => FromSnakeCase(v))
    {
    }

    public static string ToSnakeCase(string value)
    {
        if (string.IsNullOrEmpty(value))
            return value;

        var sb = new StringBuilder(value.Length + 4);
        for (int i = 0; i < value.Length; i++)
        {
            char c = value[i];
            if (char.IsUpper(c))
            {
                if (i > 0)
                    sb.Append('_');
                sb.Append(char.ToLowerInvariant(c));
            }
            else
            {
                sb.Append(c);
            }
        }
        return sb.ToString();
    }

    private static TEnum FromSnakeCase(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            throw new ArgumentException($"Cannot convert empty string to {typeof(TEnum).Name}.", nameof(value));

        var sb = new StringBuilder(value.Length);
        bool capitalizeNext = true;
        foreach (char c in value)
        {
            if (c == '_' || c == ' ' || c == '-')
            {
                capitalizeNext = true;
                continue;
            }

            sb.Append(capitalizeNext ? char.ToUpperInvariant(c) : c);
            capitalizeNext = false;
        }

        if (Enum.TryParse<TEnum>(sb.ToString(), ignoreCase: true, out var result))
            return result;

        throw new InvalidOperationException($"Unknown {typeof(TEnum).Name} value '{value}'.");
    }
}
