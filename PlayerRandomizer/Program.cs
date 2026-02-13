using PlayerRandomizer.Models;
using PlayerRandomizer.Services;

// Configuration
const string HistoryFile = "matchup_history.json";
const string PlayersFile = "players.csv";
const string PresentsFile = "presents.csv";
const int Iterations = 5000; // Higher = better balance, slower execution

// 1. Setup Data
// Load Players Map (Name -> Player)
var playersMap = new Dictionary<string, Player>(StringComparer.OrdinalIgnoreCase);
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

// Load History (Rebuild from CSVs)
var tracker = new MatchupTracker();
tracker.ImportFromCsv("confrontations-A.csv", playersMap);
tracker.ImportFromCsv("confrontations-B.csv", playersMap);

// Load Presents (Active Players)
var activePlayers = new List<Player>();
if (File.Exists(PresentsFile))
{
    foreach (var line in File.ReadLines(PresentsFile))
    {
        var name = line.Trim();
        if (playersMap.TryGetValue(name, out var p))
        {
            activePlayers.Add(p);
        }
    }
}
else
{
    Console.WriteLine($"Warning: {PresentsFile} not found. Using all known players.");
    activePlayers = playersMap.Values.ToList();
}

Console.WriteLine($"Optimizing groups for {activePlayers.Count} players over {Iterations} iterations...");

var allPlayers = playersMap.Values.ToList();
Console.WriteLine("\n--- Initial Confrontation Matrix ---");
PrintConfrontationMatrix("before.log", allPlayers, tracker);
Console.WriteLine("Written to before.log");

// 2. Run Optimization
var (bestGroupA, bestGroupB, lowestScore) = Optimizer.FindBestSplit(activePlayers, tracker, Iterations);

// 3. Output Results
Console.WriteLine($"\n--- Optimization Complete (Score: {lowestScore}) ---");
PrintGroup("Group A", bestGroupA);
PrintGroup("Group B", bestGroupB);

// 4. Update and Save History
// We assume everyone in Group A plays everyone in Group A, and same for B.
tracker.RecordSession(bestGroupA);
tracker.RecordSession(bestGroupB);
tracker.Save(HistoryFile);

Console.WriteLine("\nMatchup history updated and saved.");

Console.WriteLine("\n--- Final Confrontation Matrix ---");
PrintConfrontationMatrix("after.log", allPlayers, tracker);
Console.WriteLine("Written to after.log");

// --- Helper Methods ---

void PrintGroup(string name, List<Player> group)
{
    Console.WriteLine($"\n{name} ({group.Count} players):");
    Console.WriteLine(string.Join(", ", group.Select(p => p.Name)));
}

void PrintConfrontationMatrix(string filePath, List<Player> players, MatchupTracker tracker)
{
    using var writer = new StreamWriter(filePath);
    var sorted = players.OrderBy(p => p.Id).ToList();
    
    writer.Write("ID");
    foreach (var p in sorted) writer.Write($"\t{p.Id}");
    writer.WriteLine();

    foreach (var row in sorted)
    {
        writer.Write($"{row.Id}");
        foreach (var col in sorted)
        {
            writer.Write("\t");
            if (row == col) writer.Write("X");
            else writer.Write($"{tracker.GetInteractionCount(row, col)}");
        }
        writer.WriteLine();
    }
}
