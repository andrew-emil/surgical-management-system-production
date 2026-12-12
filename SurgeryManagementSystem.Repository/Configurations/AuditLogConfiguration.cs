using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class AuditLogConfiguration : IEntityTypeConfiguration<AuditLog>
{
    public void Configure(EntityTypeBuilder<AuditLog> builder)
    {
        builder.ToTable("audit_logs");

        builder.HasKey(al => al.Id);
        builder.Property(al => al.Id).HasColumnName("id").UseIdentityAlwaysColumn();

        builder.Property(al => al.ActorUserId).HasColumnName("actor_user_id");
        builder.Property(al => al.ActorEmailSnapshot).HasColumnName("actor_email_snapshot").HasMaxLength(254);
        builder.Property(al => al.ActorRoleSnapshot).HasColumnName("actor_role_snapshot").HasMaxLength(100);

        builder.Property(al => al.Action)
            .HasColumnName("action")
            .HasMaxLength(50)
            .HasConversion(new SnakeCaseEnumConverter<AuditAction>())
            .IsRequired();

        builder.Property(al => al.EntityName).HasColumnName("entity_name").HasMaxLength(100).IsRequired();
        builder.Property(al => al.EntityId).HasColumnName("entity_id").HasMaxLength(64);

        builder.Property(al => al.OldValues).HasColumnName("old_values").HasColumnType("jsonb");
        builder.Property(al => al.NewValues).HasColumnName("new_values").HasColumnType("jsonb");

        builder.Property(al => al.IpAddress).HasColumnName("ip_address").HasColumnType("inet");
        builder.Property(al => al.UserAgent).HasColumnName("user_agent").HasMaxLength(512);
        builder.Property(al => al.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(al => al.ActorUser)
            .WithMany()
            .HasForeignKey(al => al.ActorUserId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(al => new { al.Action, al.CreatedAt })
            .HasDatabaseName("ix_audit_logs_action_created");

        builder.HasIndex(al => new { al.EntityName, al.EntityId, al.CreatedAt })
            .HasDatabaseName("ix_audit_logs_entity_lookup");

        builder.HasIndex(al => new { al.ActorUserId, al.CreatedAt })
            .HasDatabaseName("ix_audit_logs_actor_created")
            .HasFilter("actor_user_id IS NOT NULL");

        builder.HasIndex(al => al.CreatedAt)
            .HasDatabaseName("ix_audit_logs_created_brin")
            .HasMethod("brin");
    }
}
