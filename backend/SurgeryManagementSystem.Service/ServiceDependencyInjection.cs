using Microsoft.Extensions.DependencyInjection;
using SurgeryManagementSystem.Core.Events;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Service.Events;
using SurgeryManagementSystem.Service.Events.Handlers;
using SurgeryManagementSystem.Service.Services.AffiliationServices;
using SurgeryManagementSystem.Service.Services.AuditServices;
using SurgeryManagementSystem.Service.Services.DashboardServices;
using SurgeryManagementSystem.Service.Services.AuthServices;
using SurgeryManagementSystem.Service.Services.DepartmentServices;
using SurgeryManagementSystem.Service.Services.EmailService;
using SurgeryManagementSystem.Service.Services.EquipmentServices;
using SurgeryManagementSystem.Service.Services.ImageServices;
using SurgeryManagementSystem.Service.Services.NotificationServices;
using SurgeryManagementSystem.Service.Services.ProcedureTypeServices;
using SurgeryManagementSystem.Service.Services.SurgicalRoleServices;
using SurgeryManagementSystem.Service.Services.SurgeryServices;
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
        services.AddSingleton<DashboardSettings>();
        services.AddSingleton<CloudinarySettings>();
        services.AddSingleton<IPasswordService, PasswordService>();
        services.AddSingleton<IEncryptionService, AesEncryptionService>();
        services.AddSingleton<ITokenService, TokenService>();
        // Unkeyed default: local disk. It used to be Cloudinary, whose constructor throws when
        // Cloudinary:CloudName is empty, which made every endpoint that resolves IImageStore
        // (GET /api/users, for one) answer 500 on a setup without Cloudinary configured.
        services.AddSingleton<IImageStore, LocalImageStorage>();
        services.AddKeyedSingleton<IImageStore, CloudinaryImageStorage>("cloud");
        services.AddKeyedSingleton<IImageStore, LocalImageStorage>("local");
        services.AddScoped<IPermissionProvider, PermissionProvider>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IRoleService, RoleService>();
        services.AddScoped<IDepartmentService, DepartmentService>();
        services.AddScoped<IAffiliationService, AffiliationService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<ISurgicalEquipmentService, SurgicalEquipmentService>();
        services.AddScoped<INotificationService, NotificationService>();
        services.AddScoped<IProcedureTypeService, ProcedureTypeService>();
        services.AddScoped<ISurgicalRoleService, SurgicalRoleService>();
        services.AddScoped<ISurgeryService, SurgeryService>();
        services.AddScoped<IAuditWriter, AuditWriter>();
        services.AddScoped<IAuditService, AuditService>();
        services.AddScoped<IDashboardService, DashboardService>();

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
