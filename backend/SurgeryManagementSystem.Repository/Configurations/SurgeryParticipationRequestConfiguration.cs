using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class SurgeryParticipationRequestConfiguration : IEntityTypeConfiguration<SurgeryParticipationRequest>
{
    public void Configure(EntityTypeBuilder<SurgeryParticipationRequest> builder)
    {
        builder.ToTable("surgery_participation_requests", t => t.HasCheckConstraint("ck_surgery_participation_requests_distinct_users", "trainee_id <> consultant_id"));

        builder.HasKey(spr => spr.Id);
        builder.Property(spr => spr.Id)
            .HasColumnName("id")
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(spr => spr.SurgeryId).HasColumnName("surgery_id").IsRequired();
        builder.Property(spr => spr.TraineeId).HasColumnName("trainee_id").IsRequired();
        builder.Property(spr => spr.ConsultantId).HasColumnName("consultant_id").IsRequired();
        builder.Property(spr => spr.RequestedSurgicalRoleId).HasColumnName("requested_surgical_role_id").IsRequired();

        builder.Property(spr => spr.Status)
            .HasColumnName("status")
            .HasMaxLength(50)
            .HasConversion(new Core.Entities.Common.SnakeCaseEnumConverter<Core.Enums.ParticipationRequestStatus>())
            .HasDefaultValue(ParticipationRequestStatus.Pending)
            .IsRequired();

        builder.Property(spr => spr.ApplicantNotes).HasColumnName("applicant_notes").HasMaxLength(1000);
        builder.Property(spr => spr.RejectionReason).HasColumnName("rejection_reason").HasMaxLength(500);
        builder.Property(spr => spr.ReviewedAt).HasColumnName("reviewed_at").HasColumnType("timestamptz");

        builder.Property(spr => spr.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(spr => spr.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(spr => spr.Surgery)
            .WithMany(s => s.ParticipationRequests)
            .HasForeignKey(spr => spr.SurgeryId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(spr => spr.Trainee)
            .WithMany(u => u.SubmittedParticipationRequests)
            .HasForeignKey(spr => spr.TraineeId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(spr => spr.Consultant)
            .WithMany(u => u.AssignedParticipationRequests)
            .HasForeignKey(spr => spr.ConsultantId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(spr => spr.RequestedSurgicalRole)
            .WithMany(sr => sr.ParticipationRequests)
            .HasForeignKey(spr => spr.RequestedSurgicalRoleId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(spr => new { spr.SurgeryId, spr.TraineeId })
            .HasDatabaseName("ux_surgery_participation_requests_active")
            .IsUnique()
            .HasFilter("status IN ('pending', 'approved')");

        builder.HasIndex(spr => new { spr.ConsultantId, spr.Status, spr.CreatedAt })
            .HasDatabaseName("ix_surgery_participation_requests_consultant");

        builder.HasIndex(spr => new { spr.TraineeId, spr.Status, spr.CreatedAt })
            .HasDatabaseName("ix_surgery_participation_requests_trainee");
    }
}
