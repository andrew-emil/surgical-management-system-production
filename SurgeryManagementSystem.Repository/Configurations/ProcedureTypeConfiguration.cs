using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class ProcedureTypeConfiguration : IEntityTypeConfiguration<ProcedureType>
{
    public void Configure(EntityTypeBuilder<ProcedureType> builder)
    {
        builder.ToTable("procedure_types");

        builder.HasKey(pt => pt.Id);
        builder.Property(pt => pt.Id).HasColumnName("id").UseIdentityByDefaultColumn();

        builder.Property(pt => pt.Name).HasColumnName("name").HasMaxLength(200).IsRequired();
        builder.Property(pt => pt.SupervisionCategory)
            .HasColumnName("supervision_category")
            .HasMaxLength(50)
            .HasConversion(new SnakeCaseEnumConverter<SupervisionCategory>())
            .IsRequired();

        builder.Property(pt => pt.StandardCptCode).HasColumnName("standard_cpt_code").HasMaxLength(20);
        builder.Property(pt => pt.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(pt => pt.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasIndex(pt => new { pt.Name, pt.SupervisionCategory })
            .HasDatabaseName("ux_procedure_types_name_category")
            .IsUnique();

        builder.HasIndex(pt => pt.StandardCptCode)
            .HasDatabaseName("ix_procedure_types_cpt");
    }
}
