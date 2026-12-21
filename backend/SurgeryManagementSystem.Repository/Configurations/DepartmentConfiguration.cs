using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class DepartmentConfiguration : IEntityTypeConfiguration<Department>
{
    public void Configure(EntityTypeBuilder<Department> builder)
    {
        builder.ToTable("departments");

        builder.HasKey(d => d.Id);
        builder.Property(d => d.Id).HasColumnName("id").UseIdentityByDefaultColumn();

        builder.Property(d => d.AffiliationId).HasColumnName("affiliation_id").IsRequired();
        builder.Property(d => d.Name).HasColumnName("name").HasMaxLength(150).IsRequired();

        builder.Property(d => d.IsDeleted).HasColumnName("is_deleted").HasDefaultValue(false);
        builder.Property(d => d.DeletedAt).HasColumnName("deleted_at").HasColumnType("timestamptz");
        builder.Property(d => d.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(d => d.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(d => d.Affiliation)
            .WithMany(a => a.Departments)
            .HasForeignKey(d => d.AffiliationId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(d => new { d.AffiliationId, d.Name })
            .HasDatabaseName("ux_departments_affiliation_name")
            .IsUnique()
            .HasFilter("is_deleted = false");
    }
}
