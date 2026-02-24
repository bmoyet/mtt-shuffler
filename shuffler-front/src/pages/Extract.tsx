const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

export default function Extract() {
  const handleDownload = () => {
    window.location.href = `${API_URL}/download`;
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