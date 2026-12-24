using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Repository;

namespace SurgeryManagementSystem.Api.Seeding;

/// <summary>
/// Idempotent startup seeding: permission catalog, system/clinical role hierarchy,
/// affiliations with departments, and bootstrap admin user.
/// </summary>
public static class IdentitySeeder
{
    public const string AdminRoleName = RoleNames.Admin;

    private sealed record AffiliationSeed(
        string Name,
        InstitutionType InstitutionType,
        string Address,
        string City,
        string Country,
        string CountryCode,
        string[] Departments
    );

    private static readonly IReadOnlyList<AffiliationSeed> SeedAffiliations =
    [
        new(
            "Cairo University Hospitals (Kasr Al-Ainy)",
            InstitutionType.Hospital,
            "Al-Manial St",
            "Cairo",
            "Egypt",
            "EG",
            ["General Surgery", "Orthopedic Surgery", "Cardiothoracic Surgery", "Neurosurgery"]
        ),
        new(
            "Ain Shams University Specialized Hospital",
            InstitutionType.University,
            "El-Khalifa El-Maamoun St",
            "Cairo",
            "Egypt",
            "EG",
            ["General Surgery", "Vascular Surgery", "Plastic & Reconstructive Surgery"]
        ),
        new(
            "Alexandria Main University Hospital",
            InstitutionType.Hospital,
            "Champollion St, Al-Azarita",
            "Alexandria",
            "Egypt",
            "EG",
            ["General Surgery", "Pediatric Surgery"]
        ),
    ];

    /// <summary>
    /// The clinical catalog the create-surgery form needs. Empty on a fresh install, which left the
    /// form's Procedure Type select with nothing to offer and the form unable to submit. Seeded only
    /// when Seed:ProcedureTypes is on (Development), because a real deployment owns its own catalog.
    /// </summary>
    private static readonly IReadOnlyList<(string Name, SupervisionCategory Category, string Cpt)> SeedProcedureTypes =
    [
        ("Laparoscopic Cholecystectomy", SupervisionCategory.Supervised, "47562"),
        ("Open Inguinal Hernia Repair", SupervisionCategory.Supervised, "49505"),
        ("Laparoscopic Appendectomy", SupervisionCategory.Supervised, "44970"),
        ("Open Appendectomy", SupervisionCategory.Assistance, "44950"),
        ("Total Thyroidectomy", SupervisionCategory.Assistance, "60240"),
        ("Modified Radical Mastectomy", SupervisionCategory.Independent, "19303"),
        ("Below-Knee Amputation", SupervisionCategory.Observation, "27880"),
    ];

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

            HashSet<string> newlyAddedPermissions = await SeedPermissionsAsync(db, ct);
            Role adminRole = await SeedAdminRoleAsync(db, ct);
            await SeedRolesAsync(db, newlyAddedPermissions, ct);
            await SeedAffiliationsAndDepartmentsAsync(db, ct);
            await SeedProcedureTypesAsync(
                db,
                scope.ServiceProvider.GetRequiredService<IConfiguration>(),
                logger,
                ct
            );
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

    private static async Task SeedProcedureTypesAsync(
        AppDbContext db,
        IConfiguration configuration,
        ILogger logger,
        CancellationToken ct
    )
    {
        if (!configuration.GetValue<bool>("Seed:ProcedureTypes"))
            return;

        HashSet<string> existing = (
            await db.ProcedureTypes.Select(p => p.Name).ToListAsync(ct)
        ).ToHashSet(StringComparer.OrdinalIgnoreCase);

        int added = 0;
        foreach ((string name, SupervisionCategory category, string cpt) in SeedProcedureTypes)
        {
            if (existing.Contains(name))
                continue;

            db.ProcedureTypes.Add(
                new ProcedureType
                {
                    Name = name,
                    SupervisionCategory = category,
                    StandardCptCode = cpt,
                }
            );
            added++;
        }

        if (added == 0)
            return;

        await db.SaveChangesAsync(ct);
        logger.LogInformation("Seeded {Count} procedure types.", added);
    }

    private static async Task<HashSet<string>> SeedPermissionsAsync(
        AppDbContext db,
        CancellationToken ct
    )
    {
        HashSet<string> existing = (
            await db.Permissions.Select(p => p.Code).ToListAsync(ct)
        ).ToHashSet(StringComparer.Ordinal);

        HashSet<string> newlyAdded = new(StringComparer.Ordinal);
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
            newlyAdded.Add(definition.Code);
        }

        if (newlyAdded.Count > 0)
            await db.SaveChangesAsync(ct);

        return newlyAdded;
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

