namespace SurgeryManagementSystem.Shared.DTOs.Dashboard;

/// <summary>
/// The three numbers the dashboard cards show. Doctors counts every active clinical account;
/// consultants counts the ones on the Consultant role; affiliations counts the live institutions.
/// </summary>
public record DashboardCountsDto(int Doctors, int Consultants, int Affiliations);

/// <summary>
/// One month of recorded outcomes. Date is yyyy-MM, taken from the month the surgery was scheduled
/// in, and the rate is successes over recorded outcomes.
/// </summary>
public record SuccessRatePointDto(
    string Date,
    int TotalOutcomes,
    int Successes,
    decimal SuccessRate
);

/// <summary>
/// How many times one complication was recorded in one month.
/// </summary>
public record ComplicationTrendPointDto(string Date, string Complication, int Count);
