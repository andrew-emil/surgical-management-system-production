using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class RoleTrainingRequirementConfiguration : IEntityTypeConfiguration<RoleTrainingRequirement>
{
    public void Configure(EntityTypeBuilder<RoleTrainingRequirement> builder)
    {
        builder.ToTable("role_training_requirements", t =>t.HasCheckConstraint("ck_role_training_requirements_count_positive", "required_count > 0"));

        builder.HasKey(rtr => rtr.Id);
        builder.Property(rtr => rtr.Id).HasColumnName("id").UseIdentityByDefaultColumn();

        builder.Property(rtr => rtr.RoleId).HasColumnName("role_id").IsRequired();
        builder.Property(rtr => rtr.ProcedureTypeId).HasColumnName("procedure_type_id").IsRequired();
        builder.Property(rtr => rtr.MinimumSurgicalRoleId).HasColumnName("minimum_surgical_role_id");
        builder.Property(rtr => rtr.RequiredCount).HasColumnName("required_count").IsRequired();

        builder.Property(rtr => rtr.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(rtr => rtr.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(rtr => rtr.Role)
            .WithMany(r => r.TrainingRequirements)
            .HasForeignKey(rtr => rtr.RoleId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(rtr => rtr.ProcedureType)
            .WithMany(pt => pt.RoleTrainingRequirements)
            .HasForeignKey(rtr => rtr.ProcedureTypeId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(rtr => rtr.MinimumSurgicalRole)
            .WithMany()
            .HasForeignKey(rtr => rtr.MinimumSurgicalRoleId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(rtr => new { rtr.RoleId, rtr.ProcedureTypeId })
            .HasDatabaseName("ux_role_training_requirements_role_procedure")
            .IsUnique();
    }
}
