using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Service.Services.EmailService;

public class EmailService(EmailSettings settings) : IEmailService
{
    public async Task SendAsync(
        string to,
        string subject,
        string htmlBody,
        CancellationToken ct = default
    )
    {
        var message = new MimeMessage();
        message.From.Add(new MailboxAddress(settings.FromName, settings.FromEmail));
        message.To.Add(MailboxAddress.Parse(to));
        message.Subject = subject;
        message.Body = new BodyBuilder { HtmlBody = htmlBody }.ToMessageBody();

        await using var client = new SmtpClient();
        await client.ConnectAsync(settings.Server, settings.Port, SecureSocketOptions.StartTls, ct);
        await client.AuthenticateAsync(settings.Login, settings.ApiKey, ct); // username = login, password = SMTP key
        await client.SendAsync(message, ct);
        await client.DisconnectAsync(true, ct);
    }
}
