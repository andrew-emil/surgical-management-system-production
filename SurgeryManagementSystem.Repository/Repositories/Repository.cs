using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Core.IRepositories;

namespace SurgeryManagementSystem.Repository.Repositories;

public class Repository<T>(AppDbContext context) : IRepository<T> where T : class
{
    protected readonly AppDbContext _dbContext = context;

    public async Task AddAsync(T entity) => await _dbContext.Set<T>().AddAsync(entity);

    public void Delete(T entity) => _dbContext.Set<T>().Remove(entity);

    public void DeleteRange(IEnumerable<T> entities) => _dbContext.Set<T>().RemoveRange(entities);

    public IQueryable<T> Query() => _dbContext.Set<T>().AsQueryable();

    public async Task<IEnumerable<T>> GetAllAsync() =>
        await _dbContext.Set<T>().ToListAsync();

    public async Task<IEnumerable<T>> FindAsync(Expression<Func<T, bool>> predicate) =>
        await _dbContext.Set<T>().Where(predicate).ToListAsync();

    public async Task<T?> FindFirstAsync(Expression<Func<T, bool>> predicate) =>
        await _dbContext.Set<T>().FirstOrDefaultAsync(predicate);

    public async Task<T?> GetByIdAsync(Guid id) => await _dbContext.Set<T>().FindAsync(id);

    public void Update(T entity) => _dbContext.Set<T>().Update(entity);
}
