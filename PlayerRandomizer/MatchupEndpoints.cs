using System.Text;
using Microsoft.AspNetCore.Mvc;
using PlayerRandomizer.Models;
using PlayerRandomizer.Services;

namespace PlayerRandomizer.Endpoints;

public static class MatchupEndpoints
{
    public static void MapMatchupEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost("/history", LoadHistory);
        app.MapGet("/matrix", GetMatrix);
        app.MapPost("/generate", GenerateGroups);
        app.MapGet("/download", DownloadHistory);
    }

    private static IResult LoadHistory(HttpContext context, [FromBody] List<List<string>> history, MatchupTracker tracker, Dictionary<string, Player> playersMap)
    {
        if (context.Request.ContentLength > 10 * 1024)
        {
            return Results.BadRequest("File size exceeds the 10KB limit.");
        }

        // 1. Load Players Map from CSV
        playersMap.Clear();
        const string PlayersFile = "players.csv";
        if (File.Exists(PlayersFile))
        {
            foreach (var line in File.ReadLines(PlayersFile))
            {
                var parts = line.Split(',', 2);
                if (parts.Length == 2 && int.TryParse(parts[0], out int id))
                {
                    var p = new Player(id, parts[1].Trim());
                    playersMap[p.Name] = p;
                }
            }
        }

        // 2. Reset and Load History
        tracker.History.Clear();
        tracker.RecordedTournaments.Clear();
        
        foreach (var tournamentGroup in history)
        {
            var groupPlayers = new List<Player>();
            foreach (var name in tournamentGroup)
            {
                if (playersMap.TryGetValue(name, out var p))
                {
                    groupPlayers.Add(p);
                }
            }
            if (groupPlayers.Count > 1)
            {
                tracker.RecordSession(groupPlayers);
            }
        }

        return Results.Ok(new { Message = "History and Players loaded", PlayersCount = playersMap.Count, TournamentsLoaded = history.Count });
    }

    private static object GetMatrix(MatchupTracker tracker, Dictionary<string, Player> playersMap)
    {
        return GenerateMatrix(tracker, playersMap);
    }

    private static IResult GenerateGroups([FromBody] List<string> activePlayerNames, MatchupTracker tracker, Dictionary<string, Player> playersMap)
    {
        var activePlayers = new List<Player>();
        int maxId = playersMap.Count > 0 ? playersMap.Values.Max(p => p.Id) : 0;

        foreach (var name in activePlayerNames)
        {
            if (playersMap.TryGetValue(name, out var p)) 
            {
                activePlayers.Add(p);
            }
            else
            {
                var newPlayer = new Player(++maxId, name);
                playersMap[name] = newPlayer;
                activePlayers.Add(newPlayer);
            }
        }

        if (activePlayers.Count < 2) return Results.BadRequest("Not enough known players to generate groups.");

        // Run Optimization
        var (groupA, groupB, score) = Optimizer.FindBestSplit(activePlayers, tracker, 5000);

        // Record Results
        tracker.RecordSession(groupA);
        tracker.RecordSession(groupB);

        // Return updated matrix
        return Results.Ok(GenerateMatrix(tracker, playersMap));
    }

    private static IResult DownloadHistory(MatchupTracker tracker)
    {
        var sb = new StringBuilder();
        foreach (var group in tracker.RecordedTournaments)
        {
            sb.AppendLine(string.Join(",", group));
        }
        var bytes = Encoding.UTF8.GetBytes(sb.ToString());
        return Results.File(bytes, "text/plain", "tournaments.txt");
    }

    private static object GenerateMatrix(MatchupTracker tracker, Dictionary<string, Player> playersMap)
    {
        var sortedPlayers = playersMap.Values.OrderBy(p => p.Id).ToList();
        return sortedPlayers.Select(row => new
        {
            row.Id,
            row.Name,
            Confrontations = sortedPlayers.ToDictionary(
                col => col.Id.ToString(),
                col => row == col ? -1 : tracker.GetInteractionCount(row, col)
            )
        });
    }
}