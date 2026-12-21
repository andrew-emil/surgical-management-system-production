using System.Collections;

using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.IRepositories;

namespace SurgeryManagementSystem.Repository.Repositories.UnitOfWork;

public class UnitOfWork(AppDbContext context) : IUnitOfWork
{
    private readonly Dictionary<Type, object> _repositories = [];

    public Task<int> CompleteAsync() => context.SaveChangesAsync();

    public void Dispose() => context.Dispose();

    public IRepository<T> Repository<T>() where T : class
    {
        var type = typeof(T);

        if (!_repositories.TryGetValue(type, out var repo))
        {
            repo = new Repository<T>(context);
            _repositories[type] = repo;
        }

        return (IRepository<T>)repo;
    }
}
