import type { Player } from './types';
import type { MatchupTracker } from './MatchupTracker';

export function findBestSplit(
  allPlayers: Player[],
  tracker: MatchupTracker,
  iterations: number
): { groupA: Player[]; groupB: Player[]; score: number } {
  let bestA: Player[] = [];
  let bestB: Player[] = [];
  let bestScore = Infinity;

  // Cost function centred on the average pair count:
  // below-average pairs get a negative (attractive) cost, above-average get a positive penalty.
  // This means c=0 AND c=1 (or any below-average count) are all actively pulled together.
  const allCounts = allPlayers.flatMap(p =>
    allPlayers.filter(m => m !== p).map(m => tracker.getInteractionCount(p, m))
  );
  const avg = allCounts.length > 0 ? allCounts.reduce((s, v) => s + v, 0) / allCounts.length : 0;
  const pairCost = (c: number) => { const d = c - avg; return d * Math.abs(d); };

  // Precompute squared (max - min) confrontation spread per player (computed once, outside the loop).
  const spreadScore = new Map<number, number>(
    allPlayers.map(p => {
      const counts = allPlayers.filter(m => m !== p).map(m => tracker.getInteractionCount(p, m));
      const min = Math.min(...counts);
      const max = Math.max(...counts);
      return [p.id, (max - min) ** 2];
    })
  );

  for (let i = 0; i < iterations; i++) {
    // Sort ascending by confrontation spread; random jitter breaks ties differently each run.
    const shuffled = [...allPlayers].sort((a, b) => spreadScore.get(b.id)! - spreadScore.get(a.id)! + (Math.random() - 0.5) * 0.1);
    const limit = Math.ceil(allPlayers.length / 2);
    const currentA: Player[] = [];
    const currentB: Player[] = [];

    for (const p of shuffled) {
      if (currentA.length === limit) { currentB.push(p); continue; }
      if (currentB.length === limit) { currentA.push(p); continue; }

      const costA = currentA.reduce((sum, m) => sum + pairCost(tracker.getInteractionCount(p, m)), 0);
      const costB = currentB.reduce((sum, m) => sum + pairCost(tracker.getInteractionCount(p, m)), 0);

      if (costA <= costB) currentA.push(p);
      else currentB.push(p);
    }

    const totalScore = groupFriction(currentA, tracker, pairCost) + groupFriction(currentB, tracker, pairCost);
    if (totalScore < bestScore) {
      bestScore = totalScore;
      bestA = [...currentA];
      bestB = [...currentB];
    }
  }

  return { groupA: bestA, groupB: bestB, score: bestScore };
}

function groupFriction(group: Player[], tracker: MatchupTracker, pairCost: (c: number) => number): number {
  let score = 0;
  for (let i = 0; i < group.length; i++) {
    for (let j = i + 1; j < group.length; j++) {
      score += pairCost(tracker.getInteractionCount(group[i], group[j]));
    }
  }
  return score;
}
