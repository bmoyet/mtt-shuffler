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

  for (let i = 0; i < iterations; i++) {
    const shuffled = [...allPlayers].sort(() => Math.random() - 0.5);
    const limit = Math.ceil(allPlayers.length / 2);
    const currentA: Player[] = [];
    const currentB: Player[] = [];

    for (const p of shuffled) {
      if (currentA.length === limit) { currentB.push(p); continue; }
      if (currentB.length === limit) { currentA.push(p); continue; }

      const costA = currentA.reduce((sum, m) => { const c = tracker.getInteractionCount(p, m); return sum + c * c; }, 0);
      const costB = currentB.reduce((sum, m) => { const c = tracker.getInteractionCount(p, m); return sum + c * c; }, 0);

      if (costA <= costB) currentA.push(p);
      else currentB.push(p);
    }

    const totalScore = groupFriction(currentA, tracker) + groupFriction(currentB, tracker);
    if (totalScore < bestScore) {
      bestScore = totalScore;
      bestA = [...currentA];
      bestB = [...currentB];
    }
  }

  return { groupA: bestA, groupB: bestB, score: bestScore };
}

function groupFriction(group: Player[], tracker: MatchupTracker): number {
  let score = 0;
  for (let i = 0; i < group.length; i++) {
    for (let j = i + 1; j < group.length; j++) {
      const c = tracker.getInteractionCount(group[i], group[j]);
      score += c * c;
    }
  }
  return score;
}
