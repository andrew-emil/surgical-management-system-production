namespace SurgeryManagementSystem.Shared.DTOs.Affiliations;

/// <summary>
/// The affiliation list the registration form needs before the visitor has an account, so it
/// carries nothing but what that form shows.
/// </summary>
public record AffiliationSummaryDto(int Id, string Name, string City, string Country, string? LogoUrl);
