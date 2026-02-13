namespace PlayerRandomizer.Models;

public record LogEntry(DateTime Timestamp, int Score, List<int> GroupA, List<int> GroupB);