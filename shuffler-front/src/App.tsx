import { useState } from 'react';
import Initialize from './pages/Initialize';
import Shuffle from './pages/Shuffle';
import Extract from './pages/Extract';

function App() {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [maxStep, setMaxStep] = useState<number>(0);

  const handleHistoryLoaded = () => {
    if (maxStep < 1) setMaxStep(1);
    setActiveStep(1);
  };

  const handleGroupsGenerated = () => {
    if (maxStep < 2) setMaxStep(2);
  };

  const renderContent = () => {
    switch (activeStep) {
      case 0: return <Initialize onNext={handleHistoryLoaded} />;
      case 1: return <Shuffle onNext={handleGroupsGenerated} />;
      case 2: return <Extract />;
      default: return <Initialize onNext={handleHistoryLoaded} />;
    }
  };

  const steps = ['Initialize', 'Shuffle', 'Extract'];

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>MTT Shuffler</h1>
      </header>
      
      <div className="stepper-container">
        {steps.map((label, index) => (
          <div 
            key={index} 
            className={`step-item ${index === activeStep ? 'active' : ''} ${index <= maxStep ? 'enabled' : 'disabled'}`}
            onClick={() => index <= maxStep && setActiveStep(index)}
          >
            <div className="step-circle">{index + 1}</div>
            <div className="step-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="content">
        {renderContent()}
      </div>
    </div>
  );
}

export default App;