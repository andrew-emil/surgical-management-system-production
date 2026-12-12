using Microsoft.EntityFrameworkCore;
using SurgeryManagementSystem.Api.Middlewares;
using SurgeryManagementSystem.Repository;
using SurgeryManagementSystem.Service;
using SurgeryManagementSystem.Shared.Settings;

namespace SurgeryManagementSystem.Api;

public static class Program
{
    public static async Task Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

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

        builder.Services.Configure<EncryptionSettings>(
            builder.Configuration.GetSection("Encryption")
        );
        builder.Services.Configure<JwtSettings>(builder.Configuration.GetSection("Jwt"));
        builder.Services.Configure<CloudinarySettings>(
            builder.Configuration.GetSection("Cloudinary")
        );

        builder.Services.AddRouting(o => o.LowercaseUrls = true);
        builder.Services.AddRepositoryLayer();
        builder.Services.AddServiceLayer();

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

        app.Run();
    }
}
