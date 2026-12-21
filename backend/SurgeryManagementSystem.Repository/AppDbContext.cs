using Microsoft.EntityFrameworkCore;

using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Entities.Common;

namespace SurgeryManagementSystem.Repository;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    // Identity, Auth & RBAC
    public DbSet<User> Users => Set<User>();
    public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
    public DbSet<UserSecurityToken> UserSecurityTokens => Set<UserSecurityToken>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<Permission> Permissions => Set<Permission>();
    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();

    // Organization & Catalog
    public DbSet<Affiliation> Affiliations => Set<Affiliation>();
    public DbSet<Department> Departments => Set<Department>();
    public DbSet<ProcedureType> ProcedureTypes => Set<ProcedureType>();
    public DbSet<SurgicalRole> SurgicalRoles => Set<SurgicalRole>();
    public DbSet<SurgicalEquipment> SurgicalEquipments => Set<SurgicalEquipment>();

    // Training Progression
    public DbSet<RoleTrainingRequirement> RoleTrainingRequirements => Set<RoleTrainingRequirement>();
    public DbSet<UserProcedureProgress> UserProcedureProgress => Set<UserProcedureProgress>();

    // Surgical Core, Outcomes & Collaboration
    public DbSet<Surgery> Surgeries => Set<Surgery>();
    public DbSet<SurgeryEquipmentAssignment> SurgeryEquipmentAssignments => Set<SurgeryEquipmentAssignment>();
    public DbSet<SurgeryTeamMember> SurgeryTeamMembers => Set<SurgeryTeamMember>();
    public DbSet<SurgeryTrainingCredit> SurgeryTrainingCredits => Set<SurgeryTrainingCredit>();
    public DbSet<SurgeryOutcome> SurgeryOutcomes => Set<SurgeryOutcome>();
    public DbSet<SurgeryParticipationRequest> SurgeryParticipationRequests => Set<SurgeryParticipationRequest>();
    public DbSet<SurgeryRating> SurgeryRatings => Set<SurgeryRating>();

    // Messaging & Compliance
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.HasPostgresExtension("pgcrypto");
        modelBuilder.HasPostgresExtension("citext");
        modelBuilder.HasPostgresExtension("pg_trgm");

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        ApplyAuditAndSoftDeleteRules();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        ApplyAuditAndSoftDeleteRules();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    private void ApplyAuditAndSoftDeleteRules()
    {
        var utcNow = DateTimeOffset.UtcNow;

        foreach (var entry in ChangeTracker.Entries())
        {
            if (entry.Entity is IAuditableEntity auditable)
            {
                if (entry.State == EntityState.Added)
                {
                    auditable.CreatedAt = utcNow;
                    auditable.UpdatedAt = utcNow;
                }
                else if (entry.State == EntityState.Modified)
                {
                    entry.Property(nameof(IAuditableEntity.CreatedAt)).IsModified = false;
                    auditable.UpdatedAt = utcNow;
                }
            }

            if (entry.Entity is ISoftDeletable softDeletable && entry.State == EntityState.Deleted)
            {
                entry.State = EntityState.Modified;
                softDeletable.IsDeleted = true;
                softDeletable.DeletedAt = utcNow;

                if (entry.Entity is IAuditableEntity auditableSoftDelete)
                {
                    auditableSoftDelete.UpdatedAt = utcNow;
                }
            }
        }
    }
}
