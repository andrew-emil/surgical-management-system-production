using DotNetEnv.Configuration;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using SurgeryManagementSystem.Api.Middlewares;
using SurgeryManagementSystem.Api.RealTime;
using SurgeryManagementSystem.Api.Security;
using SurgeryManagementSystem.Api.Seeding;
using SurgeryManagementSystem.Core.Authorization;
using SurgeryManagementSystem.Core.IServices;
using SurgeryManagementSystem.Repository;
using SurgeryManagementSystem.Service;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Api;

public static class Program
{
    public static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        builder.Configuration.AddDotNetEnv(".env");

        builder.Services.AddControllers();

        // Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
        builder.Services.AddEndpointsApiExplorer();
        builder.Services.AddSwaggerGen();

        builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
        builder.Services.AddProblemDetails();

        builder.Services.AddDbContext<AppDbContext>(options =>
            options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"), b =>
                b.MigrationsAssembly("SurgeryManagementSystem.Repository") // Tells EF Core to store migration files in the Repository project)
            )
        );

        builder.Services.AddRouting(o => o.LowercaseUrls = true);
        builder.Services.AddRepositoryLayer();
        builder.Services.AddServiceLayer();

        var jwt = new JwtSettings(builder.Configuration);
        if (Encoding.UTF8.GetBytes(jwt.Key).Length < 32)
            throw new InvalidOperationException("Jwt:Key must be at least 32 bytes.");

        builder
            .Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidIssuer = jwt.Issuer,
                    ValidateAudience = true,
                    ValidAudience = jwt.Audience,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt.Key)),
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.Zero,
                    NameClaimType = "sub",
                    RoleClaimType = "role",
                };
                options.Events = new JwtBearerEvents
                {
                    OnMessageReceived = JwtEventHandlers.OnMessageReceived,
                    OnTokenValidated = JwtEventHandlers.OnTokenValidated,
                    OnChallenge = JwtEventHandlers.OnChallenge,
                    OnForbidden = JwtEventHandlers.OnForbidden,
                };
            });

        builder.Services.AddSingleton<IAuthorizationHandler, PermissionAuthorizationHandler>();
        builder.Services.AddAuthorization(options =>
        {
            foreach (PermissionDefinition permission in PermissionCodes.All)
            {
                options.AddPolicy(
                    permission.Code,
                    policy => policy.Requirements.Add(new PermissionRequirement(permission.Code))
                );
            }
        });

        builder.Services.AddSignalR();
        builder.Services.AddSingleton<IUserIdProvider, SubClaimUserIdProvider>();
        builder.Services.AddSingleton<INotificationRealtimePusher, SignalRNotificationPusher>();

        builder.Services.AddCors(options =>
            options.AddPolicy("AllowAll", builder =>
                builder
                    .WithOrigins("http://localhost:3000", "http://localhost:5173")
                    .AllowAnyMethod()
                    .AllowAnyHeader()
                    .AllowCredentials()
            )
        );

        var app = builder.Build();

        await IdentitySeeder.SeedAsync(app.Services);

        app.UseExceptionHandler();
        if (app.Environment.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI();
        }
        app.UseStaticFiles();
        app.UseCors("AllowAll");
        app.UseRouting();
        app.UseHttpsRedirection();
        app.UseAuthentication();
        app.UseAuthorization();

        app.MapControllers();
        app.MapHub<NotificationHub>("/hubs/notifications");

        app.Run();
    }
}
