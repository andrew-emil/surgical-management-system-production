using SurgeryManagementSystem.Core.Entities.Common;

namespace SurgeryManagementSystem.Core.Entities;

public class Department : IAuditableEntity, ISoftDeletable
{
    public int Id { get; set; }
    public int AffiliationId { get; set; }
    public string Name { get; set; } = string.Empty;

    public bool IsDeleted { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public Affiliation Affiliation { get; set; } = null!;
    public ICollection<User> Users { get; set; } = new List<User>();
    public ICollection<Surgery> Surgeries { get; set; } = new List<Surgery>();
}
