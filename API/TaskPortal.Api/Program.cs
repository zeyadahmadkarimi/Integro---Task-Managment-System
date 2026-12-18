
using Microsoft.EntityFrameworkCore;
using TaskPortal.Api.Data;
using TaskPortal.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddSingleton<EmailOtpService>();

// PostgreSQL Database Connection
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

// CORS Configuration
builder.Services.AddCors(options =>
{
    options.AddPolicy("AngularClient", policy =>
    {
        policy
            .SetIsOriginAllowed(origin =>
                !string.IsNullOrWhiteSpace(origin) &&
                (
                    // Angular Local Development
                    origin.Equals(
                        "http://localhost:4200",
                        StringComparison.OrdinalIgnoreCase
                    ) ||

                    origin.Equals(
                        "https://localhost:4200",
                        StringComparison.OrdinalIgnoreCase
                    ) ||

                    // Current Angular Development Port
                    origin.Equals(
                        "http://localhost:60229",
                        StringComparison.OrdinalIgnoreCase
                    ) ||

                    origin.Equals(
                        "https://localhost:60229",
                        StringComparison.OrdinalIgnoreCase
                    ) ||

                    // Production Frontend Domains
                    origin.Equals(
                        "https://www.integrodesk.tech",
                        StringComparison.OrdinalIgnoreCase
                    ) ||

                    origin.Equals(
                        "https://integrodesk.tech",
                        StringComparison.OrdinalIgnoreCase
                    ) ||

                    // Vercel Deployments
                    origin.EndsWith(
                        ".vercel.app",
                        StringComparison.OrdinalIgnoreCase
                    )
                ))
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

var app = builder.Build();

// Apply EF Core Migrations
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
}

// Middleware Configuration
app.UseHttpsRedirection();

// CORS must run before Authorization
app.UseCors("AngularClient");

app.UseAuthorization();

app.MapControllers();

app.Run();
