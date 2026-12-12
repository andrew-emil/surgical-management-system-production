using System.ComponentModel.DataAnnotations;

namespace SurgeryManagementSystem.Shared.DTOs.Auth;

public record UserRegistrationDto
{
    [Required(ErrorMessage = "First name is required")]
    [MaxLength(50, ErrorMessage = "First name cannot exceed 50 characters")]
    [RegularExpression("^[a-zA-Z]+$", ErrorMessage = "First name can only contain letters")]
    public required string FirstName { get; init; }

    [Required(ErrorMessage = "Last name is required")]
    [MaxLength(50, ErrorMessage = "Last name cannot exceed 50 characters")]
    [RegularExpression("^[a-zA-Z]+$", ErrorMessage = "Last name can only contain letters")]
    public required string LastName { get; init; }

    [Required, EmailAddress(ErrorMessage = "Invalid email format")]
    [MaxLength(256)]
    public required string Email { get; init; }

    [Required]
    [RegularExpression(@"^\+?\d{8,15}$",
        ErrorMessage = "Phone number must be between 8-15 digits including country code")]
    public required string PhoneNumber { get; init; }

    [Required]
    [StringLength(50, MinimumLength = 8,
        ErrorMessage = "Password must be between 8 and 50 characters")]
    [RegularExpression(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).+$",
        ErrorMessage = "Password must contain at least one uppercase letter, one lowercase letter, one digit, and one special character")]
    public required string Password { get; init; }

    [Required] public int? RoleId { get; init; }
    [Required] public int? DepartmentId { get; init; }
    [Required] public int? AffiliationId { get; init; }
}
