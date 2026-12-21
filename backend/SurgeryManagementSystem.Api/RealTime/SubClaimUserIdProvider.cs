using System.Security.Claims;
using Microsoft.AspNetCore.SignalR;

namespace SurgeryManagementSystem.Api.RealTime;

public sealed class SubClaimUserIdProvider : IUserIdProvider
{
    public string? GetUserId(HubConnectionContext connection) =>
        connection.User?.FindFirstValue("sub")
        ?? connection.User?.FindFirstValue(ClaimTypes.NameIdentifier);
}
