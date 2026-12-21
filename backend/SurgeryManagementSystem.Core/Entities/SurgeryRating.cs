using SurgeryManagementSystem.Core.Entities.Common;

namespace SurgeryManagementSystem.Core.Entities;

/// <summary>
/// Migrated from MongoDB Rating collection.
/// </summary>
public class SurgeryRating : IAuditableEntity
{
    public Guid Id { get; set; }
    public Guid SurgeryId { get; set; }
    public Guid ReviewerId { get; set; }
    public short Stars { get; set; }
    public string? Comment { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public Surgery Surgery { get; set; } = null!;
    public User Reviewer { get; set; } = null!;
}
