import React from 'react';

interface ControlsProps {
  speed: number;
  onSpeedChange: (speed: number) => void;
  mutationRate: number;
  onMutationRateChange: (rate: number) => void;
  foodRegrowthRate: number;
  onFoodRegrowthRateChange: (rate: number) => void;
  onSpawnAgent: () => void;
  onResetWorld: () => void;
}

export const Controls: React.FC<ControlsProps> = ({
  speed,
  onSpeedChange,
  mutationRate,
  onMutationRateChange,
  foodRegrowthRate,
  onFoodRegrowthRateChange,
  onSpawnAgent,
  onResetWorld
}) => {
  return (
    <div
      style={{
        position: 'fixed',
        bottom: '20px',
        left: '20px',
        width: '300px',
        background: 'rgba(0, 0, 0, 0.9)',
        border: '2px solid #3b82f6',
        borderRadius: '8px',
        padding: '20px',
        color: '#e0e0e0',
        fontFamily: 'monospace',
        zIndex: 1000
      }}
    >
      <h2 style={{ margin: '0 0 15px 0', color: '#3b82f6' }}>Controls</h2>

      <div style={{ marginBottom: '15px' }}>
        <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px' }}>
          Speed: {speed.toFixed(1)}x
        </label>
        <input
          type="range"
          min="0.1"
          max="5"
          step="0.1"
          value={speed}
          onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
          style={{ width: '100%' }}
        />
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px' }}>
          Mutation Rate: {(mutationRate * 100).toFixed(1)}%
        </label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={mutationRate}
          onChange={(e) => onMutationRateChange(parseFloat(e.target.value))}
          style={{ width: '100%' }}
        />
      </div>

      <div style={{ marginBottom: '15px' }}>
        <label style={{ display: 'block', marginBottom: '5px', fontSize: '12px' }}>
          Food Regrowth Rate: {foodRegrowthRate.toFixed(1)}s
        </label>
        <input
          type="range"
          min="1"
          max="20"
          step="0.5"
          value={foodRegrowthRate}
          onChange={(e) => onFoodRegrowthRateChange(parseFloat(e.target.value))}
          style={{ width: '100%' }}
        />
      </div>

      <div style={{ display: 'flex', gap: '10px', flexDirection: 'column' }}>
        <button
          onClick={onSpawnAgent}
          style={{
            background: '#22c55e',
            border: 'none',
            color: 'white',
            padding: '10px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          Spawn Agent
        </button>
        <button
          onClick={onResetWorld}
          style={{
            background: '#ef4444',
            border: 'none',
            color: 'white',
            padding: '10px',
            borderRadius: '4px',
            cursor: 'pointer',
            fontWeight: 'bold'
          }}
        >
          Reset World
        </button>
      </div>
    </div>
  );
};
