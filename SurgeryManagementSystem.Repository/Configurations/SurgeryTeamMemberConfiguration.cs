using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class SurgeryTeamMemberConfiguration : IEntityTypeConfiguration<SurgeryTeamMember>
{
    public void Configure(EntityTypeBuilder<SurgeryTeamMember> builder)
    {
        builder.ToTable("surgery_team_members");

        builder.HasKey(stm => stm.Id);
        builder.Property(stm => stm.Id)
            .HasColumnName("id")
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(stm => stm.SurgeryId).HasColumnName("surgery_id").IsRequired();
        builder.Property(stm => stm.DoctorId).HasColumnName("doctor_id").IsRequired();
        builder.Property(stm => stm.SurgicalRoleId).HasColumnName("surgical_role_id").IsRequired();

        builder.Property(stm => stm.ParticipationStatus)
            .HasColumnName("participation_status")
            .HasMaxLength(50)
            .HasConversion(new SnakeCaseEnumConverter<ParticipationStatus>())
            .HasDefaultValue(ParticipationStatus.PendingApproval)
            .IsRequired();

        builder.Property(stm => stm.Notes).HasColumnName("notes").HasMaxLength(1000);
        builder.Property(stm => stm.JoinedAt).HasColumnName("joined_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(stm => stm.Surgery)
            .WithMany(s => s.TeamMembers)
            .HasForeignKey(stm => stm.SurgeryId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(stm => stm.Doctor)
            .WithMany(u => u.SurgeryParticipations)
            .HasForeignKey(stm => stm.DoctorId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(stm => stm.SurgicalRole)
            .WithMany(sr => sr.SurgeryTeamMembers)
            .HasForeignKey(stm => stm.SurgicalRoleId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(stm => new { stm.SurgeryId, stm.DoctorId })
            .HasDatabaseName("ux_surgery_team_members_surgery_doctor")
            .IsUnique();

        builder.HasIndex(stm => new { stm.DoctorId, stm.ParticipationStatus, stm.SurgeryId })
            .HasDatabaseName("ix_surgery_team_members_doctor_status");
    }
}
