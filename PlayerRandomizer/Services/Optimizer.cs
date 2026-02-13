using PlayerRandomizer.Models;

namespace PlayerRandomizer.Services;

public static class Optimizer
{
    public static (List<Player> A, List<Player> B, int Score) FindBestSplit(
        List<Player> allPlayers, 
        MatchupTracker tracker, 
        int iterations)
    {
        List<Player> bestA = [];
        List<Player> bestB = [];
        int bestScore = int.MaxValue;

        var random = new Random();

        for (int i = 0; i < iterations; i++)
        {
            // Shuffle players to ensure different starting seeds
            var shuffled = allPlayers.OrderBy(_ => random.Next()).ToList();
            
            int limit = (int)Math.Ceiling(allPlayers.Count / 2.0);
            var currentA = new List<Player>(limit);
            var currentB = new List<Player>(limit);

            foreach (var p in shuffled)
            {
                // If one group is full, force into the other
                if (currentA.Count == limit) { currentB.Add(p); continue; }
                if (currentB.Count == limit) { currentA.Add(p); continue; }

                // Calculate "Cost" to add to A vs B
                // Cost = Sum of squared previous games played with current members of that group
                int costA = currentA.Sum(member => 
                {
                    int c = tracker.GetInteractionCount(p, member);
                    return c * c;
                });
                int costB = currentB.Sum(member => 
                {
                    int c = tracker.GetInteractionCount(p, member);
                    return c * c;
                });

                // Greedy choice: Put them where they have played the LEAST
                if (costA < costB) currentA.Add(p);
                else currentB.Add(p);
            }

            // Calculate total system friction (sum of all internal connections)
            int totalScore = CalculateGroupFriction(currentA, tracker) + 
                             CalculateGroupFriction(currentB, tracker);

            if (totalScore < bestScore)
            {
                bestScore = totalScore;
                bestA = [.. currentA]; // Create copy
                bestB = [.. currentB];
            }
        }

        return (bestA, bestB, bestScore);
    }

    private static int CalculateGroupFriction(List<Player> group, MatchupTracker tracker)
    {
        int score = 0;
        for (int i = 0; i < group.Count; i++)
        {
            for (int j = i + 1; j < group.Count; j++)
            {
                int count = tracker.GetInteractionCount(group[i], group[j]);
                score += count * count;
            }
        }
        return score;
    }
}