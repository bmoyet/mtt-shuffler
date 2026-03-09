import { useState, ChangeEvent } from 'react';
import { useAppState } from '../context/AppStateContext';

interface InitializeProps {
  onNext: () => void;
}

export default function Initialize({ onNext }: InitializeProps) {
  const { initializeHistory } = useAppState();
  const [tournaments, setTournaments] = useState<string[][]>([]);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024) {
      alert("File size exceeds the 10KB limit.");
      return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      const parsed = text
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .map(line => line.split(',').map(p => p.trim()).filter(p => p));

      setTournaments(parsed);
    };
    reader.readAsText(file);
  };

  const removePlayer = (tIndex: number, pIndex: number) => {
    const newTournaments = [...tournaments];
    newTournaments[tIndex].splice(pIndex, 1);
    if (newTournaments[tIndex].length === 0) {
      newTournaments.splice(tIndex, 1);
    }
    setTournaments(newTournaments);
  };

  const handleLoad = () => {
    initializeHistory(tournaments);
    alert('History loaded successfully!');
    onNext();
  };

  const handleStartFresh = () => {
    initializeHistory([]);
    onNext();
  };

  return (
    <div className="page-layout">
      <h2>Initialize History</h2>

      <div className="file-upload-area">
        <label style={{ fontWeight: 'bold', display: 'block', marginBottom: '6px' }}>
          Load past tournaments
        </label>
        <p style={{ margin: '0 0 10px', fontSize: '0.85em', color: '#888', lineHeight: '1.5' }}>
          Expected format: one tournament per line, players separated by commas.<br />
          <code>player1,player2,player3,player4</code><br />
          <code>playerA,playerB,playerC,playerD</code>
        </p>
        <input type="file" accept=".txt,.csv" onChange={handleFileUpload} />
      </div>

      <div style={{ marginTop: '12px' }}>
        <button className="btn btn-secondary" onClick={handleStartFresh}>
          Start Fresh (No History)
        </button>
      </div>

      {tournaments.length > 0 && (
        <>
          <div className="scrollable-list">
            <h3>Preview ({tournaments.length / 2} tournaments)</h3>
            {tournaments.map((players, tIndex) => (
              <div key={tIndex} className="tournament-card">
                <strong>
                  Tournament {Math.ceil((tIndex + 1) / 2)}
                  {(tIndex + 1) % 2 === 0 ? 'B' : 'A'}
                </strong>
                <div className="chip-container">
                  {players.map((p, pIndex) => (
                    <div key={pIndex} className="chip">
                      {p}
                      <span className="chip-remove" onClick={() => removePlayer(tIndex, pIndex)}>
                        ×
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="fixed-footer">
            <button className="btn btn-primary" onClick={handleLoad}>
              Load History
            </button>
          </div>
        </>
      )}
    </div>
  );
}