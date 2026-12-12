using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class SurgeryRatingConfiguration : IEntityTypeConfiguration<SurgeryRating>
{
    public void Configure(EntityTypeBuilder<SurgeryRating> builder)
    {
        builder.ToTable("surgery_ratings", t => t.HasCheckConstraint("ck_surgery_ratings_stars_range", "stars >= 1 AND stars <= 5"));

        builder.HasKey(sr => sr.Id);
        builder.Property(sr => sr.Id)
            .HasColumnName("id")
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(sr => sr.SurgeryId).HasColumnName("surgery_id").IsRequired();
        builder.Property(sr => sr.ReviewerId).HasColumnName("reviewer_id").IsRequired();
        builder.Property(sr => sr.Stars).HasColumnName("stars").HasColumnType("smallint").IsRequired();
        builder.Property(sr => sr.Comment).HasColumnName("comment").HasMaxLength(2000);

        builder.Property(sr => sr.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(sr => sr.UpdatedAt).HasColumnName("updated_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(sr => sr.Surgery)
            .WithMany(s => s.Ratings)
            .HasForeignKey(sr => sr.SurgeryId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(sr => sr.Reviewer)
            .WithMany(u => u.SurgeryRatings)
            .HasForeignKey(sr => sr.ReviewerId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(sr => new { sr.SurgeryId, sr.ReviewerId })
            .HasDatabaseName("ux_surgery_ratings_surgery_reviewer")
            .IsUnique();

        builder.HasIndex(sr => new { sr.SurgeryId, sr.CreatedAt })
            .HasDatabaseName("ix_surgery_ratings_surgery_created");
    }
}
