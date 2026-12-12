using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("users", t =>
        {
            t.HasCheckConstraint("ck_users_failed_attempts_non_negative", "failed_login_attempts >= 0");
            t.HasCheckConstraint("ck_users_verified_procedures_non_negative", "total_verified_procedures >= 0");
            t.HasCheckConstraint("ck_users_avg_rating_range", "average_performance_rating >= 0 AND average_performance_rating <= 5");
        });

        builder.HasKey(u => u.Id);
        builder.Property(u => u.Id)
            .HasColumnName("id")
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(u => u.FirstName).HasColumnName("first_name").HasMaxLength(50).IsRequired();
        builder.Property(u => u.LastName).HasColumnName("last_name").HasMaxLength(50).IsRequired();
        builder.Property(u => u.Email).HasColumnName("email").HasColumnType("citext").IsRequired();
        builder.Property(u => u.PhoneNumber).HasColumnName("phone_number").HasMaxLength(20).IsRequired();
        builder.Property(u => u.PasswordHash).HasColumnName("password_hash").HasMaxLength(255).IsRequired();
        builder.Property(u => u.AvatarUrl).HasColumnName("avatar_url").HasMaxLength(500);

        builder.Property(u => u.RoleId).HasColumnName("role_id");
        builder.Property(u => u.AffiliationId).HasColumnName("affiliation_id");
        builder.Property(u => u.DepartmentId).HasColumnName("department_id");

        builder.Property(u => u.AccountStatus)
            .HasColumnName("account_status")
            .HasMaxLength(50)
            .HasConversion(new SnakeCaseEnumConverter<AccountStatus>())
            .HasDefaultValue(AccountStatus.Pending)
            .IsRequired();

        builder.Property(u => u.RejectionReason).HasColumnName("rejection_reason").HasMaxLength(500);
        builder.Property(u => u.LastLoginAt).HasColumnName("last_login_at").HasColumnType("timestamptz");
        builder.Property(u => u.FailedLoginAttempts).HasColumnName("failed_login_attempts").HasDefaultValue(0);
        builder.Property(u => u.LockoutEndAt).HasColumnName("lockout_end_at").HasColumnType("timestamptz");
        builder.Property(u => u.TokenVersion).HasColumnName("token_version").HasDefaultValue(0);

        builder.Property(u => u.TotalVerifiedProcedures).HasColumnName("total_verified_procedures").HasDefaultValue(0);
        builder.Property(u => u.AveragePerformanceRating)
            .HasColumnName("average_performance_rating")
            .HasPrecision(3, 2)
            .HasDefaultValue(0m);

        builder.Property(u => u.IsDeleted).HasColumnName("is_deleted").HasDefaultValue(false);
        builder.Property(u => u.DeletedAt).HasColumnName("deleted_at").HasColumnType("timestamptz");
        builder.Property(u => u.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(u => u.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(u => u.RowVersion).IsRowVersion();

        builder.HasOne(u => u.Role)
            .WithMany(r => r.Users)
            .HasForeignKey(u => u.RoleId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(u => u.Affiliation)
            .WithMany(a => a.Users)
            .HasForeignKey(u => u.AffiliationId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(u => u.Department)
            .WithMany(d => d.Users)
            .HasForeignKey(u => u.DepartmentId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(u => u.Email)
            .HasDatabaseName("ux_users_email")
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasIndex(u => u.PhoneNumber)
            .HasDatabaseName("ux_users_phone_number")
            .IsUnique()
            .HasFilter("is_deleted = false");

        builder.HasIndex(u => u.CreatedAt)
            .HasDatabaseName("ix_users_pending_created")
            .HasFilter("account_status = 'pending' AND is_deleted = false");

        builder.HasIndex(u => new { u.AffiliationId, u.RoleId, u.TotalVerifiedProcedures })
            .HasDatabaseName("ix_users_staff_recommendation")
            .HasFilter("account_status = 'active' AND is_deleted = false");

        builder.HasIndex(u => u.DepartmentId)
            .HasDatabaseName("ix_users_department_id");
    }
}
