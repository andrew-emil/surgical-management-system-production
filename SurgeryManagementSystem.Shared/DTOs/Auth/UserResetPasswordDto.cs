using System.ComponentModel.DataAnnotations;

namespace SurgeryManagementSystem.Shared.DTOs.Auth;

public record UserResetPasswordDto
{
    [Required, EmailAddress(ErrorMessage = "Invalid email format")]
    [MaxLength(256)]
    public required string Email { get; init; }

    [Required]
    [StringLength(50, MinimumLength = 8,
        ErrorMessage = "Password must be between 8 and 50 characters")]
    [RegularExpression(@"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&]).+$",
        ErrorMessage = "Password must contain at least one uppercase letter, one lowercase letter, one digit, and one special character")]
    public required string NewPassword { get; init; }

    [Required] public required string Token { get; init; }
}
