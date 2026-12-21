using Microsoft.Extensions.DependencyInjection;
using SurgeryManagementSystem.Core.Events;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Service.Events;
using SurgeryManagementSystem.Service.Events.Handlers;
using SurgeryManagementSystem.Service.Services.AuthServices;
using SurgeryManagementSystem.Service.Services.DepartmentServices;
using SurgeryManagementSystem.Service.Services.EmailService;
using SurgeryManagementSystem.Service.Services.EquipmentServices;
using SurgeryManagementSystem.Service.Services.ImageServices;
using SurgeryManagementSystem.Service.Services.NotificationServices;
using SurgeryManagementSystem.Service.Services.RoleServices;
using SurgeryManagementSystem.Service.Services.UserServices;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Service;

public static class ServiceDependencyInjection
{
    public static IServiceCollection AddServiceLayer(this IServiceCollection services)
    {
        services.AddSingleton<JwtSettings>();
        services.AddSingleton<AccountLockoutSettings>();
        services.AddSingleton<EncryptionSettings>();
        services.AddSingleton<CloudinarySettings>();
        services.AddSingleton<IPasswordService, PasswordService>();
        services.AddSingleton<IEncryptionService, AesEncryptionService>();
        services.AddSingleton<ITokenService, TokenService>();
        services.AddSingleton<IImageStore, CloudinaryImageStorage>(); // unkeyed default is not used
        services.AddKeyedSingleton<IImageStore, CloudinaryImageStorage>("cloud");
        services.AddKeyedSingleton<IImageStore, LocalImageStorage>("local");
        services.AddScoped<IPermissionProvider, PermissionProvider>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IRoleService, RoleService>();
        services.AddScoped<IDepartmentService, DepartmentService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<ISurgicalEquipmentService, SurgicalEquipmentService>();
        services.AddScoped<INotificationService, NotificationService>();

        services.AddSingleton<EmailSettings>();
        services.AddSingleton<IEmailTemplateRenderer, EmailTemplateRenderer>();
        services.AddScoped<IEmailService, EmailService>();

        services.AddSingleton<InMemoryEventQueue>();
        services.AddSingleton<IEventPublisher, EventPublisher>();
        services.AddHostedService<EventDispatcherBackgroundService>();
        services.AddScoped<IEventHandler<UserLoggedInEvent>, UserLoggedInOtpEmailHandler>();
        services.AddScoped<IEventHandler<PasswordResetRequestedEvent>, PasswordResetEmailHandler>();
        services.AddScoped<IEventHandler<NotificationRequestedEvent>, NotificationRequestedEventHandler>();
        services.AddScoped<IEventHandler<RoleNotificationRequestedEvent>, RoleNotificationRequestedEventHandler>();

        return services;
    }
}
