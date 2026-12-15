using System.ComponentModel.DataAnnotations;

namespace SurgeryManagementSystem.Shared.DTOs.Auth;

public record ForgetPasswordRequestDto
{
    [Required, EmailAddress(ErrorMessage = "Invalid email format")]
    [MaxLength(256)]
    public required string Email { get; init; }
}
