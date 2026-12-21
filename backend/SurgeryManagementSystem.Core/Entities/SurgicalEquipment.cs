using SurgeryManagementSystem.Core.Entities.Common;

namespace SurgeryManagementSystem.Core.Entities;

public class SurgicalEquipment : IAuditableEntity
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }

    /// <summary>
    /// Object storage URL replacing legacy bytea blob column.
    /// </summary>
    public string? PhotoUrl { get; set; }

    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public ICollection<SurgeryEquipmentAssignment> SurgeryAssignments { get; set; } = new List<SurgeryEquipmentAssignment>();
}
