namespace SurgeryManagementSystem.Core.Entities.Common;

/// <summary>
/// Marks an entity that supports soft deletion instead of physical row removal.
/// </summary>
public interface ISoftDeletable
{
    bool IsDeleted { get; set; }
    DateTimeOffset? DeletedAt { get; set; }
}

public static class SoftDeleteQueryExtensions
{
    /// <summary>
    /// Filters out soft-deleted records without introducing global query-filter conflicts on required relationships.
    /// </summary>
    public static IQueryable<T> WhereActive<T>(this IQueryable<T> query) where T : class, ISoftDeletable
        => query.Where(e => !e.IsDeleted);
}
