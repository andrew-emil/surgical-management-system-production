namespace SurgeryManagementSystem.Core.IServices;

public interface IEmailTemplateRenderer
{
    string Render(string templateName, IReadOnlyDictionary<string, string> values);

    string RenderWithLayout(
        string templateName,
        IReadOnlyDictionary<string, string> values,
        string layoutName = "Layout",
        IReadOnlyDictionary<string, string>? layoutValues = null
    );
}
