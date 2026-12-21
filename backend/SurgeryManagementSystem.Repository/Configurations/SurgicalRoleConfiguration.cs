using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class SurgicalRoleConfiguration : IEntityTypeConfiguration<SurgicalRole>
{
    public void Configure(EntityTypeBuilder<SurgicalRole> builder)
    {
        builder.ToTable("surgical_roles");

        builder.HasKey(sr => sr.Id);
        builder.Property(sr => sr.Id).HasColumnName("id").UseIdentityByDefaultColumn();

        builder.Property(sr => sr.Name).HasColumnName("name").HasColumnType("citext").IsRequired();
        builder.Property(sr => sr.Description).HasColumnName("description").HasMaxLength(500);
        builder.Property(sr => sr.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(sr => sr.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasIndex(sr => sr.Name)
            .HasDatabaseName("ux_surgical_roles_name")
            .IsUnique();
    }
}
