using PlayerRandomizer.Models;
using PlayerRandomizer.Services;
using PlayerRandomizer.Endpoints;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Enable CORS
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy => 
        policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
});

// State Management (In-Memory)
builder.Services.AddSingleton<MatchupTracker>();
builder.Services.AddSingleton(sp => new Dictionary<string, Player>(StringComparer.OrdinalIgnoreCase));

var app = builder.Build();

// Configure the HTTP request pipeline.
app.UseSwagger();
app.UseSwaggerUI();
app.UseCors();

// Map Endpoints
app.MapMatchupEndpoints();

app.Run();
