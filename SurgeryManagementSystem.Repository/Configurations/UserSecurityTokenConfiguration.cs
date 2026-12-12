using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class UserSecurityTokenConfiguration : IEntityTypeConfiguration<UserSecurityToken>
{
    public void Configure(EntityTypeBuilder<UserSecurityToken> builder)
    {
        builder.ToTable("user_security_tokens", t =>
        {
            t.HasCheckConstraint("ck_user_security_tokens_attempts", "attempt_count >= 0 AND max_attempts > 0");
            t.HasCheckConstraint("ck_user_security_tokens_expiry", "expires_at > created_at");
        });

        builder.HasKey(st => st.Id);
        builder.Property(st => st.Id)
            .HasColumnName("id")
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(st => st.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(st => st.Purpose)
            .HasColumnName("purpose")
            .HasMaxLength(50)
            .HasConversion(new SnakeCaseEnumConverter<SecurityTokenPurpose>())
            .IsRequired();

        builder.Property(st => st.TokenHash).HasColumnName("token_hash").HasMaxLength(255).IsRequired();
        builder.Property(st => st.ExpiresAt).HasColumnName("expires_at").HasColumnType("timestamptz").IsRequired();
        builder.Property(st => st.ConsumedAt).HasColumnName("consumed_at").HasColumnType("timestamptz");

        builder.Property(st => st.AttemptCount).HasColumnName("attempt_count").HasColumnType("smallint").HasDefaultValue((short)0);
        builder.Property(st => st.MaxAttempts).HasColumnName("max_attempts").HasColumnType("smallint").HasDefaultValue((short)5);
        builder.Property(st => st.CreatedByIp).HasColumnName("created_by_ip").HasColumnType("inet");
        builder.Property(st => st.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(st => st.User)
            .WithMany(u => u.SecurityTokens)
            .HasForeignKey(st => st.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(st => new { st.UserId, st.Purpose, st.ExpiresAt })
            .HasDatabaseName("ix_user_security_tokens_active_lookup")
            .HasFilter("consumed_at IS NULL");

        builder.HasIndex(st => st.TokenHash)
            .HasDatabaseName("ix_user_security_tokens_hash")
            .HasFilter("consumed_at IS NULL");
    }
}
