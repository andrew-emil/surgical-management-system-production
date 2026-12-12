using SurgeryManagementSystem.Core.IRepositories;

namespace SurgeryManagementSystem.Core;

public interface IUnitOfWork : IDisposable
{
    IRepository<T> Repository<T>() where T : class;
    Task<int> CompleteAsync();
}
