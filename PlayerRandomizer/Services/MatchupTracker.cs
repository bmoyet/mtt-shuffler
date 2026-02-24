using System.Text.Json;
using System.Text.Json.Serialization;
using PlayerRandomizer.Models;

namespace PlayerRandomizer.Services;

public class MatchupTracker
{
    // Key: "SmallerId-LargerId", Value: Count of games played
    public Dictionary<string, int> History { get; set; } = [];
    
    // Store raw history of groups for export
    public List<List<string>> RecordedTournaments { get; set; } = [];

    // Secondary source for static history (e.g. CSV files) that is not saved to JSON
    [JsonIgnore]
    public MatchupTracker? ReadOnlyBase { get; set; }

    public int GetInteractionCount(Player p1, Player p2)
    {
        var key = GetKey(p1.Id, p2.Id);
        int count = History.TryGetValue(key, out var c) ? c : 0;
        if (ReadOnlyBase != null)
        {
            count += ReadOnlyBase.GetInteractionCount(p1, p2);
        }
        return count;
    }

    public void RecordSession(List<Player> group)
    {
        RecordedTournaments.Add(group.Select(p => p.Name).ToList());

        // Update history for every pair in the group
        for (int i = 0; i < group.Count; i++)
        {
            for (int j = i + 1; j < group.Count; j++)
            {
                var key = GetKey(group[i].Id, group[j].Id);
                if (!History.ContainsKey(key)) History[key] = 0;
                History[key]++;
            }
        }
    }

    private static string GetKey(int id1, int id2) => 
        id1 < id2 ? $"{id1}-{id2}" : $"{id2}-{id1}";

    public static MatchupTracker Load(string path)
    {
        if (!File.Exists(path)) return new MatchupTracker();
        var json = File.ReadAllText(path);
        if (string.IsNullOrWhiteSpace(json)) return new MatchupTracker();
        return JsonSerializer.Deserialize<MatchupTracker>(json) ?? new MatchupTracker();
    }

    public void Save(string path)
    {
        var options = new JsonSerializerOptions { WriteIndented = true };
        File.WriteAllText(path, JsonSerializer.Serialize(this, options));
    }
    public void ImportFromCsv(string path, Dictionary<string, Player> playerMap)
    {
        if (!File.Exists(path)) return;

        foreach (var line in File.ReadLines(path))
        {
            var names = line.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
            var group = new List<Player>();
            foreach (var name in names)
            {
                if (playerMap.TryGetValue(name, out var player))
                {
                    group.Add(player);
                }
            }
            if (group.Count > 1) RecordSession(group);
        }
    }
}