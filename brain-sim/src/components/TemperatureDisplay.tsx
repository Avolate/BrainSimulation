import React from 'react';

interface TemperatureDisplayProps {
  temperature: number;
}

const TemperatureDisplay: React.FC<TemperatureDisplayProps> = ({ temperature }) => {
  const getColorAndLabel = () => {
    if (temperature < 35) {
      return { color: '#2196F3', label: 'Ниже нормы' };
    } else if (temperature <= 37.5) {
      return { color: '#4CAF50', label: 'Норма' };
    } else if (temperature <= 38.5) {
      return { color: '#FFEB3B', label: 'Лихорадка (иммунитет усилен, вирус слабеет)' };
    } else if (temperature <= 40) {
      return { color: '#FF9800', label: 'Лихорадка (иммунитет на максимуме, нейроны повреждаются)' };
    } else {
      return { color: '#D32F2F', label: 'Критично (нейроны гибнут, иммунитет разрушается)' };
    }
  };

  const { color, label } = getColorAndLabel();

  const percent = ((temperature - 30) / (42.5 - 30)) * 100;
  const clampedPercent = Math.min(100, Math.max(0, percent));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '140px' }}>
      <div style={{ position: 'relative', width: '40px', height: '200px', backgroundColor: '#ddd', borderRadius: '20px', overflow: 'hidden', border: '2px solid #333' }}>
        <div style={{ position: 'absolute', bottom: 0, width: '100%', height: `${clampedPercent}%`, backgroundColor: color, transition: 'height 0.1s' }} />
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', color: '#fff', fontWeight: 'bold', fontSize: '18px', textShadow: '0 0 4px rgba(0,0,0,0.7)' }}>
          {temperature.toFixed(1)}°
        </div>
      </div>
      
      <div
        style={{
          marginTop: '8px',
          fontSize: '12px',
          fontWeight: 'bold',
          color: color,
          textAlign: 'center',
          width: '100%',
          whiteSpace: 'normal',       
          wordWrap: 'break-word',    
          overflow: 'visible',
        }}
      >
        {label}
      </div>
    </div>
  );
};

export default TemperatureDisplay;