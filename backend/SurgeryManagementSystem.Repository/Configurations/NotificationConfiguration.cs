using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Repository.Configurations;

public sealed class NotificationConfiguration : IEntityTypeConfiguration<Notification>
{
    public void Configure(EntityTypeBuilder<Notification> builder)
    {
        builder.ToTable("notifications");

        builder.HasKey(n => n.Id);
        builder.Property(n => n.Id)
            .HasColumnName("id")
            .HasDefaultValueSql("gen_random_uuid()");

        builder.Property(n => n.RecipientUserId).HasColumnName("recipient_user_id").IsRequired();
        builder.Property(n => n.Type)
            .HasColumnName("type")
            .HasMaxLength(50)
            .HasConversion(new SnakeCaseEnumConverter<NotificationType>())
            .IsRequired();

        builder.Property(n => n.Title).HasColumnName("title").HasMaxLength(200).IsRequired();
        builder.Property(n => n.Message).HasColumnName("message").HasMaxLength(2000).IsRequired();
        builder.Property(n => n.ReferenceEntityType).HasColumnName("reference_entity_type").HasMaxLength(50);
        builder.Property(n => n.ReferenceEntityId).HasColumnName("reference_entity_id");

        builder.Property(n => n.IsRead).HasColumnName("is_read").HasDefaultValue(false);
        builder.Property(n => n.ReadAt).HasColumnName("read_at").HasColumnType("timestamptz");
        builder.Property(n => n.CreatedAt).HasColumnName("created_at").HasColumnType("timestamptz").HasDefaultValueSql("now()");

        builder.HasOne(n => n.RecipientUser)
            .WithMany(u => u.Notifications)
            .HasForeignKey(n => n.RecipientUserId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(n => new { n.RecipientUserId, n.CreatedAt }, "ix_notifications_recipient_unread")
            .HasFilter("is_read = false");

        builder.HasIndex(n => new { n.RecipientUserId, n.CreatedAt }, "ix_notifications_recipient_created");
    }
}
