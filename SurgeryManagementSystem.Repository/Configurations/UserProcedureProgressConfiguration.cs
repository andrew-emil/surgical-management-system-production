using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class UserProcedureProgressConfiguration : IEntityTypeConfiguration<UserProcedureProgress>
{
    public void Configure(EntityTypeBuilder<UserProcedureProgress> builder)
    {
        builder.ToTable("user_procedure_progress", t =>
        {
            t.HasCheckConstraint("ck_user_procedure_progress_non_negative", "completed_count >= 0");
        });

        builder.HasKey(upp => upp.Id);
        builder.Property(upp => upp.Id).HasColumnName("id").UseIdentityByDefaultColumn();

        builder.Property(upp => upp.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(upp => upp.ProcedureTypeId).HasColumnName("procedure_type_id").IsRequired();
        builder.Property(upp => upp.CompletedCount).HasColumnName("completed_count").HasDefaultValue(0);
        builder.Property(upp => upp.LastCompletedAt).HasColumnName("last_completed_at").HasColumnType("timestamptz");

        builder.Property(upp => upp.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(upp => upp.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(upp => upp.User)
            .WithMany(u => u.ProcedureProgress)
            .HasForeignKey(upp => upp.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(upp => upp.ProcedureType)
            .WithMany(pt => pt.UserProgressRecords)
            .HasForeignKey(upp => upp.ProcedureTypeId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(upp => new { upp.UserId, upp.ProcedureTypeId })
            .HasDatabaseName("ux_user_procedure_progress_user_procedure")
            .IsUnique();
    }
}
