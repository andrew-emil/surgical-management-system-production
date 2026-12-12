using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class SurgeryOutcomeConfiguration : IEntityTypeConfiguration<SurgeryOutcome>
{
    public void Configure(EntityTypeBuilder<SurgeryOutcome> builder)
    {
        builder.ToTable("surgery_outcomes", t => t.HasCheckConstraint("ck_surgery_outcomes_duration_positive", "surgical_time_minutes > 0"));

        builder.HasKey(so => so.SurgeryId);
        builder.Property(so => so.SurgeryId).HasColumnName("surgery_id");

        builder.Property(so => so.SurgicalTimeMinutes).HasColumnName("surgical_time_minutes").IsRequired();

        builder.Property(so => so.Outcome)
            .HasColumnName("outcome")
            .HasMaxLength(50)
            .HasConversion(new Core.Entities.Common.SnakeCaseEnumConverter<Core.Enums.SurgicalOutcome>())
            .IsRequired();

        builder.Property(so => so.DischargeStatus)
            .HasColumnName("discharge_status")
            .HasMaxLength(50)
            .HasConversion(new Core.Entities.Common.SnakeCaseEnumConverter<Core.Enums.DischargeStatus>())
            .HasDefaultValue(DischargeStatus.UnderObservation)
            .IsRequired();

        builder.Property(so => so.DischargedAt).HasColumnName("discharged_at").HasColumnType("timestamptz");

        builder.Property(so => so.Complications)
            .HasColumnName("complications")
            .HasColumnType("text[]")
            .HasDefaultValueSql("'{}'::text[]")
            .IsRequired();

        builder.Property(so => so.ComplicationNotes).HasColumnName("complication_notes").HasMaxLength(1000);
        builder.Property(so => so.CaseNotes).HasColumnName("case_notes").HasMaxLength(4000);
        builder.Property(so => so.RecordedById).HasColumnName("recorded_by_id").IsRequired();

        builder.Property(so => so.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(so => so.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(so => so.RecordedBy)
            .WithMany()
            .HasForeignKey(so => so.RecordedById)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(so => new { so.CreatedAt, so.Outcome, so.DischargeStatus })
            .HasDatabaseName("ix_surgery_outcomes_analytics");

        builder.HasIndex(so => so.Complications)
            .HasDatabaseName("ix_surgery_outcomes_complications_gin")
            .HasMethod("gin");
    }
}
