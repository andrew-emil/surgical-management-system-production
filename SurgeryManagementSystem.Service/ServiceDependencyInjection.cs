using Microsoft.Extensions.DependencyInjection;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Service.Services.AuthServices;
using SurgeryManagementSystem.Service.Services.ImageServices;

namespace SurgeryManagementSystem.Service;

public static class ServiceDependencyInjection
{
    public static IServiceCollection AddServiceLayer(this IServiceCollection services)
    {
        services.AddSingleton<IPasswordService, PasswordService>();
        services.AddSingleton<IEncryptionService, AesEncryptionService>();
        services.AddSingleton<ITokenService, TokenService>();
        services.AddSingleton<IImageStore, CloudinaryImageStorage>(); // unkeyed default is not used
        services.AddKeyedSingleton<IImageStore, CloudinaryImageStorage>("cloud");
        services.AddKeyedSingleton<IImageStore, LocalImageStorage>("local");
        services.AddScoped<IAuthService, AuthService>();
        return services;
    }
}
