import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { MatchupTracker } from '../engine/MatchupTracker';
import { findBestSplit } from '../engine/Optimizer';
import type { Player, PlayerMatrixRow } from '../engine/types';

// ── Persisted shape ────────────────────────────────────────────────────────────

interface PersistedState {
  history: Record<string, number>;
  recordedTournaments: string[][];
  players: Player[];
}

const STORAGE_KEY = 'mtt_shuffler_state';

function loadFromStorage(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as PersistedState;
  } catch { /* ignore corrupt data */ }
  return { history: {}, recordedTournaments: [], players: [] };
}

function saveToStorage(tracker: MatchupTracker, playersMap: Record<string, Player>) {
  const state: PersistedState = {
    history: tracker.history,
    recordedTournaments: tracker.recordedTournaments,
    players: Object.values(playersMap),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function hydrateTracker(state: PersistedState): MatchupTracker {
  const t = new MatchupTracker();
  t.history = { ...state.history };
  t.recordedTournaments = state.recordedTournaments.map(g => [...g]);
  return t;
}

function hydratePlayersMap(state: PersistedState): Record<string, Player> {
  const map: Record<string, Player> = {};
  for (const p of state.players) map[p.name.toLowerCase()] = p;
  return map;
}

// ── Context API ────────────────────────────────────────────────────────────────

interface AppStateContextValue {
  /** GET /matrix equivalent */
  getMatrix: () => PlayerMatrixRow[];

  /** POST /history equivalent — resets and reloads all state */
  initializeHistory: (tournaments: string[][]) => void;

  /** POST /generate equivalent — assigns groups, records them, returns updated matrix */
  generateGroups: (activePlayerNames: string[]) => PlayerMatrixRow[];

  /** GET /download equivalent — triggers browser download of tournaments.txt */
  downloadHistory: () => void;

  /** Increment to re-render consumers after mutations */
  stateVersion: number;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

// ── Provider ───────────────────────────────────────────────────────────────────

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const initial = loadFromStorage();
  const trackerRef = useRef<MatchupTracker>(hydrateTracker(initial));
  const playersMapRef = useRef<Record<string, Player>>(hydratePlayersMap(initial));

  // Bump to force re-renders after mutations
  const [stateVersion, setStateVersion] = useState(0);
  const bump = () => setStateVersion(v => v + 1);

  const getMatrix = useCallback((): PlayerMatrixRow[] => {
    const tracker = trackerRef.current;
    const playersMap = playersMapRef.current;
    const sorted = Object.values(playersMap).sort((a, b) => a.id - b.id);
    return sorted.map(row => ({
      id: row.id,
      name: row.name,
      confrontations: Object.fromEntries(
        sorted.map(col => [
          col.id.toString(),
          row.id === col.id ? -1 : tracker.getInteractionCount(row, col),
        ])
      ),
    }));
  }, []);

  const initializeHistory = useCallback((tournaments: string[][]) => {
    const tracker = new MatchupTracker();
    const playersMap: Record<string, Player> = {};
    let nextId = 1;

    for (const group of tournaments) {
      const groupPlayers: Player[] = [];
      for (const name of group) {
        const key = name.toLowerCase();
        if (!playersMap[key]) {
          playersMap[key] = { id: nextId++, name };
        }
        groupPlayers.push(playersMap[key]);
      }
      if (groupPlayers.length > 1) {
        tracker.recordSession(groupPlayers);
      }
    }

    trackerRef.current = tracker;
    playersMapRef.current = playersMap;
    saveToStorage(tracker, playersMap);
    bump();
  }, []);

  const generateGroups = useCallback((activePlayerNames: string[]): PlayerMatrixRow[] => {
    const tracker = trackerRef.current;
    const playersMap = playersMapRef.current;

    const maxId = Math.max(0, ...Object.values(playersMap).map(p => p.id));
    let nextId = maxId;

    const activePlayers: Player[] = activePlayerNames.map(name => {
      const key = name.toLowerCase();
      if (!playersMap[key]) {
        playersMap[key] = { id: ++nextId, name };
      }
      return playersMap[key];
    });

    const { groupA, groupB } = findBestSplit(activePlayers, tracker, 5000);

    tracker.recordSession(groupA);
    tracker.recordSession(groupB);

    saveToStorage(tracker, playersMap);
    bump();

    // Return the updated full matrix
    const sorted = Object.values(playersMap).sort((a, b) => a.id - b.id);
    return sorted.map(row => ({
      id: row.id,
      name: row.name,
      confrontations: Object.fromEntries(
        sorted.map(col => [
          col.id.toString(),
          row.id === col.id ? -1 : tracker.getInteractionCount(row, col),
        ])
      ),
    }));
  }, []);

  const downloadHistory = useCallback(() => {
    const lines = trackerRef.current.recordedTournaments
      .map(group => group.join(','))
      .join('\n');
    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tournaments.txt';
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  return (
    <AppStateContext.Provider value={{ getMatrix, initializeHistory, generateGroups, downloadHistory, stateVersion }}>
      {children}
    </AppStateContext.Provider>
  );
}

// ── Hook ───────────────────────────────────────────────────────────────────────

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside <AppStateProvider>');
  return ctx;
}
