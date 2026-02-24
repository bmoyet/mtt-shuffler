import { useState, ChangeEvent } from 'react';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

interface InitializeProps {
  onNext: () => void;
}

export default function Initialize({ onNext }: InitializeProps) {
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
      // Parse: each line is a tournament, comma separated
      const parsed = text.split('\n')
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
    // If tournament becomes empty, remove it? Or keep empty? Let's keep it for now or remove if empty
    if (newTournaments[tIndex].length === 0) {
      newTournaments.splice(tIndex, 1);
    }
    setTournaments(newTournaments);
  };

  const handleLoad = async () => {
    try {
      const res = await fetch(`${API_URL}/history`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tournaments)
      });
      if (res.ok) {
        alert('History loaded successfully!');
        onNext();
      } else {
        alert('Failed to load history.');
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to server.');
    }
  };

  return (
    <div className="page-layout">
      <h2>Initialize History</h2>
      
      <div className="file-upload-area">
        <label 
          title="Format: pseudo1,pseudo2,pseudo3 ... (one tournament per line)"
          style={{cursor: 'help', fontWeight: 'bold', display: 'block', marginBottom: '10px'}}
        >
          Load past tournaments (Hover for format)
        </label>
        <input type="file" accept=".txt,.csv" onChange={handleFileUpload} />
      </div>

      {tournaments.length > 0 && (
        <>
          <div className="scrollable-list">
            <h3>Preview ({tournaments.length / 2} tournaments)</h3>
            {tournaments.map((players, tIndex) => (
              <div key={tIndex} className="tournament-card">
                <strong>Tournament {Math.ceil((tIndex + 1) / 2)}{(tIndex + 1) % 2 == 0 ? 'B' : 'A'}</strong>
                <div className="chip-container">
                  {players.map((p, pIndex) => (
                    <div key={pIndex} className="chip">
                      {p}
                      <span className="chip-remove" onClick={() => removePlayer(tIndex, pIndex)}>×</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
          
          <div className="fixed-footer">
            <button className="btn btn-primary" onClick={handleLoad}>
              Load History to Server
            </button>
          </div>
        </>
      )}
    </div>
  );
}