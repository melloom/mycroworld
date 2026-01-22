export interface AgentDNA {
  aggression: number;
  curiosity: number;
  fear: number;
  socialness: number;
  greed: number;
  loyalty: number;
}

export interface Agent {
  id: string;
  x: number;
  y: number;
  energy: number;
  health: number;
  hunger: number;
  age: number;
  dna: AgentDNA;
  inventory: {
    wood: number;
    stone: number;
    food: number;
    iron?: number;
    crystal?: number;
    berries?: number;
    water?: number;
    tools?: number;
  };
  children: number;
  kills: number;
  generation: number;
  nearbyAgentsCount?: number;
  witnessedDeathsCount?: number;
  family?: {
    parentId?: string;
    childrenCount: number;
    siblingsCount: number;
    lineageId: string;
    familyName?: string;
  };
  lifeEventsCount?: number;
  milestones?: string[];
  lifeSummary?: string;
  reputationScore?: number;
      role?: 'killer' | 'police' | 'helper' | 'defender' | 'neutral' | 'citizen';
      mode?: 'SURVIVE' | 'HUNT' | 'BUILD'; // 🔥 Goal mode
      knownThreatsCount?: number;
      knownHelpersCount?: number;
      tribe?: string;
      brainType?: string;
}

export interface Tile {
  type: 'empty' | 'food' | 'poison' | 'wall' | 'home' | 'tree' | 'rock' | 'berry_bush' | 'crystal' | 'iron_ore' | 'water' | 'farm' | 'tower' | 'gate' | 'storage' | 'workshop';
  x: number;
  y: number;
  ownerId?: string;
}

export interface SimulationState {
  tickCount: number;
  world: {
    grid: Tile[][];
    buildings: Array<{ x: number; y: number; type: string; ownerId?: string }>;
  };
  agents: Agent[];
}
