namespace SurgeryManagementSystem.Core.Entities;

public class SurgeryEquipmentAssignment
{
    public Guid SurgeryId { get; set; }
    public int SurgicalEquipmentId { get; set; }
    public int Quantity { get; set; } = 1;

    // Navigations
    public Surgery Surgery { get; set; } = null!;
    public SurgicalEquipment SurgicalEquipment { get; set; } = null!;
}
