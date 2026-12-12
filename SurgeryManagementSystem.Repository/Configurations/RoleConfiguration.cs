using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class RoleConfiguration : IEntityTypeConfiguration<Role>
{
    public void Configure(EntityTypeBuilder<Role> builder)
    {
        builder.ToTable("roles", t =>
        {
            t.HasCheckConstraint("ck_roles_no_self_parent", "parent_role_id IS NULL OR id <> parent_role_id");
            t.HasCheckConstraint("ck_roles_hierarchy_level_non_negative", "hierarchy_level >= 0");
        });

        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).HasColumnName("id").UseIdentityByDefaultColumn();

        builder.Property(r => r.Name).HasColumnName("name").HasColumnType("citext").IsRequired();
        builder.Property(r => r.Description).HasColumnName("description").HasMaxLength(500);
        builder.Property(r => r.ParentRoleId).HasColumnName("parent_role_id");
        builder.Property(r => r.HierarchyLevel).HasColumnName("hierarchy_level").HasDefaultValue(0);
        builder.Property(r => r.IsSystemRole).HasColumnName("is_system_role").HasDefaultValue(false);

        builder.Property(r => r.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(r => r.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(r => r.ParentRole)
            .WithMany(r => r.ChildRoles)
            .HasForeignKey(r => r.ParentRoleId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(r => r.Name)
            .HasDatabaseName("ux_roles_name")
            .IsUnique();

        builder.HasIndex(r => r.ParentRoleId)
            .HasDatabaseName("ix_roles_parent_role_id");
    }
}
