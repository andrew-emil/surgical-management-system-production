using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Repository;

namespace SurgeryManagementSystem.Api.Seeding;

/// <summary>
/// Idempotent startup seeding: permission catalog, the system "Admin" role (always holds every
/// permission) and an optional bootstrap admin user driven by the "Seed" configuration section.
/// </summary>
public static class IdentitySeeder
{
    public const string AdminRoleName = "Admin";

    public static async Task SeedAsync(IServiceProvider services, CancellationToken ct = default)
    {
        await using AsyncServiceScope scope = services.CreateAsyncScope();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("IdentitySeeder");
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        try
        {
            if (!await db.Database.CanConnectAsync(ct))
            {
                logger.LogWarning("Identity seeding skipped: database is not reachable.");
                return;
            }

            if ((await db.Database.GetPendingMigrationsAsync(ct)).Any())
            {
                logger.LogWarning("Identity seeding skipped: there are pending migrations.");
                return;
            }

            await SeedPermissionsAsync(db, ct);
            Role adminRole = await SeedAdminRoleAsync(db, ct);
            await SeedAdminUserAsync(
                db,
                scope.ServiceProvider.GetRequiredService<IConfiguration>(),
                scope.ServiceProvider.GetRequiredService<IPasswordService>(),
                adminRole,
                logger,
                ct
            );
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "Identity seeding failed.");
        }
    }

    private static async Task SeedPermissionsAsync(AppDbContext db, CancellationToken ct)
    {
        HashSet<string> existing = (
            await db.Permissions.Select(p => p.Code).ToListAsync(ct)
        ).ToHashSet();

        foreach (PermissionDefinition definition in PermissionCodes.All)
        {
            if (existing.Contains(definition.Code))
                continue;

            db.Permissions.Add(
                new Permission
                {
                    Code = definition.Code,
                    DisplayName = definition.DisplayName,
                    Module = definition.Module,
                }
            );
        }

        await db.SaveChangesAsync(ct);
    }

    private static async Task<Role> SeedAdminRoleAsync(AppDbContext db, CancellationToken ct)
    {
        Role? role = await db
            .Roles.Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.Name == AdminRoleName, ct);

        if (role is null)
        {
            role = new Role
            {
                Name = AdminRoleName,
                Description = "System administrator",
                IsSystemRole = true,
                HierarchyLevel = 0,
            };
            db.Roles.Add(role);
            await db.SaveChangesAsync(ct);
        }

        HashSet<int> granted = role.RolePermissions.Select(rp => rp.PermissionId).ToHashSet();
        List<int> missing = await db
            .Permissions.Where(p => !granted.Contains(p.Id))
            .Select(p => p.Id)
            .ToListAsync(ct);

        if (missing.Count > 0)
        {
            DateTimeOffset now = DateTimeOffset.UtcNow;
            foreach (int permissionId in missing)
            {
                db.RolePermissions.Add(
                    new RolePermission
                    {
                        RoleId = role.Id,
                        PermissionId = permissionId,
                        GrantedAt = now,
                    }
                );
            }

            // Active admins must pick up the new permissions on their next token.
            List<User> admins = await db
                .Users.Where(u => u.RoleId == role.Id && !u.IsDeleted)
                .ToListAsync(ct);
            foreach (User admin in admins)
                admin.TokenVersion++;

            await db.SaveChangesAsync(ct);
        }

        return role;
    }

    private static async Task SeedAdminUserAsync(
        AppDbContext db,
        IConfiguration configuration,
        IPasswordService passwordService,
        Role adminRole,
        ILogger logger,
        CancellationToken ct
    )
    {
        string? email = configuration["Seed:AdminEmail"];
        string? password = configuration["Seed:AdminPassword"];
        if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
            return;

        if (await db.Users.AnyAsync(u => u.Email == email, ct))
            return;

        db.Users.Add(
            new User
            {
                FirstName = configuration["Seed:AdminFirstName"] ?? "System",
                LastName = configuration["Seed:AdminLastName"] ?? "Admin",
                Email = email.Trim(),
                PhoneNumber = configuration["Seed:AdminPhone"] ?? "+10000000000",
                PasswordHash = passwordService.Hash(password),
                RoleId = adminRole.Id,
                AccountStatus = AccountStatus.Active,
            }
        );

        await db.SaveChangesAsync(ct);
        logger.LogInformation("Bootstrap admin user {Email} created.", email);
    }
}
