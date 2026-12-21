using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace SurgeryManagementSystem.Api.RealTime;

[Authorize]
public sealed class NotificationHub : Hub;
