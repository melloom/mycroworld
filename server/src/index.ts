import express from 'express';
import { createServer } from 'http';
import { World, WorldConfig } from './sim/world';
import { Simulation, SimulationConfig } from './sim/tick';
import { SocketManager } from './socket';
import { WorldRulesEngine, DEFAULT_WORLD_RULES } from './sim/worldRules';

const app = express();
const httpServer = createServer(app);
const PORT = process.env.PORT || 3001;

// Initialize world rules engine
const rulesEngine = new WorldRulesEngine(DEFAULT_WORLD_RULES);

// World configuration
const worldConfig: WorldConfig = {
  width: DEFAULT_WORLD_RULES.worldWidth,
  height: DEFAULT_WORLD_RULES.worldHeight,
  foodRegrowthRate: DEFAULT_WORLD_RULES.foodRegrowthTime,
  poisonSpawnRate: DEFAULT_WORLD_RULES.poisonSpawnRate,
  initialFoodCount: Math.floor(DEFAULT_WORLD_RULES.maxFoodOnMap * 0.8), // Start with 80% of max
  rulesEngine: rulesEngine
};

// Simulation configuration
const simConfig: SimulationConfig = {
  tickRate: 10, // ticks per second
  mutationRate: 0.1,
  maxAgents: 200,
  reproductionThreshold: 0.8
};

// Initialize world and simulation
const world = new World(worldConfig);
const simulation = new Simulation(world, simConfig);

// Spawn initial agents
for (let i = 0; i < 20; i++) {
  simulation.spawnAgent();
}

// Setup Socket.IO
const socketManager = new SocketManager(httpServer, simulation);

// Start broadcasting simulation state
socketManager.startBroadcasting(100); // Update every 100ms

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', agents: simulation.agents.size });
});

httpServer.listen(PORT, () => {
  console.log(`Microverse server running on port ${PORT}`);
  console.log(`World size: ${worldConfig.width}x${worldConfig.height}`);
  console.log(`Initial agents: ${simulation.agents.size}`);
});
