using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Security.Claims;
using System.Text.Json;

using Microsoft.AspNetCore.Http;

using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Audit;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.IServices;

namespace SurgeryManagementSystem.Service.Services.AuditServices;

/// <summary>
/// Fills the actor and request fields from the request that is running, then stages the row on the
/// caller's unit of work. Nothing here reads request bodies or headers the caller did not hand over,
/// and the state payloads are whatever the caller chose to pass.
/// </summary>
public class AuditWriter(IUnitOfWork unitOfWork, IHttpContextAccessor httpContextAccessor)
    : IAuditWriter
{
    /// <summary>Keeps a large before/after payload from turning one row into a megabyte.</summary>
    private const int MaxPayloadLength = 4000;

    public async Task WriteAsync(AuditEntry entry, CancellationToken ct = default) =>
        await StageAsync(entry, ct);

    public async Task WriteNowAsync(AuditEntry entry, CancellationToken ct = default)
    {
        await StageAsync(entry, ct);
        await unitOfWork.CompleteAsync();
    }

    private async Task StageAsync(AuditEntry entry, CancellationToken ct)
    {
        HttpContext? context = httpContextAccessor.HttpContext;
        ClaimsPrincipal? principal = context?.User;

        Guid? actorUserId =
            entry.ActorUserId
            ?? ReadGuid(principal?.FindFirstValue(ClaimTypes.NameIdentifier))
            ?? ReadGuid(principal?.FindFirstValue(JwtRegisteredClaimNames.Sub));

        string? actorEmail =
            entry.ActorEmail
            ?? principal?.FindFirstValue(JwtRegisteredClaimNames.Email)
            ?? principal?.FindFirstValue(ClaimTypes.Email);

        string? actorRole =
            entry.ActorRole
            ?? principal?.FindFirstValue(ClaimTypes.Role)
            ?? principal?.FindFirstValue("role");

        var auditLog = new AuditLog
        {
            ActorUserId = actorUserId,
            ActorEmailSnapshot = Truncate(actorEmail, 254),
            ActorRoleSnapshot = Truncate(actorRole, 100),
            Action = entry.Action,
            EntityName = Truncate(entry.EntityName, 100) ?? string.Empty,
            EntityId = Truncate(entry.EntityId, 64),
            OldValues = Serialise(entry.OldValues),
            NewValues = Serialise(entry.NewValues),
            IpAddress = ResolveIpAddress(context),
            UserAgent = Truncate(context?.Request.Headers.UserAgent.ToString(), 512),
            CreatedAt = DateTimeOffset.UtcNow,
        };

        await unitOfWork.Repository<AuditLog>().AddAsync(auditLog);
    }

    private static IPAddress? ResolveIpAddress(HttpContext? context)
    {
        IPAddress? address = context?.Connection.RemoteIpAddress;
        if (address is null)
            return null;

        // A dual-mode socket reports an IPv4 caller as ::ffff:a.b.c.d; store the address as seen.
        return address.IsIPv4MappedToIPv6 ? address.MapToIPv4() : address;
    }

    private static Guid? ReadGuid(string? raw) =>
        Guid.TryParse(raw, out Guid parsed) ? parsed : null;

    private static string? Serialise(object? value)
    {
        if (value is null)
            return null;

        string json = JsonSerializer.Serialize(value);
        return Truncate(json, MaxPayloadLength);
    }

    private static string? Truncate(string? value, int maxLength)
    {
        if (string.IsNullOrWhiteSpace(value))
            return null;

        return value.Length <= maxLength ? value : value[..maxLength];
    }
}
