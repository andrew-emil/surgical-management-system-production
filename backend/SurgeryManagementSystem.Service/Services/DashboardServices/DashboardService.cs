using Microsoft.EntityFrameworkCore;

using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.Entities;
using SurgeryManagementSystem.Core.Enums;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Shared.DTOs.Dashboard;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Service.Services.DashboardServices;

public class DashboardService(IUnitOfWork unitOfWork, DashboardSettings settings)
    : IDashboardService
{
    private readonly DashboardSettings _settings = settings;

    /// <summary>
    /// The month a case belongs to is the calendar month where it happens, not in UTC: a case
    /// scheduled for 1 January 00:30 in Cairo is stored as 31 December 22:30 UTC, and bucketing it
    /// in UTC would file it under the previous year. The zone is Dashboard:TimeZoneId.
    /// </summary>
    private DateTime BucketMonth(DateTimeOffset instant) =>
        TimeZoneInfo.ConvertTime(instant, _settings.TimeZone) is var local
            ? new DateTime(local.Year, local.Month, 1)
            : default;

    public async Task<DashboardCountsDto> GetCountsAsync(CancellationToken ct = default)
    {
        var users = unitOfWork
            .Repository<User>()
            .Query()
            .AsNoTracking()
            .Where(u => !u.IsDeleted && u.AccountStatus == AccountStatus.Active);

        // Both user counts come back from one statement: they read the same filtered set, and two
        // counts meant two round trips to answer one screen.
        var counts = await users
            .GroupBy(u => 1)
            .Select(g => new
            {
                // Every active account with a role is clinical; the Admin role is not a doctor.
                Doctors = g.Count(
                    u => u.RoleId != null && (u.Role == null || u.Role.Name != RoleNames.Admin)
                ),
                Consultants = g.Count(u => u.Role != null && u.Role.Name == "Consultant"),
            })
            .FirstOrDefaultAsync(ct);

        int doctors = counts?.Doctors ?? 0;
        int consultants = counts?.Consultants ?? 0;

        int affiliations = await unitOfWork
            .Repository<Affiliation>()
            .Query()
            .AsNoTracking()
            .CountAsync(a => !a.IsDeleted, ct);

        return new DashboardCountsDto(doctors, consultants, affiliations);
    }

    public async Task<IReadOnlyList<SuccessRatePointDto>> GetSuccessRatesAsync(
        CancellationToken ct = default
    )
    {
        // Materialised before grouping: Outcome is stored through a value converter and the month
        // comes from a timestamp, so both are easier to read here than to translate into SQL.
        var outcomes = await unitOfWork
            .Repository<SurgeryOutcome>()
            .Query()
            .AsNoTracking()
            .Select(o => new { o.Outcome, o.Surgery.ScheduledStartAt })
            .ToListAsync(ct);

        return outcomes
            .GroupBy(o => BucketMonth(o.ScheduledStartAt))
            .OrderBy(g => g.Key)
            .Select(g =>
            {
                int total = g.Count();
                int successes = g.Count(o => o.Outcome == SurgicalOutcome.Success);
                decimal rate = total == 0 ? 0 : Math.Round(successes * 100m / total, 1);

                return new SuccessRatePointDto(g.Key.ToString("yyyy-MM"), total, successes, rate);
            })
            .ToList();
    }

    public async Task<IReadOnlyList<ComplicationTrendPointDto>> GetComplicationTrendsAsync(
        CancellationToken ct = default
    )
    {
        var rows = await unitOfWork
            .Repository<SurgeryOutcome>()
            .Query()
            .AsNoTracking()
            .Select(o => new { o.Complications, o.Surgery.ScheduledStartAt })
            .ToListAsync(ct);

        return rows
            .SelectMany(r =>
                r.Complications.Where(c => !string.IsNullOrWhiteSpace(c))
                    .Select(c => new { Month = BucketMonth(r.ScheduledStartAt), Complication = c.Trim() })
            )
            .GroupBy(x => new { x.Month.Year, x.Month.Month, x.Complication })
            .OrderBy(g => g.Key.Year)
            .ThenBy(g => g.Key.Month)
            .ThenBy(g => g.Key.Complication)
            .Select(g => new ComplicationTrendPointDto(
                $"{g.Key.Year:D4}-{g.Key.Month:D2}",
                g.Key.Complication,
                g.Count()
            ))
            .ToList();
    }
}
