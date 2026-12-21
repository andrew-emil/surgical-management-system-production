using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class SurgeryConfiguration : IEntityTypeConfiguration<Surgery>
{
    public void Configure(EntityTypeBuilder<Surgery> builder)
    {
        builder.ToTable("surgeries", t =>
        {
            t.HasCheckConstraint("ck_surgeries_schedule_order", "scheduled_end_at > scheduled_start_at");
            t.HasCheckConstraint("ck_surgeries_slots_bounds", "total_slots >= 1 AND approved_team_count >= 0 AND approved_team_count <= total_slots");
            t.HasCheckConstraint("ck_surgeries_blood_loss_non_negative", "estimated_blood_loss_ml IS NULL OR estimated_blood_loss_ml >= 0");
            t.HasCheckConstraint("ck_surgeries_bmi_range", "patient_bmi IS NULL OR (patient_bmi >= 10 AND patient_bmi <= 100)");
            t.HasCheckConstraint("ck_surgeries_rating_bounds", "average_rating >= 0 AND average_rating <= 5 AND rating_count >= 0");
        });

        builder.HasKey(s => s.Id);
        builder.Property(s => s.Id)
            .HasColumnName("id")
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(s => s.Title).HasColumnName("title").HasMaxLength(255).IsRequired();
        builder.Property(s => s.AffiliationId).HasColumnName("affiliation_id").IsRequired();
        builder.Property(s => s.DepartmentId).HasColumnName("department_id").IsRequired();
        builder.Property(s => s.ProcedureTypeId).HasColumnName("procedure_type_id").IsRequired();
        builder.Property(s => s.LeadSurgeonId).HasColumnName("lead_surgeon_id").IsRequired();

        builder.Property(s => s.ScheduledStartAt).HasColumnName("scheduled_start_at").HasColumnType("timestamptz").IsRequired();
        builder.Property(s => s.ScheduledEndAt).HasColumnName("scheduled_end_at").HasColumnType("timestamptz").IsRequired();

        builder.Property(s => s.Status)
            .HasColumnName("status")
            .HasMaxLength(50)
            .HasConversion(new Core.Entities.Common.SnakeCaseEnumConverter<SurgeryStatus>())
            .HasDefaultValue(SurgeryStatus.Scheduled)
            .IsRequired();

        builder.Property(s => s.CptCode).HasColumnName("cpt_code").HasMaxLength(20).IsRequired();
        builder.Property(s => s.IcdCode).HasColumnName("icd_code").HasMaxLength(20).IsRequired();
        builder.Property(s => s.EstimatedBloodLossMl).HasColumnName("estimated_blood_loss_ml");
        builder.Property(s => s.BloodProductsUsed).HasColumnName("blood_products_used").HasMaxLength(500);

        builder.Property(s => s.PatientReferenceCode).HasColumnName("patient_reference_code").HasMaxLength(100);
        builder.Property(s => s.PatientBmi).HasColumnName("patient_bmi").HasPrecision(5, 2);
        builder.Property(s => s.PatientComorbidities)
            .HasColumnName("patient_comorbidities")
            .HasColumnType("text[]")
            .HasDefaultValueSql("'{}'::text[]")
            .IsRequired();
        builder.Property(s => s.PrimaryDiagnosis).HasColumnName("primary_diagnosis").HasMaxLength(1000);

        builder.Property(s => s.TotalSlots).HasColumnName("total_slots").IsRequired();
        builder.Property(s => s.ApprovedTeamCount).HasColumnName("approved_team_count").HasDefaultValue(0);
        builder.Property(s => s.OpenSlotsCount)
            .HasColumnName("open_slots_count")
            .HasComputedColumnSql("GREATEST(total_slots - approved_team_count, 0)", stored: true);

        builder.Property(s => s.AverageRating).HasColumnName("average_rating").HasPrecision(3, 2).HasDefaultValue(0m);
        builder.Property(s => s.RatingCount).HasColumnName("rating_count").HasDefaultValue(0);

        builder.Property(s => s.IsDeleted).HasColumnName("is_deleted").HasDefaultValue(false);
        builder.Property(s => s.DeletedAt).HasColumnName("deleted_at").HasColumnType("timestamptz");
        builder.Property(s => s.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(s => s.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(s => s.RowVersion).IsRowVersion();

        builder.HasOne(s => s.Affiliation)
            .WithMany(a => a.Surgeries)
            .HasForeignKey(s => s.AffiliationId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(s => s.Department)
            .WithMany(d => d.Surgeries)
            .HasForeignKey(s => s.DepartmentId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(s => s.ProcedureType)
            .WithMany(pt => pt.Surgeries)
            .HasForeignKey(s => s.ProcedureTypeId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(s => s.LeadSurgeon)
            .WithMany(u => u.LedSurgeries)
            .HasForeignKey(s => s.LeadSurgeonId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(s => s.Title)
            .HasDatabaseName("ix_surgeries_title_trgm")
            .HasMethod("gin")
            .HasOperators("gin_trgm_ops");

        builder.HasIndex(s => new { s.ScheduledStartAt, s.AffiliationId, s.DepartmentId })
            .HasDatabaseName("ix_surgeries_open_slots")
            .HasFilter("status = 'scheduled' AND approved_team_count < total_slots AND is_deleted = false");

        builder.HasIndex(s => new { s.LeadSurgeonId, s.ScheduledStartAt, s.ScheduledEndAt })
            .HasDatabaseName("ix_surgeries_lead_surgeon_schedule")
            .HasFilter("is_deleted = false");

        builder.HasIndex(s => new { s.AffiliationId, s.DepartmentId, s.ScheduledStartAt })
            .HasDatabaseName("ix_surgeries_affiliation_dept_schedule");

        builder.HasIndex(s => new { s.ProcedureTypeId, s.Status })
            .HasDatabaseName("ix_surgeries_procedure_status");

        builder.HasIndex(s => s.CptCode)
            .HasDatabaseName("ix_surgeries_cpt_code");

        builder.HasIndex(s => s.IcdCode)
            .HasDatabaseName("ix_surgeries_icd_code");

        builder.HasIndex(s => s.PatientComorbidities)
            .HasDatabaseName("ix_surgeries_patient_comorbidities_gin")
            .HasMethod("gin");
    }
}
