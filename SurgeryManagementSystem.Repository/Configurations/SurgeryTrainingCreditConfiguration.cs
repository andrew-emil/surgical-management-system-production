using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class SurgeryTrainingCreditConfiguration : IEntityTypeConfiguration<SurgeryTrainingCredit>
{
    public void Configure(EntityTypeBuilder<SurgeryTrainingCredit> builder)
    {
        builder.ToTable("surgery_training_credits");

        builder.HasKey(stc => stc.Id);
        builder.Property(stc => stc.Id)
            .HasColumnName("id")
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(stc => stc.SurgeryId).HasColumnName("surgery_id").IsRequired();
        builder.Property(stc => stc.TraineeId).HasColumnName("trainee_id").IsRequired();
        builder.Property(stc => stc.ProcedureTypeId).HasColumnName("procedure_type_id").IsRequired();
        builder.Property(stc => stc.AcademicRoleId).HasColumnName("academic_role_id").IsRequired();
        builder.Property(stc => stc.SurgicalRoleId).HasColumnName("surgical_role_id").IsRequired();

        builder.Property(stc => stc.IsVerified).HasColumnName("is_verified").HasDefaultValue(false);
        builder.Property(stc => stc.VerifiedById).HasColumnName("verified_by_id");
        builder.Property(stc => stc.VerifiedAt).HasColumnName("verified_at").HasColumnType("timestamptz");
        builder.Property(stc => stc.RevokedAt).HasColumnName("revoked_at").HasColumnType("timestamptz");
        builder.Property(stc => stc.RevocationReason).HasColumnName("revocation_reason").HasMaxLength(500);
        builder.Property(stc => stc.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(stc => stc.Surgery)
            .WithMany(s => s.TrainingCredits)
            .HasForeignKey(stc => stc.SurgeryId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(stc => stc.Trainee)
            .WithMany(u => u.TrainingCredits)
            .HasForeignKey(stc => stc.TraineeId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(stc => stc.ProcedureType)
            .WithMany(pt => pt.TrainingCredits)
            .HasForeignKey(stc => stc.ProcedureTypeId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(stc => stc.AcademicRole)
            .WithMany()
            .HasForeignKey(stc => stc.AcademicRoleId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(stc => stc.SurgicalRole)
            .WithMany()
            .HasForeignKey(stc => stc.SurgicalRoleId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(stc => stc.VerifiedBy)
            .WithMany()
            .HasForeignKey(stc => stc.VerifiedById)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(stc => new { stc.SurgeryId, stc.TraineeId })
            .HasDatabaseName("ux_surgery_training_credits_surgery_trainee")
            .IsUnique();

        builder.HasIndex(stc => new { stc.TraineeId, stc.ProcedureTypeId, stc.AcademicRoleId })
            .HasDatabaseName("ix_surgery_training_credits_trainee_verified")
            .HasFilter("is_verified = true AND revoked_at IS NULL");
    }
}
