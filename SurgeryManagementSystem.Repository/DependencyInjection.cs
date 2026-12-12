using Microsoft.Extensions.DependencyInjection;

using SurgeryManagementSystem.Core;
using SurgeryManagementSystem.Core.IRepositories;
using SurgeryManagementSystem.Repository.Repositories;
using SurgeryManagementSystem.Repository.Repositories.UnitOfWork;

namespace SurgeryManagementSystem.Repository;

public static class DependencyInjection
{
    public static IServiceCollection AddRepositoryLayer(this IServiceCollection services)
    {
        // Register Unit of Work as Scoped (lives for the duration of the HTTP request)
        services.AddScoped<IUnitOfWork, UnitOfWork>();

        // You can also register the generic repository directly if needed:
        services.AddScoped(typeof(IRepository<>), typeof(Repository<>));

        return services;
    }
}
