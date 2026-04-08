
using UnoGame.Backend.Hubs;
using UnoGame.Backend.Services;
using StackExchange.Redis;

namespace UnoGame.Backend;

public class Program
{
    public static void Main(string[] args)
    {
        var builder = WebApplication.CreateBuilder(args);

        // Configure URLs for development
        if (builder.Environment.IsDevelopment())
        {
            builder.WebHost.UseUrls("http://localhost:5000");
        }

        // Add services to the container.
        builder.Services.AddAuthorization();
        builder.Services.AddSignalR();
        builder.Services.AddCors(options =>
        {
            options.AddDefaultPolicy(policy =>
            {
                policy.AllowAnyOrigin()
                      .AllowAnyHeader()
                      .AllowAnyMethod();
            });
        });

        // Add Redis
        var redisConnectionString = builder.Configuration.GetValue<string>("REDIS_CONNECTION_STRING") ?? "localhost:6379";
        builder.Services.AddSingleton<IConnectionMultiplexer>(ConnectionMultiplexer.Connect(redisConnectionString));

        // Add game services
        builder.Services.AddSingleton<GameService>();

        // Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
        builder.Services.AddOpenApi();

        var app = builder.Build();

        // Configure the HTTP request pipeline.
        app.UseCors();

        if (app.Environment.IsDevelopment())
        {
            app.MapOpenApi();
        }

        app.UseRouting();

        app.UseAuthorization();

        app.MapHub<UnoHub>("/api/unoHub");

        var summaries = new[]
        {
            "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
        };

        app.MapGet("/weatherforecast", (HttpContext httpContext) =>
        {
            var forecast =  Enumerable.Range(1, 5).Select(index =>
                new WeatherForecast
                {
                    Date = DateOnly.FromDateTime(DateTime.Now.AddDays(index)),
                    TemperatureC = Random.Shared.Next(-20, 55),
                    Summary = summaries[Random.Shared.Next(summaries.Length)]
                })
                .ToArray();
            return forecast;
        })
        .WithName("GetWeatherForecast");

        app.MapGet("/api/rooms", (GameService gameService) =>
        {
            Console.WriteLine("API /api/rooms called");
            var rooms = gameService.GetAvailableRooms();
            Console.WriteLine($"Returning {rooms.Count()} rooms");
            return rooms;
        });

        app.Run();
    }
}
