using Microsoft.Extensions.Logging;
using SurgeryManagementSystem.Core.Events;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Service.Events.Handlers;

public sealed class PasswordResetEmailHandler(
    IEmailTemplateRenderer templateRenderer,
    IEmailService emailService,
    EmailSettings emailSettings,
    ILogger<PasswordResetEmailHandler> logger
) : IEventHandler<PasswordResetRequestedEvent>
{
    public async Task HandleAsync(PasswordResetRequestedEvent @event, CancellationToken ct = default)
    {
        string resetUrl =
            $"{emailSettings.FrontendBaseUrl}/reset-password?token={Uri.EscapeDataString(@event.ResetToken)}&email={Uri.EscapeDataString(@event.Email)}";

        string htmlBody = templateRenderer.RenderWithLayout(
            "PasswordReset",
            new Dictionary<string, string>
            {
                ["FirstName"] = @event.FirstName,
                ["ResetUrl"] = resetUrl,
                ["ExpirationMinutes"] = @event.ExpirationMinutes.ToString(),
            },
            layoutName: "Layout",
            layoutValues: new Dictionary<string, string>
            {
                ["Title"] = "Reset Your Password",
                ["Preheader"] = $"Reset your password within {@event.ExpirationMinutes} minutes.",
            }
        );

        await emailService.SendAsync(@event.Email, "Reset Your Password", htmlBody, ct);

        logger.LogInformation("Dispatched password reset email for user {UserId}", @event.UserId);
    }
}
