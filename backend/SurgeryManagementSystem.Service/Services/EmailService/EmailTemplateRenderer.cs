using System.Collections.Concurrent;
using System.Net;
using System.Reflection;
using System.Text.RegularExpressions;
using SurgeryManagementSystem.Core.IServices;

namespace SurgeryManagementSystem.Service.Services.EmailService;

public partial class EmailTemplateRenderer : IEmailTemplateRenderer
{
    private static readonly Assembly Asm = typeof(EmailTemplateRenderer).Assembly;
    private readonly ConcurrentDictionary<string, string> _cache = new(StringComparer.OrdinalIgnoreCase);

    public string Render(string templateName, IReadOnlyDictionary<string, string> values)
    {
        var html = _cache.GetOrAdd(templateName, Load);
        return ReplacePlaceholders(html, values);
    }

    public string RenderWithLayout(
        string templateName,
        IReadOnlyDictionary<string, string> values,
        string layoutName = "Layout",
        IReadOnlyDictionary<string, string>? layoutValues = null
    )
    {
        var innerHtml = Render(templateName, values);
        var layoutHtml = _cache.GetOrAdd(layoutName, Load);

        var mergedLayoutValues = new Dictionary<string, string>(StringComparer.Ordinal)
        {
            ["AppName"] = "Surgery Management System",
            ["Year"] = DateTimeOffset.UtcNow.Year.ToString(),
            ["Title"] = "Surgery Management System",
            ["Preheader"] = string.Empty,
        };

        if (layoutValues is not null)
        {
            foreach (var kvp in layoutValues)
                mergedLayoutValues[kvp.Key] = kvp.Value;
        }

        var renderedLayout = ReplacePlaceholders(layoutHtml, mergedLayoutValues);
        return renderedLayout.Replace("{{{Body}}}", innerHtml, StringComparison.Ordinal);
    }

    private static string ReplacePlaceholders(string html, IReadOnlyDictionary<string, string> values) =>
        PlaceholderRegex()
            .Replace(html, m =>
                values.TryGetValue(m.Groups[1].Value, out var v)
                    ? WebUtility.HtmlEncode(v) // escape user input: prevents HTML injection
                    : throw new InvalidOperationException(
                        $"Missing template value: {m.Groups[1].Value}"
                    )
            );

    private static string Load(string name)
    {
        var resource = Asm.GetManifestResourceNames()
            .FirstOrDefault(r => r.EndsWith($".{name}.html", StringComparison.OrdinalIgnoreCase))
            ?? throw new FileNotFoundException($"Email template '{name}' not found");

        using var stream = Asm.GetManifestResourceStream(resource)!;
        using var reader = new StreamReader(stream);
        return reader.ReadToEnd();
    }

    [GeneratedRegex(@"(?<!\{)\{\{(\w+)\}\}(?!\})")]
    private static partial Regex PlaceholderRegex();
}
