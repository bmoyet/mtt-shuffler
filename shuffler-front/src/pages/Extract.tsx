import { useAppState } from '../context/AppStateContext';

export default function Extract() {
  const { downloadHistory } = useAppState();

  const handleDownload = () => {
    downloadHistory();
  };

  return (
    <div className="page-scrollable">
      <h2>Extract Data</h2>
      <p>Download the updated tournament history including the newly generated groups.</p>
      <button className="btn btn-primary" onClick={handleDownload}>
        Download updated tournaments
      </button>
    </div>
  );
}