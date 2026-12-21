using System.Globalization;
using System.Text;
using System.Threading.RateLimiting;

using DotNetEnv.Configuration;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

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
    public const string FrontendCorsPolicy = "Frontend";

    /// <summary>Policy for the auth endpoints as a group.</summary>
    public const string AuthRateLimitPolicy = "auth";

    /// <summary>Stricter policy for login and OTP verification.</summary>
    public const string StrictAuthRateLimitPolicy = "auth-strict";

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

        builder.Services.AddSingleton<CorsSettings>();
        builder.Services.AddSingleton<RateLimitingSettings>();
        builder.Services.AddSingleton<AuthCookieSettings>();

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

        var rateLimits = new RateLimitingSettings(builder.Configuration);
        builder.Services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            options.OnRejected = async (context, cancellationToken) =>
            {
                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                {
                    context.HttpContext.Response.Headers.RetryAfter = (
                        (int)retryAfter.TotalSeconds
                    ).ToString(CultureInfo.InvariantCulture);
                }

                context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                await context.HttpContext.Response.WriteAsJsonAsync(
                    new
                    {
                        status = StatusCodes.Status429TooManyRequests,
                        title = "Too many requests",
                        detail = "Too many requests. Wait a moment and try again.",
                    },
                    cancellationToken
                );
            };

            // Everything gets a coarse per-client budget. The SignalR hub is exempt: its
            // connections are long-lived and the negotiate/connect calls are not user traffic.
            options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(http =>
            {
                if (!rateLimits.Enabled || http.Request.Path.StartsWithSegments("/hubs"))
                    return RateLimitPartition.GetNoLimiter("exempt");

                string key =
                    http.User.Identity?.IsAuthenticated == true
                        ? $"user:{http.User.FindFirst("sub")?.Value ?? "unknown"}"
                        : $"ip:{ClientKey(http)}";

                return RateLimitPartition.GetFixedWindowLimiter(
                    key,
                    _ =>
                        new FixedWindowRateLimiterOptions
                        {
                            PermitLimit = rateLimits.GlobalPermitLimit,
                            Window = TimeSpan.FromSeconds(rateLimits.GlobalWindowSeconds),
                            QueueLimit = 0,
                            AutoReplenishment = true,
                        }
                );
            });

            // Auth endpoints: refresh, logout, password reset. Generous enough for a whole
            // site behind one NAT address, still far below what a script needs.
            options.AddPolicy(
                AuthRateLimitPolicy,
                http =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        $"auth:{ClientKey(http)}",
                        _ =>
                            new FixedWindowRateLimiterOptions
                            {
                                PermitLimit = rateLimits.AuthPermitLimit,
                                Window = TimeSpan.FromSeconds(rateLimits.AuthWindowSeconds),
                                QueueLimit = 0,
                                AutoReplenishment = true,
                            }
                    )
            );

            // Login and OTP verification: the endpoints worth brute forcing.
            options.AddPolicy(
                StrictAuthRateLimitPolicy,
                http =>
                    RateLimitPartition.GetFixedWindowLimiter(
                        $"auth-strict:{ClientKey(http)}",
                        _ =>
                            new FixedWindowRateLimiterOptions
                            {
                                PermitLimit = rateLimits.StrictAuthPermitLimit,
                                Window = TimeSpan.FromSeconds(rateLimits.StrictAuthWindowSeconds),
                                QueueLimit = 0,
                                AutoReplenishment = true,
                            }
                    )
            );
        });

        var cors = new CorsSettings(builder.Configuration);
        if (cors.AllowedOrigins.Length == 0)
            throw new InvalidOperationException(
                "Cors:AllowedOrigins must list at least one allowed frontend origin. Set it in "
                    + "appsettings.json or with CORS__ALLOWEDORIGINS__0."
            );

        builder.Services.AddCors(options =>
            options.AddPolicy(
                FrontendCorsPolicy,
                policy =>
                    policy
                        .WithOrigins(cors.AllowedOrigins)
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
        else
        {
            app.UseHsts();
        }

        app.Use(
            async (context, next) =>
            {
                var headers = context.Response.Headers;
                headers["X-Content-Type-Options"] = "nosniff";
                headers["X-Frame-Options"] = "DENY";
                headers["Referrer-Policy"] = "no-referrer";
                headers["X-Permitted-Cross-Domain-Policies"] = "none";
                await next();
            }
        );

        app.UseStaticFiles();
        app.UseRouting();
        app.UseCors(FrontendCorsPolicy);
        app.UseHttpsRedirection();
        app.UseAuthentication();
        app.UseRateLimiter();
        app.UseAuthorization();

        app.MapControllers();
        app.MapHub<NotificationHub>("/hubs/notifications");

        app.Run();
    }

    private static string ClientKey(HttpContext http) =>
        http.Connection.RemoteIpAddress?.ToString() ?? "unknown";
}
