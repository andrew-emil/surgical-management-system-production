namespace SurgeryManagementSystem.Core.Authorization;

/// <summary>
/// Role names the code has to know by name rather than by permission, so the name lives in one
/// place instead of being spelled out in each service that has to recognise it.
/// </summary>
public static class RoleNames
{
    public const string Admin = "Admin";
}
