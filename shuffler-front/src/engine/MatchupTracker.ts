import type { Player } from './types';

export class MatchupTracker {
  /** Key: "smallerId-largerId" → count of games played together */
  history: Record<string, number> = {};

  /** Raw list of recorded tournament groups (player names) for export */
  recordedTournaments: string[][] = [];

  getInteractionCount(p1: Player, p2: Player): number {
    return this.history[this.getKey(p1.id, p2.id)] ?? 0;
  }

  recordSession(group: Player[]): void {
    this.recordedTournaments.push(group.map(p => p.name));
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const key = this.getKey(group[i].id, group[j].id);
        this.history[key] = (this.history[key] ?? 0) + 1;
      }
    }
  }

  private getKey(id1: number, id2: number): string {
    return id1 < id2 ? `${id1}-${id2}` : `${id2}-${id1}`;
  }
}
