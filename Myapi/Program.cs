using Myapi.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Myapi.Services;
using Myapi.Interface;

var builder = WebApplication.CreateBuilder(args);

// ── Controllers + AutoMapper ──────────────────────────────
builder.Services.AddControllers();
builder.Services.AddAutoMapper(typeof(Mapper));

// ── Application Services ──────────────────────────────────
builder.Services.AddScoped<JwtService>();
builder.Services.AddScoped<SubmissionService>();
builder.Services.AddHttpClient<IJudge0Service, Judge0Service>();

// ── Database ──────────────────────────────────────────────
builder.Services.AddDbContext<DataContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

// ── JWT Authentication ────────────────────────────────────
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme    = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer           = true,
        ValidateAudience         = true,
        ValidateLifetime         = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer              = builder.Configuration["Jwt:Issuer"],
        ValidAudience            = builder.Configuration["Jwt:Audience"],
        IssuerSigningKey         = new SymmetricSecurityKey(
                                       Encoding.UTF8.GetBytes(
                                           builder.Configuration["Jwt:Key"]!)),
    };
});

// ── CORS ──────────────────────────────────────────────────
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                "http://127.0.0.1:5500",   // VS Code Live Server
                "http://localhost:5500",    // VS Code Live Server (alt)
                "http://localhost:5173",    // Vite / React dev server
                "http://localhost:3000"     // CRA dev server
              )
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// ── OpenAPI / Swagger ─────────────────────────────────────
builder.Services.AddOpenApi();

// ═════════════════════════════════════════════════════════
var app = builder.Build();
// ═════════════════════════════════════════════════════════

// ── Seed database ─────────────────────────────────────────
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<DataContext>();
    await DbSeeder.SeedAsync(context);
}

// ── Middleware pipeline (ORDER MATTERS) ───────────────────
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("AllowFrontend");   // 1. CORS — must be first
app.UseHttpsRedirection();       // 2. HTTPS redirect
app.UseAuthentication();         // 3. Who are you?
app.UseAuthorization();          // 4. What are you allowed to do?

// ── Routes ────────────────────────────────────────────────
app.MapControllers();

// ── Debug: print all registered endpoints on startup ──────
foreach (var endpoint in app.Services
             .GetRequiredService<EndpointDataSource>().Endpoints)
{
    Console.WriteLine(endpoint.DisplayName);
}

app.Run();

// ── Minimal API model (keep or delete if unused) ──────────
record WeatherForecast(DateOnly Date, int TemperatureC, string? Summary)
{
    public int TemperatureF => 32 + (int)(TemperatureC / 0.5556);
}
