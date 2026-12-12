using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class RefreshTokenConfiguration : IEntityTypeConfiguration<RefreshToken>
{
    public void Configure(EntityTypeBuilder<RefreshToken> builder)
    {
        builder.ToTable("refresh_tokens", t => t.HasCheckConstraint("ck_refresh_tokens_expiry_order", "expires_at > created_at"));

        builder.HasKey(rt => rt.Id);
        builder.Property(rt => rt.Id)
            .HasColumnName("id")
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(rt => rt.UserId).HasColumnName("user_id").IsRequired();
        builder.Property(rt => rt.TokenHash).HasColumnName("token_hash").HasMaxLength(128).IsRequired();
        builder.Property(rt => rt.TokenFamilyId).HasColumnName("token_family_id").IsRequired();
        builder.Property(rt => rt.ReplacedByTokenId).HasColumnName("replaced_by_token_id");
        builder.Property(rt => rt.JwtId).HasColumnName("jwt_id").HasMaxLength(64);

        builder.Property(rt => rt.ExpiresAt).HasColumnName("expires_at").HasColumnType("timestamptz").IsRequired();
        builder.Property(rt => rt.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");
        builder.Property(rt => rt.CreatedByIp).HasColumnName("created_by_ip").HasColumnType("inet");
        builder.Property(rt => rt.UserAgent).HasColumnName("user_agent").HasMaxLength(512);
        builder.Property(rt => rt.DeviceName).HasColumnName("device_name").HasMaxLength(200);

        builder.Property(rt => rt.RevokedAt).HasColumnName("revoked_at").HasColumnType("timestamptz");
        builder.Property(rt => rt.RevokedByIp).HasColumnName("revoked_by_ip").HasColumnType("inet");
        builder.Property(rt => rt.RevocationReason)
            .HasColumnName("revocation_reason")
            .HasMaxLength(50)
            .HasConversion(new SnakeCaseEnumConverter<RefreshTokenRevocationReason>());

        builder.Ignore(rt => rt.IsExpired);
        builder.Ignore(rt => rt.IsRevoked);
        builder.Ignore(rt => rt.IsActive);

        builder.HasOne(rt => rt.User)
            .WithMany(u => u.RefreshTokens)
            .HasForeignKey(rt => rt.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(rt => rt.ReplacedByToken)
            .WithMany()
            .HasForeignKey(rt => rt.ReplacedByTokenId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasIndex(rt => rt.TokenHash)
            .HasDatabaseName("ux_refresh_tokens_token_hash")
            .IsUnique();

        builder.HasIndex(rt => new { rt.UserId, rt.ExpiresAt })
            .HasDatabaseName("ix_refresh_tokens_user_active")
            .HasFilter("revoked_at IS NULL");

        builder.HasIndex(rt => rt.TokenFamilyId)
            .HasDatabaseName("ix_refresh_tokens_family_id");

        builder.HasIndex(rt => rt.ExpiresAt)
            .HasDatabaseName("ix_refresh_tokens_expires_at");
    }
}
