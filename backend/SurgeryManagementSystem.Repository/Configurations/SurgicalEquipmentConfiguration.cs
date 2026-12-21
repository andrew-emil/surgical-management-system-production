using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class SurgicalEquipmentConfiguration : IEntityTypeConfiguration<SurgicalEquipment>
{
    public void Configure(EntityTypeBuilder<SurgicalEquipment> builder)
    {
        builder.ToTable("surgical_equipments");

        builder.HasKey(se => se.Id);
        builder.Property(se => se.Id).HasColumnName("id").UseIdentityByDefaultColumn();

        builder.Property(se => se.Name).HasColumnName("name").HasColumnType("citext").IsRequired();
        builder.Property(se => se.Description).HasColumnName("description").HasMaxLength(500);
        builder.Property(se => se.PhotoUrl).HasColumnName("photo_url").HasMaxLength(500);
        builder.Property(se => se.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(se => se.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasIndex(se => se.Name)
            .HasDatabaseName("ux_surgical_equipments_name")
            .IsUnique();
    }
}