    private static async Task SeedRolesAsync(
        AppDbContext db,
        HashSet<string> newlyAddedPermissions,
        CancellationToken ct
    )
    {
        (Role consultant, bool consultantCreated) = await EnsureRoleAsync(
            db,
            "Consultant",
            "Attending consultant surgeon",
            isSystemRole: true,
            hierarchyLevel: 0,
            parentRoleId: null,
            ct
        );

        string[] defaultConsultantPermissions =
        [
            PermissionCodes.RolesManage,
            PermissionCodes.EquipmentsManage,
        ];

        List<string> targetCodes = consultantCreated
            ? [.. defaultConsultantPermissions]
            : defaultConsultantPermissions.Where(newlyAddedPermissions.Contains).ToList();

        if (targetCodes.Count > 0)
        {
            HashSet<int> grantedIds = (
                await db
                    .RolePermissions.Where(rp => rp.RoleId == consultant.Id)
                    .Select(rp => rp.PermissionId)
                    .ToListAsync(ct)
            ).ToHashSet();

            List<int> toGrant = await db
                .Permissions.Where(p => targetCodes.Contains(p.Code) && !grantedIds.Contains(p.Id))
                .Select(p => p.Id)
                .ToListAsync(ct);

            if (toGrant.Count > 0)
            {
                DateTimeOffset now = DateTimeOffset.UtcNow;
                foreach (int permissionId in toGrant)
                {
                    db.RolePermissions.Add(
                        new RolePermission
                        {
                            RoleId = consultant.Id,
                            PermissionId = permissionId,
                            GrantedAt = now,
                        }
                    );
                }

                if (!consultantCreated)
                {
                    List<User> consultants = await db
                        .Users.Where(u => u.RoleId == consultant.Id && !u.IsDeleted)
                        .ToListAsync(ct);
                    foreach (User user in consultants)
                        user.TokenVersion++;
                }

                await db.SaveChangesAsync(ct);
            }
        }

        (Role seniorResident, _) = await EnsureRoleAsync(
            db,
            "Senior Resident",
            "Senior surgical resident",
            isSystemRole: false,
            hierarchyLevel: 1,
            parentRoleId: consultant.Id,
            ct
        );

        (Role juniorResident, _) = await EnsureRoleAsync(
            db,
            "Junior Resident",
            "Junior surgical resident",
            isSystemRole: false,
            hierarchyLevel: 2,
            parentRoleId: seniorResident.Id,
            ct
        );

        _ = await EnsureRoleAsync(
            db,
            "Intern",
            "Surgical intern",
            isSystemRole: false,
            hierarchyLevel: 3,
            parentRoleId: juniorResident.Id,
            ct
        );
    }

    private static async Task<(Role Role, bool Created)> EnsureRoleAsync(
        AppDbContext db,
        string name,
        string description,
        bool isSystemRole,
        int hierarchyLevel,
        int? parentRoleId,
        CancellationToken ct
    )
    {
        Role? existing = await db.Roles.FirstOrDefaultAsync(r => r.Name == name, ct);
        if (existing is not null)
            return (existing, false);

        Role role = new()
        {
            Name = name,
            Description = description,
            IsSystemRole = isSystemRole,
            HierarchyLevel = hierarchyLevel,
            ParentRoleId = parentRoleId,
        };
        db.Roles.Add(role);
        await db.SaveChangesAsync(ct);

        return (role, true);
    }

    private static async Task SeedAffiliationsAndDepartmentsAsync(
        AppDbContext db,
        CancellationToken ct
    )
    {
        foreach (AffiliationSeed seed in SeedAffiliations)
        {
            Affiliation? affiliation = await db.Affiliations.FirstOrDefaultAsync(
                a =>
                    !a.IsDeleted
                    && a.Name == seed.Name
                    && a.City == seed.City
                    && a.Country == seed.Country,
                ct
            );

            if (affiliation is null)
            {
                affiliation = new Affiliation
                {
                    Name = seed.Name,
                    InstitutionType = seed.InstitutionType,
                    Address = seed.Address,
                    City = seed.City,
                    Country = seed.Country,
                    CountryCode = seed.CountryCode,
                    LogoUrl = null,
                };
                db.Affiliations.Add(affiliation);
                await db.SaveChangesAsync(ct);
            }

            HashSet<string> existingDepartments = (
                await db
                    .Departments.Where(d => !d.IsDeleted && d.AffiliationId == affiliation.Id)
                    .Select(d => d.Name)
                    .ToListAsync(ct)
            ).ToHashSet(StringComparer.OrdinalIgnoreCase);

            bool addedDepartments = false;
            foreach (string departmentName in seed.Departments)
            {
                if (existingDepartments.Contains(departmentName))
                    continue;

                db.Departments.Add(
                    new Department
                    {
                        AffiliationId = affiliation.Id,
                        Name = departmentName,
                    }
                );
                addedDepartments = true;
            }

            if (addedDepartments)
                await db.SaveChangesAsync(ct);
        }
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
        string email = GetConfigOrDefault(configuration["Seed:AdminEmail"], "admin@example.com").Trim();
        string password = GetConfigOrDefault(configuration["Seed:AdminPassword"], "admin.123");
        string firstName = GetConfigOrDefault(configuration["Seed:AdminFirstName"], "Andrew").Trim();
        string lastName = GetConfigOrDefault(configuration["Seed:AdminLastName"], "Emil").Trim();
        string phoneNumber = GetConfigOrDefault(configuration["Seed:AdminPhone"], "+201204936350").Trim();

        bool adminExists = await db.Users.AnyAsync(
            u => !u.IsDeleted && (u.RoleId == adminRole.Id || u.Email == email),
            ct
        );

        if (adminExists)
            return;

        db.Users.Add(
            new User
            {
                FirstName = firstName,
                LastName = lastName,
                Email = email,
                PhoneNumber = phoneNumber,
                PasswordHash = passwordService.Hash(password),
                RoleId = adminRole.Id,
                AccountStatus = AccountStatus.Active,
            }
        );

        await db.SaveChangesAsync(ct);
        logger.LogInformation("Bootstrap admin user {Email} created.", email);
    }

    private static string GetConfigOrDefault(string? value, string fallback) =>
        string.IsNullOrWhiteSpace(value) ? fallback : value;
}
