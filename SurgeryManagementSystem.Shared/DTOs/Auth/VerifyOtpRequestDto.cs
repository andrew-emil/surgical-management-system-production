using System.ComponentModel.DataAnnotations;

namespace SurgeryManagementSystem.Shared.DTOs.Auth;

public record VerifyOtpRequestDto
{
    [Required, EmailAddress(ErrorMessage = "Invalid email format")]
    [MaxLength(256)]
    public required string Email { get; init; }

    [Required]
    public required string Code { get; init; }
}
