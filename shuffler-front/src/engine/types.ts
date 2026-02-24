export interface Player {
  id: number;
  name: string;
}

export interface PlayerMatrixRow {
  id: number;
  name: string;
  confrontations: Record<string, number>;
}
