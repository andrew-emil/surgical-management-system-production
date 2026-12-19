using SurgeryManagementSystem.Core.Entities.Common;
using SurgeryManagementSystem.Core.Enums;

namespace SurgeryManagementSystem.Core.Entities;


public class Affiliation : IAuditableEntity, ISoftDeletable
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public InstitutionType InstitutionType { get; set; } = InstitutionType.Hospital;
    public string Address { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public string? CountryCode { get; set; }

    /// <summary>
    /// Local server storage URL (e.g. /uploads/affiliations/...) managed by LocalImageStorage.
    /// </summary>
    public string? LogoUrl { get; set; }

    public bool IsDeleted { get; set; }
    public DateTimeOffset? DeletedAt { get; set; }
    public DateTimeOffset CreatedAt { get; set; }
    public DateTimeOffset UpdatedAt { get; set; }

    // Navigations
    public ICollection<Department> Departments { get; set; } = new List<Department>();
    public ICollection<User> Users { get; set; } = new List<User>();
    public ICollection<Surgery> Surgeries { get; set; } = new List<Surgery>();
}
