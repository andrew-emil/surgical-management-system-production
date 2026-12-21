using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class SurgeryEquipmentAssignmentConfiguration : IEntityTypeConfiguration<SurgeryEquipmentAssignment>
{
    public void Configure(EntityTypeBuilder<SurgeryEquipmentAssignment> builder)
    {
        builder.ToTable("surgery_equipment_assignments", t =>
        {
            t.HasCheckConstraint("ck_surgery_equipment_quantity_positive", "quantity > 0");
        });

        builder.HasKey(sea => new { sea.SurgeryId, sea.SurgicalEquipmentId });
        builder.Property(sea => sea.SurgeryId).HasColumnName("surgery_id");
        builder.Property(sea => sea.SurgicalEquipmentId).HasColumnName("surgical_equipment_id");
        builder.Property(sea => sea.Quantity).HasColumnName("quantity").HasDefaultValue(1);

        builder.HasOne(sea => sea.Surgery)
            .WithMany(s => s.EquipmentAssignments)
            .HasForeignKey(sea => sea.SurgeryId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(sea => sea.SurgicalEquipment)
            .WithMany(se => se.SurgeryAssignments)
            .HasForeignKey(sea => sea.SurgicalEquipmentId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(sea => sea.SurgicalEquipmentId)
            .HasDatabaseName("ix_surgery_equipment_assignments_equipment_id");
    }
}
