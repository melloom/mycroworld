import React, { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Renderer } from './canvas/Renderer';
import { Inspector } from './ui/Inspector';
import { Controls } from './ui/Controls';
import { SimulationState, Agent } from './types';

const TILE_SIZE = 8;
const CANVAS_WIDTH = window.innerWidth;
const CANVAS_HEIGHT = window.innerHeight;

function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [simulationState, setSimulationState] = useState<SimulationState | null>(null);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [speed, setSpeed] = useState(1);
  const [mutationRate, setMutationRate] = useState(0.1);
  const [foodRegrowthRate, setFoodRegrowthRate] = useState(5.0);

  useEffect(() => {
    // Initialize canvas and renderer
    if (canvasRef.current && !rendererRef.current) {
      rendererRef.current = new Renderer(canvasRef.current, {
        tileSize: TILE_SIZE,
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT
      });
    }

    // Connect to server
    socketRef.current = io('http://localhost:3001');

    socketRef.current.on('simulation-state', (state: SimulationState) => {
      setSimulationState(state);
    });

    socketRef.current.on('connect', () => {
      console.log('Connected to server');
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  useEffect(() => {
    // Render loop
    const render = () => {
      if (rendererRef.current && simulationState) {
        rendererRef.current.clear();
        rendererRef.current.renderWorld(
          simulationState.world.grid,
          simulationState.world.grid[0]?.length || 0,
          simulationState.world.grid.length || 0
        );
        rendererRef.current.renderAgents(simulationState.agents, selectedAgent?.id);

        if (selectedAgent) {
          const agent = simulationState.agents.find(a => a.id === selectedAgent.id);
          if (agent) {
            setSelectedAgent(agent);
          }
        }
      }
      animationFrameRef.current = requestAnimationFrame(render);
    };

    animationFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [simulationState, selectedAgent]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current || !rendererRef.current || !simulationState) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Convert screen coordinates to world coordinates
    const cameraX = rendererRef.current.getCameraX();
    const cameraY = rendererRef.current.getCameraY();
    const zoom = rendererRef.current.getZoom();
    const worldX = (x - cameraX) / (TILE_SIZE * zoom);
    const worldY = (y - cameraY) / (TILE_SIZE * zoom);

    // Find nearest agent
    let nearestAgent: Agent | null = null;
    let minDist = Infinity;

    simulationState.agents.forEach(agent => {
      const dx = agent.x - worldX;
      const dy = agent.y - worldY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < minDist && dist < 2) {
        minDist = dist;
        nearestAgent = agent;
      }
    });

    setSelectedAgent(nearestAgent);
  };

  const handleSpawnAgent = () => {
    if (socketRef.current) {
      socketRef.current.emit('spawn-agent');
    }
  };

  const handleResetWorld = () => {
    if (socketRef.current) {
      socketRef.current.emit('reset-world');
    }
  };

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        style={{
          display: 'block',
          cursor: 'crosshair'
        }}
      />
      {selectedAgent && (
        <Inspector
          agent={selectedAgent}
          onClose={() => setSelectedAgent(null)}
        />
      )}
      <Controls
        speed={speed}
        onSpeedChange={setSpeed}
        mutationRate={mutationRate}
        onMutationRateChange={setMutationRate}
        foodRegrowthRate={foodRegrowthRate}
        onFoodRegrowthRateChange={setFoodRegrowthRate}
        onSpawnAgent={handleSpawnAgent}
        onResetWorld={handleResetWorld}
      />
      {simulationState && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            left: '20px',
            background: 'rgba(0, 0, 0, 0.8)',
            padding: '10px',
            borderRadius: '4px',
            color: '#e0e0e0',
            fontFamily: 'monospace',
            fontSize: '12px',
            zIndex: 1000
          }}
        >
          <div>Agents: {simulationState.agents.length}</div>
          <div>Tick: {simulationState.tickCount}</div>
        </div>
      )}
    </div>
  );
}

export default App;
