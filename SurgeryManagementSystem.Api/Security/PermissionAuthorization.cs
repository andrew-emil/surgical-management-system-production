using Microsoft.AspNetCore.Authorization;

namespace SurgeryManagementSystem.Api.Security;

public sealed class PermissionRequirement(string permission) : IAuthorizationRequirement
{
    public string Permission { get; } = permission;
}

public sealed class PermissionAuthorizationHandler : AuthorizationHandler<PermissionRequirement>
{
    public const string ClaimType = "permission";

    protected override Task HandleRequirementAsync(
        AuthorizationHandlerContext context,
        PermissionRequirement requirement
    )
    {
        if (
            context.User.HasClaim(c =>
                c.Type == ClaimType && c.Value == requirement.Permission
            )
        )
        {
            context.Succeed(requirement);
        }

        return Task.CompletedTask;
    }
}
