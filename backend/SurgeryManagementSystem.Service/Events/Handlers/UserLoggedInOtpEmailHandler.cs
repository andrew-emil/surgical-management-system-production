using Microsoft.Extensions.Logging;
using SurgeryManagementSystem.Core.Events;
using SurgeryManagementSystem.Core.IServices;

namespace SurgeryManagementSystem.Service.Events.Handlers;

public sealed class UserLoggedInOtpEmailHandler(
    IEmailTemplateRenderer templateRenderer,
    IEmailService emailService,
    ILogger<UserLoggedInOtpEmailHandler> logger
) : IEventHandler<UserLoggedInEvent>
{
    public async Task HandleAsync(UserLoggedInEvent @event, CancellationToken ct = default)
    {
        string htmlBody = templateRenderer.RenderWithLayout(
            "OtpVerification",
            new Dictionary<string, string>
            {
                ["FirstName"] = @event.FirstName,
                ["OtpCode"] = @event.OtpCode,
                ["ExpirationMinutes"] = @event.ExpirationMinutes.ToString(),
            },
            layoutName: "Layout",
            layoutValues: new Dictionary<string, string>
            {
                ["Title"] = "Login Verification Code",
                ["Preheader"] =
                    $"Your verification code is {@event.OtpCode} (expires in {@event.ExpirationMinutes} minutes).",
            }
        );

        await emailService.SendAsync(@event.Email, "Your Login Verification Code", htmlBody, ct);

        logger.LogInformation("Dispatched login OTP email for user {UserId}", @event.UserId);
    }
}
