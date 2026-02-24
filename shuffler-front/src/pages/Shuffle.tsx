import { useState, useEffect, ChangeEvent, useMemo } from 'react';
import { useAppState } from '../context/AppStateContext';
import type { PlayerMatrixRow } from '../engine/types';

interface ShuffleProps {
  onNext: () => void;
}

export default function Shuffle({ onNext }: ShuffleProps) {
  const { getMatrix, generateGroups, stateVersion } = useAppState();

  const [actualMatrix, setActualMatrix] = useState<PlayerMatrixRow[]>(() => getMatrix());
  const [frozenActualMatrix, setFrozenActualMatrix] = useState<PlayerMatrixRow[] | null>(null);
  const [newMatrix, setNewMatrix] = useState<PlayerMatrixRow[]>([]);
  const [viewMode, setViewMode] = useState<'actual' | 'new'>('actual');
  const [participantsText, setParticipantsText] = useState<string>('');
  const [participants, setParticipants] = useState<string[]>([]);
  const [isGenerated, setIsGenerated] = useState<boolean>(false);
  const [showOnlyParticipants, setShowOnlyParticipants] = useState<boolean>(false);

  // Refresh actual matrix whenever global state changes (e.g. after history load)
  useEffect(() => {
    setActualMatrix(getMatrix());
  }, [stateVersion, getMatrix]);

  const handleTextChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setParticipantsText(text);
    
    // Parse text to chips (split by newlines or commas)
    const parsed = text.split(/[\n,]+/)
      .map(s => s.trim())
      .filter(s => s.length > 0);
    
    // Deduplicate
    setParticipants([...new Set(parsed)]);
  };

  const removeParticipant = (name: string) => {
    const newParts = participants.filter(p => p !== name);
    setParticipants(newParts);
    // Update text area to reflect removal? 
    // It's tricky to sync text area back perfectly, so we might just leave the text area as "input source" 
    // and chips as "actual list". But the prompt says "user can remove players by clicking on an X".
    // Let's update the text area to be a newline separated list of the remaining chips.
    setParticipantsText(newParts.join('\n'));
  };

  const handleGenerate = () => {
    if (participants.length < 2) {
      alert("Need at least 2 participants");
      return;
    }
    try {
      // Snapshot the current matrix BEFORE generation mutates the tracker
      const snapshot = getMatrix().map(row => ({ ...row, confrontations: { ...row.confrontations } }));
      const updatedMatrix = generateGroups(participants);
      setFrozenActualMatrix(snapshot);
      setNewMatrix(updatedMatrix);
      setIsGenerated(true);
      setViewMode('new');
      onNext();
    } catch (err) {
      console.error(err);
      alert("Error generating groups");
    }
  };

  const augmentedActualMatrix = useMemo(() => {
    const baseMatrix = frozenActualMatrix ?? actualMatrix;
    const existingNames = new Set(baseMatrix.map(r => r.name.toLowerCase()));
    const missingParticipants = participants.filter(p => !existingNames.has(p.toLowerCase()));

    if (missingParticipants.length === 0) return baseMatrix;

    const newRows: PlayerMatrixRow[] = missingParticipants.map((name, index) => ({
      id: -(index + 1),
      name: name,
      confrontations: {}
    }));

    const allRows = [...baseMatrix, ...newRows];

    return allRows.map(row => {
      const newConfrontations = { ...row.confrontations };
      allRows.forEach(col => {
        const colId = col.id.toString();
        if (newConfrontations[colId] === undefined) {
           newConfrontations[colId] = (row.id === col.id) ? -1 : 0;
        }
      });
      return { ...row, confrontations: newConfrontations };
    });
  }, [actualMatrix, frozenActualMatrix, participants]);

  let matrixToDisplay = viewMode === 'actual' ? augmentedActualMatrix : newMatrix;
  if (showOnlyParticipants && participants.length > 0) {
    matrixToDisplay = matrixToDisplay.filter(p => participants.map(p => p.toLowerCase()).includes(p.name.toLowerCase()));
  }
  matrixToDisplay = [...matrixToDisplay].sort((a, b) => a.name.localeCompare(b.name));

  const allValues = [
    ...actualMatrix.flatMap(row => Object.values(row.confrontations)),
    ...(isGenerated ? newMatrix.flatMap(row => Object.values(row.confrontations)) : [])
  ].filter(v => v !== -1);

  const maxValue = Math.max(1, ...allValues);

  return (
    <div className="page-layout">
      <div className="scrollable-list">
        <div style={{display: 'flex', gap: '10px', marginBottom: '20px', alignItems: 'center'}}>
          <button 
            type="button"
            className={`btn btn-secondary ${viewMode === 'actual' ? 'active' : ''}`}
            onClick={() => setViewMode('actual')}
          >
            Actual Confrontations
          </button>
          <button 
            type="button"
            className={`btn btn-secondary ${viewMode === 'new' ? 'active' : ''}`}
            onClick={() => setViewMode('new')}
            disabled={!isGenerated}
          >
            New Confrontations
          </button>
          <button 
            type="button"
            className="btn btn-secondary"
            onClick={() => setViewMode(prev => prev === 'actual' ? 'new' : 'actual')}
            disabled={!isGenerated}
          >
            Switch View
          </button>
          <label className={`checkbox-container ${showOnlyParticipants ? 'active' : ''} ${participants.length === 0 ? 'disabled' : ''}`}>
            <input 
              type="checkbox"
              checked={showOnlyParticipants}
              onChange={(e) => setShowOnlyParticipants(e.target.checked)}
              disabled={participants.length === 0}
            />
            Filter Participants
          </label>
        </div>

        <div className="matrix-container">
          <table>
            <thead>
              <tr>
                <th>Player</th>
                {matrixToDisplay.map(p => (
                  <th key={p.id} title={`ID: ${p.id}`}>
                    <div className="vertical-header">{p.name}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody key={viewMode}>
              {matrixToDisplay.map(row => (
                <tr key={row.id}>
                  <th title={`ID: ${row.id}`}>{row.name}</th>
                  {matrixToDisplay.map(col => {
                    const val = row.confrontations[col.id.toString()];
                    const intensity = val > 0 ? val / maxValue : 0;
                    const style = val > 0 ? {
                      backgroundColor: `rgba(231, 76, 60, ${intensity})`,
                      color: intensity > 0.5 ? 'white' : 'inherit'
                    } : {};
                    return <td key={col.id} className={val === -1 ? 'self' : ''} style={style}>{val === -1 ? '' : val}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3>Participants</h3>
        <textarea 
          placeholder="Paste list of participants here..." 
          value={participantsText}
          onChange={handleTextChange}
        />

        <div className="chip-container">
          {participants.map(p => (
            <div key={p} className="chip">
              {p}
              <span className="chip-remove" onClick={() => removeParticipant(p)}>×</span>
            </div>
          ))}
        </div>
      </div>

      <div className="fixed-footer">
        <button type="button" className="btn btn-primary" onClick={handleGenerate}>
          Generate Groups
        </button>
      </div>
    </div>
  );
}