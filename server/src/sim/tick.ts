import { World } from './world';
import { Agent } from './agent';
import { WorldRulesEngine } from './worldRules';
import { AgentSurvivalEngine, DEFAULT_AGENT_SURVIVAL_RULES } from './agentRules';
import { ReputationSystem } from './reputation';
import { BrainArchive } from './brainArchive';
import { MicrocodeInterpreter, MicrocodeProgram, MicrocodeInstruction } from './microcode';

/**
 * Helper functions for simple brain-based movement
 */

/**
 * Find nearest target in grid (simple Manhattan distance)
 */
function findNearest(
  world: World,
  sx: number,
  sy: number,
  targetType: 'food' | 'poison',
  radius: number = 6
): { x: number; y: number; dx: number; dy: number; dist: number } | null {
  const agentX = Math.floor(sx);
  const agentY = Math.floor(sy);
  let best: { x: number; y: number; dx: number; dy: number; dist: number } | null = null;

  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const x = agentX + dx;
      const y = agentY + dy;
      const tile = world.getTile(x, y);
      
      if (!tile || tile.type !== targetType) continue;

      const dist = Math.abs(dx) + Math.abs(dy); // Manhattan distance
      if (!best || dist < best.dist) {
        best = { x, y, dx, dy, dist };
      }
    }
  }

  return best;
}

/**
 * Return a single-step direction toward dx/dy
 */
function dirTo(dx: number, dy: number): { dx: number; dy: number } {
  if (Math.abs(dx) > Math.abs(dy)) {
    return { dx: Math.sign(dx), dy: 0 };
  }
  return { dx: 0, dy: Math.sign(dy) };
}

/**
 * Return opposite direction (for fleeing)
 */
function oppositeDir(dx: number, dy: number): { dx: number; dy: number } {
  if (Math.abs(dx) > Math.abs(dy)) {
    return { dx: -Math.sign(dx), dy: 0 };
  }
  return { dx: 0, dy: -Math.sign(dy) };
}

/**
 * Simple brain generator (drop-in replacement)
 */
function makeSimpleBrain(): MicrocodeProgram {
  return {
    instructions: [
      { when: 'ENERGY_LT', value: 55, action: 'SEEK_FOOD', weight: 3.0 },
      { when: 'POISON_NEAR', value: 2, action: 'AVOID_POISON', weight: 4.0 },
      // 🔥 v4: Function calls
      { when: 'ENERGY_LT', value: 50, action: 'CALL FIND_FOOD', weight: 3.0 },
      { when: 'POISON_NEAR', value: 2, action: 'CALL ESCAPE', weight: 4.0 },
      { when: 'TRUE', value: 0, action: 'WANDER', weight: 1.0 }
    ],
    functions: [
      {
        name: 'FIND_FOOD',
        instructions: [
          { when: 'FOOD_SEEN', value: 0, action: 'MOVE_TOWARD_FOOD', weight: 3.0 },
          { when: 'FOOD_MEMORY', value: 20, action: 'SEEK_FOOD', weight: 2.0 },
          { when: 'TRUE', value: 0, action: 'RANDOM_MOVE', weight: 1.0 },
          { when: 'TRUE', value: 0, action: 'RETURN', weight: 0.1 }
        ]
      },
      {
        name: 'ESCAPE',
        instructions: [
          { when: 'POISON_NEAR', value: 2, action: 'FLEE', weight: 4.0 },
          { when: 'ENEMY_NEAR', value: 2, action: 'FLEE', weight: 3.5 },
          { when: 'TRUE', value: 0, action: 'RANDOM_MOVE', weight: 1.0 },
          { when: 'TRUE', value: 0, action: 'RETURN', weight: 0.1 }
        ]
      }
    ],
    fitness: 0,
    generation: 0
  };
}

/**
 * Helper: Clamp value between min and max
 */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Helper: Random integer
 */
function randInt(max: number): number {
  return Math.floor(Math.random() * max);
}

/**
 * Helper: Random range
 */
function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Generate a random rule
 */
function randomRule(): MicrocodeInstruction {
  const options = [
    { when: 'ENERGY_LT', value: 50, action: 'SEEK_FOOD' },
    { when: 'POISON_NEAR', value: 2, action: 'AVOID_POISON' },
    { when: 'FOOD_SEEN', value: 0, action: 'SEEK_FOOD' }
  ];
  const base = options[randInt(options.length)];
  return { ...base, weight: clamp(1 + Math.random() * 3, 0.2, 6) };
}

/**
 * Mutate brain rules (evolution system)
 * When agents reproduce, their brain code evolves
 */
function mutateBrain(brain: MicrocodeInstruction[]): MicrocodeInstruction[] {
  const copy = brain.map(r => ({ ...r }));

  const r = Math.random();

  // 1) Tweak threshold/weight (45% chance)
  if (r < 0.45) {
    const i = randInt(copy.length);
    copy[i].weight = clamp(copy[i].weight + randRange(-0.4, 0.4), 0.2, 6);
    if (copy[i].when === 'ENERGY_LT') {
      copy[i].value = clamp(copy[i].value + randRange(-8, 8), 10, 120);
    }
    if (copy[i].when === 'POISON_NEAR') {
      copy[i].value = clamp(copy[i].value + randRange(-1, 1), 1, 6);
    }
  }

  // 2) Swap order (priority shift) (25% chance)
  else if (r < 0.7 && copy.length >= 2) {
    const a = randInt(copy.length);
    const b = randInt(copy.length);
    if (a !== b) {
      const tmp = copy[a];
      copy[a] = copy[b];
      copy[b] = tmp;
    }
  }

  // 3) Add a rule (18% chance)
  else if (r < 0.88 && copy.length < 6) {
    copy.push(randomRule());
  }

  // 4) Remove a rule (12% chance, but never remove TRUE fallback)
  else if (copy.length > 2) {
    const removable = copy.filter(x => x.when !== 'TRUE');
    if (removable.length > 0) {
      const pick = removable[randInt(removable.length)];
      const index = copy.indexOf(pick);
      if (index > -1) {
        copy.splice(index, 1);
      }
    }
  }

  // Always ensure fallback exists
  if (!copy.some(x => x.when === 'TRUE')) {
    copy.push({ when: 'TRUE', value: 0, action: 'WANDER', weight: 1.0 });
  }

  return copy;
}

/**
 * Helper: Clamp value between min and max
 */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Helper: Random integer
 */
function randInt(max: number): number {
  return Math.floor(Math.random() * max);
}

/**
 * Helper: Random range
 */
function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Generate a random rule
 */
function randomRule(): MicrocodeInstruction {
  const options = [
    { when: 'ENERGY_LT', value: 50, action: 'SEEK_FOOD' },
    { when: 'POISON_NEAR', value: 2, action: 'AVOID_POISON' },
    { when: 'FOOD_SEEN', value: 0, action: 'SEEK_FOOD' }
  ];
  const base = options[randInt(options.length)];
  return { ...base, weight: clamp(1 + Math.random() * 3, 0.2, 6) };
}

/**
 * Mutate brain rules (evolution system)
 * When agents reproduce, their brain code evolves
 */
function mutateBrain(brain: MicrocodeInstruction[]): MicrocodeInstruction[] {
  const copy = brain.map(r => ({ ...r }));

  const r = Math.random();

  // 1) Tweak threshold/weight (45% chance)
  if (r < 0.45) {
    const i = randInt(copy.length);
    copy[i].weight = clamp(copy[i].weight + randRange(-0.4, 0.4), 0.2, 6);
    if (copy[i].when === 'ENERGY_LT') {
      copy[i].value = clamp(copy[i].value + randRange(-8, 8), 10, 120);
    }
    if (copy[i].when === 'POISON_NEAR') {
      copy[i].value = clamp(copy[i].value + randRange(-1, 1), 1, 6);
    }
  }

  // 2) Swap order (priority shift) (25% chance)
  else if (r < 0.7 && copy.length >= 2) {
    const a = randInt(copy.length);
    const b = randInt(copy.length);
    if (a !== b) {
      const tmp = copy[a];
      copy[a] = copy[b];
      copy[b] = tmp;
    }
  }

  // 3) Add a rule (18% chance)
  else if (r < 0.88 && copy.length < 6) {
    copy.push(randomRule());
  }

  // 4) Remove a rule (12% chance, but never remove TRUE fallback)
  else if (copy.length > 2) {
    const removable = copy.filter(x => x.when !== 'TRUE');
    if (removable.length > 0) {
      const pick = removable[randInt(removable.length)];
      const index = copy.indexOf(pick);
      if (index > -1) {
        copy.splice(index, 1);
      }
    }
  }

  // Always ensure fallback exists
  if (!copy.some(x => x.when === 'TRUE')) {
    copy.push({ when: 'TRUE', value: 0, action: 'WANDER', weight: 1.0 });
  }

  return copy;
}

/**
 * Score a rule (simple scoring system)
 */
function scoreRule(
  rule: MicrocodeInstruction,
  agent: Agent,
  nearestFood: { x: number; y: number; dx: number; dy: number; dist: number } | null,
  nearestPoison: { x: number; y: number; dx: number; dy: number; dist: number } | null
): number {
  const base = rule.weight;

  switch (rule.when) {
    case 'ENERGY_LT':
      return agent.energy < rule.value ? base : -999;

    case 'FOOD_SEEN':
    case 'FOOD_DISTANCE':
      return nearestFood ? base : -999;

    case 'POISON_NEAR':
    case 'POISON_DISTANCE':
      if (!nearestPoison) return -999;
      return nearestPoison.dist <= rule.value ? base : -999;

    case 'TRUE':
    case 'ALWAYS':
      return base;

    default:
      return -999;
  }
}

/**
 * Convert action to movement (simple 4-directional)
 */
function actionToMove(
  action: string,
  agent: Agent,
  nearestFood: { x: number; y: number; dx: number; dy: number; dist: number } | null,
  nearestPoison: { x: number; y: number; dx: number; dy: number; dist: number } | null,
  world: World
): { dx: number; dy: number } | null {
  const dirs = [
    { dx: 1, dy: 0 },
    { dx: -1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: 0, dy: -1 }
  ];

  if (action === 'SEEK_FOOD' || action === 'MOVE_TOWARD_FOOD') {
    // Go to nearest food if seen, else go to remembered food
    if (nearestFood) {
      return dirTo(nearestFood.dx, nearestFood.dy);
    }

    // Use memory if available
    if (agent.memory.lastFoodLocation) {
      const dx = agent.memory.lastFoodLocation.x - agent.x;
      const dy = agent.memory.lastFoodLocation.y - agent.y;
      return dirTo(dx, dy);
    }

    return dirs[Math.floor(Math.random() * dirs.length)];
  }

  if (action === 'AVOID_POISON' || action === 'FLEE' || action === 'FLEE_FROM_DANGER') {
    if (nearestPoison) {
      return oppositeDir(nearestPoison.dx, nearestPoison.dy);
    }
    return dirs[Math.floor(Math.random() * dirs.length)];
  }

  if (action === 'REST' || action === 'RESTORE_ENERGY') {
    // Don't move, save tiny energy
    agent.energy += 0.15;
    return null;
  }

  // WANDER, EXPLORE, RANDOM_MOVE
  return dirs[Math.floor(Math.random() * dirs.length)];
}

export interface SimulationConfig {
  tickRate: number; // ticks per second
  mutationRate: number;
  maxAgents: number;
  reproductionThreshold: number;
}

export class Simulation {
  public world: World;
  public agents: Map<string, Agent>;
  public config: SimulationConfig;
  public survivalEngine: AgentSurvivalEngine;
  public reputationSystem: ReputationSystem;
  public brainArchive: BrainArchive;
  private lastTick: number;
  private tickCount: number;

  constructor(world: World, config: SimulationConfig) {
    this.world = world;
    this.agents = new Map();
    this.config = config;
    this.survivalEngine = new AgentSurvivalEngine(DEFAULT_AGENT_SURVIVAL_RULES);
    this.reputationSystem = new ReputationSystem();
    this.brainArchive = new BrainArchive();
    this.lastTick = Date.now();
    this.tickCount = 0;
  }

  public addAgent(agent: Agent): void {
    this.agents.set(agent.id, agent);
  }

  public removeAgent(agentId: string): void {
    this.agents.delete(agentId);
  }

  public spawnAgent(x?: number, y?: number): Agent {
    const id = `agent_${Date.now()}_${Math.random()}`;
    const spawnX = x ?? Math.floor(Math.random() * this.world.config.width);
    const spawnY = y ?? Math.floor(Math.random() * this.world.config.height);
    
    const maxEnergy = this.world.rulesEngine.getRules().maxHealth; // Use maxHealth as maxEnergy
    
    // Use simple brain for new agents (can be overridden)
    const simpleBrain: MicrocodeProgram = {
      instructions: makeSimpleBrain(),
      fitness: 0,
      generation: 0
    };
    
    const agent = new Agent(id, spawnX, spawnY, undefined, simpleBrain, 0, maxEnergy, undefined, undefined, this.tickCount);
    this.addAgent(agent);
    return agent;
  }

  public tick(): void {
    const now = Date.now();
    const deltaTime = (now - this.lastTick) / 1000; // Convert to seconds
    this.lastTick = now;
    this.tickCount++;

    // Update world
    this.world.update(deltaTime);

    // Update and process each agent
    const agentsToRemove: Array<{ id: string; x: number; y: number; cause: 'starvation' | 'poison' | 'low_health' | 'low_energy' | 'unknown' }> = [];
    const agentsToAdd: Agent[] = [];

    const rulesEngine = this.world.rulesEngine;
    const allAgents = Array.from(this.agents.values());

    // First pass: Update agent stats and detect deaths
    for (const agent of allAgents) {
      // Update agent stats (applies world rules)
      agent.update(deltaTime, rulesEngine);

      // Update community awareness - see nearby agents (with energy-based range decay)
      const otherAgents = allAgents.filter(a => a.id !== agent.id).map(a => ({ id: a.id, x: a.x, y: a.y }));
      const awarenessRange = this.survivalEngine.getAwarenessRange(agent);
      agent.updateNearbyAgents(otherAgents, awarenessRange);
      
      // Update starvation timer for survival tracking
      this.survivalEngine.updateStarvationTimer(agent.id, agent.hunger, deltaTime);

      // Check if agent is alive (using survival rules)
      if (!agent.isAlive(this.survivalEngine)) {
        // Determine cause of death based on survival rules
        let cause: 'starvation' | 'poison' | 'low_health' | 'low_energy' | 'killed' | 'unknown' = 'unknown';
        const status = this.survivalEngine.getSurvivalStatus(agent);
        if (status === 'STARVING' || agent.hunger >= 70) cause = 'starvation';
        else if (agent.health <= 0) {
          // Check if killed by another agent
          if (agent.memory.lastDamageFrom) {
            cause = 'killed';
            const killerId = agent.memory.lastDamageFrom;
            const killer = this.agents.get(killerId);
            if (killer) {
              // Get witnesses
              const witnesses = agent.memory.nearbyAgents.map(n => n.id);
              this.reputationSystem.recordKill(killerId, agent.id, this.tickCount, witnesses);
              killer.kills++;
              killer.reputationScore -= 20;
              if (killer.reputationScore < -30) {
                killer.role = 'killer';
              }
            }
          } else {
            cause = 'low_health';
          }
        }
        else if (agent.energy <= 0) cause = 'low_energy';
        
        // Reset starvation timer when agent dies
        this.survivalEngine.resetStarvationTimer(agent.id);
        
        agentsToRemove.push({
          id: agent.id,
          x: agent.x,
          y: agent.y,
          cause
        });
        continue;
      }

      // Update reputation from system
      const rep = this.reputationSystem.getReputation(agent.id);
      agent.reputationScore = rep.reputationScore;
      agent.role = rep.role || 'citizen';
      
      // Learn about known threats and helpers
      const knownKillers = this.reputationSystem.getKnownKillers();
      knownKillers.forEach(killerId => {
        agent.learnReputation(killerId, true, false);
      });
      
      // Execute microcode program to make decisions
      // Option 1: Use simple brain-based movement (drop-in replacement)
      // Uncomment the line below to use simple brain instead of full microcode:
      // this.stepAgentSimple(agent, deltaTime, rulesEngine);
      
      // Option 2: Use full microcode system (current default)
      const microcodeDecision = this.executeMicrocode(agent, allAgents, rulesEngine);
      if (microcodeDecision) {
        this.executeMicrocodeDecision(agent, microcodeDecision, deltaTime, rulesEngine, allAgents);
      } else {
        // Fallback to rule-based decision making
        this.processAgentDecision(agent, deltaTime, rulesEngine, allAgents);
      }

      // Check for reproduction (applies world rules)
      if (agent.canReproduce(rulesEngine) && this.agents.size < this.config.maxAgents) {
        const maxEnergy = rulesEngine.getRules().maxHealth;
        
        // Create child with basic reproduction
        const child = agent.reproduce(this.config.mutationRate, maxEnergy, this.tickCount);
        
        // 🧬 MUTATE BRAIN: Evolve the brain code (drop-in mutation system)
        const mutatedBrainInstructions = mutateBrain(agent.brain.instructions);
        child.brain = {
          instructions: mutatedBrainInstructions,
          fitness: 0,
          generation: child.brain.generation,
          parentId: agent.id
        };
        
        // Link siblings - find other children of the same parent
        if (agent.family.parentId) {
          const parent = allAgents.find(a => a.id === agent.family.parentId);
          if (parent) {
            // Add all existing siblings to the new child
            parent.family.childrenIds.forEach(siblingId => {
              if (siblingId !== child.id) {
                child.addSibling(siblingId);
                // Also update existing siblings
                const sibling = allAgents.find(a => a.id === siblingId);
                if (sibling) {
                  sibling.addSibling(child.id);
                }
              }
            });
          }
        }
        
        // Apply reproduction cost (energy + health)
        const reproductionCost = rulesEngine.getReproductionCost();
        agent.energy -= reproductionCost.energy;
        if (reproductionCost.health > 0) {
          agent.takeDamage(reproductionCost.health);
        }
        agentsToAdd.push(child);
      }
    }

    // COMMUNITY AWARENESS: Notify nearby agents of deaths
    for (const deadAgent of agentsToRemove) {
      for (const livingAgent of this.agents.values()) {
        const dx = deadAgent.x - livingAgent.x;
        const dy = deadAgent.y - livingAgent.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // If agent is within awareness range, they witness the death
        if (distance <= 5) {
          livingAgent.witnessDeath(
            { id: deadAgent.id, x: deadAgent.x, y: deadAgent.y },
            deadAgent.cause,
            this.tickCount
          );
        }
      }
    }

    // COMMUNITY SIGNALS: Agents share information
    this.processCommunitySignals(allAgents);

    // Remove dead agents
    agentsToRemove.forEach(dead => this.removeAgent(dead.id));

    // Add new agents
    agentsToAdd.forEach(agent => this.addAgent(agent));
  }

  /**
   * Process community signals - agents share food/danger info
   */
  private processCommunitySignals(agents: Agent[]): void {
    for (const agent of agents) {
      if (!agent.isAlive()) continue;

      // Agents with high socialness share information
      if (agent.dna.socialness > 0.5 && agent.memory.nearbyAgents.length > 0) {
        // Share food location if found recently
        if (agent.memory.lastFoodSeenAt && agent.hunger < 50) {
          const signal = agent.sendSignal('food', agent.memory.lastFoodSeenAt);
          
          // Broadcast to nearby agents
          for (const nearby of agent.memory.nearbyAgents) {
            const otherAgent = agents.find(a => a.id === nearby.id);
            if (otherAgent && otherAgent.isAlive() && otherAgent.dna.socialness > 0.3) {
              otherAgent.receiveSignal(signal.from, signal.type as any, signal.location, this.tickCount);
            }
          }
        }

        // Share danger if detected
        const nearbyDanger = this.findNearbyDanger(agent, 3);
        if (nearbyDanger && agent.dna.fear > 0.4) {
          const signal = agent.sendSignal('danger', { x: nearbyDanger.x, y: nearbyDanger.y });
          
          for (const nearby of agent.memory.nearbyAgents) {
            const otherAgent = agents.find(a => a.id === nearby.id);
            if (otherAgent && otherAgent.isAlive()) {
              otherAgent.receiveSignal(signal.from, signal.type as any, signal.location, this.tickCount);
            }
          }
        }
      }
    }
  }

  private processAgentDecision(agent: Agent, deltaTime: number, rulesEngine: WorldRulesEngine, allAgents: Agent[]): void {
    // BASIC SURVIVAL RULES: Get survival priority
    const survivalPriority = this.survivalEngine.getSurvivalPriority(agent);
    const isCritical = this.survivalEngine.isCritical(agent);
    
    // COMMUNITY AWARENESS: Check for signals from other agents
    const foodSignal = agent.memory.communitySignals.find(s => s.type === 'food' && (this.tickCount - s.tick) < 20);
    const dangerSignal = agent.memory.communitySignals.find(s => s.type === 'danger' && (this.tickCount - s.tick) < 10);
    
    // COMMUNITY AWARENESS: Avoid areas where deaths occurred (if high fear)
    const nearestDeath = agent.getNearestDeath(this.tickCount);
    const shouldAvoidDeathArea = nearestDeath && agent.shouldAvoidLocation(nearestDeath.location.x, nearestDeath.location.y, this.tickCount);

    // BASIC SURVIVAL: Use survival engine detection range (with energy-based decay)
    const detectionRange = this.survivalEngine.getDetectionRange(agent);
    const nearbyFood = this.findNearbyFood(agent, detectionRange);
    const nearbyDanger = this.findNearbyDanger(agent, detectionRange);

    // EMERGENT ROLES: Check for role-based behaviors
    
    // KILLER BEHAVIOR: Attack nearby agents if aggressive
    if (agent.role === 'killer' || (agent.dna.aggression > 0.7 && agent.energy > 30)) {
      const nearbyTarget = agent.memory.nearbyAgents
        .filter(n => {
          const other = allAgents.find(a => a.id === n.id);
          return other && other.isAlive() && !agent.isFamily(other.id) && n.distance < 1.5;
        })
        .sort((a, b) => a.distance - b.distance)[0];
      
      if (nearbyTarget) {
        const target = allAgents.find(a => a.id === nearbyTarget.id);
        if (target && agent.attack(target, 15, this.tickCount)) {
          // Attack successful
          return;
        }
      }
    }
    
    // POLICE BEHAVIOR: Hunt known killers
    if (agent.role === 'police' || (agent.dna.loyalty > 0.6 && agent.dna.aggression > 0.4)) {
      const nearbyKiller = agent.memory.nearbyAgents
        .filter(n => agent.knownThreats.includes(n.id) || this.reputationSystem.isKnownThreat(n.id))
        .sort((a, b) => a.distance - b.distance)[0];
      
      if (nearbyKiller && nearbyKiller.distance < 2) {
        const killer = allAgents.find(a => a.id === nearbyKiller.id);
        if (killer && killer.isAlive()) {
          // Move towards killer to stop them
          const dx = killer.x - agent.x;
          const dy = killer.y - agent.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0 && dist < 2) {
            agent.move((dx / dist) * agent.speed * deltaTime, (dy / dist) * agent.speed * deltaTime, rulesEngine);
            // Try to stop killer (could attack or block)
            if (dist < 1) {
              this.reputationSystem.recordProtection(agent.id, 'community', this.tickCount);
              agent.incrementProtected();
            }
          }
        }
      }
    }
    
    // HELPER BEHAVIOR: Help agents in need
    if (agent.role === 'helper' || (agent.dna.socialness > 0.7 && agent.dna.loyalty > 0.5)) {
      const agentInNeed = agent.memory.nearbyAgents
        .filter(n => {
          const other = allAgents.find(a => a.id === n.id);
          return other && other.isAlive() && 
                 (other.health < 30 || other.hunger > 60 || other.energy < 20) &&
                 !agent.knownThreats.includes(n.id);
        })
        .sort((a, b) => a.distance - b.distance)[0];
      
      if (agentInNeed && agentInNeed.distance < 2) {
        const needy = allAgents.find(a => a.id === agentInNeed.id);
        if (needy) {
          // Move towards and help
          const dx = needy.x - agent.x;
          const dy = needy.y - agent.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0) {
            agent.move((dx / dist) * agent.speed * deltaTime * 0.5, (dy / dist) * agent.speed * deltaTime * 0.5, rulesEngine);
            if (dist < 1) {
              if (needy.hunger > 50 && agent.inventory.food > 0) {
                agent.help(needy, 'food', this.tickCount);
                this.reputationSystem.recordHelp(agent.id, needy.id, this.tickCount);
              } else if (needy.health < 30 && agent.health > 50) {
                agent.help(needy, 'healing', this.tickCount);
                this.reputationSystem.recordHelp(agent.id, needy.id, this.tickCount);
              }
            }
          }
        }
      }
    }

    // Priority 1: Avoid danger (including death areas and poison)
    if (nearbyDanger && agent.dna.fear > 0.5) {
      // Flee from poison
      const dx = agent.x - nearbyDanger.x;
      const dy = agent.y - nearbyDanger.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0) {
        agent.move((dx / dist) * agent.speed * deltaTime, (dy / dist) * agent.speed * deltaTime, rulesEngine);
      }
    } else if (shouldAvoidDeathArea && agent.dna.fear > 0.4) {
      // COMMUNITY AWARENESS: Avoid death locations
      const dx = agent.x - nearestDeath!.location.x;
      const dy = agent.y - nearestDeath!.location.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0) {
        agent.move((dx / dist) * agent.speed * deltaTime, (dy / dist) * agent.speed * deltaTime, rulesEngine);
      }
    } else if (dangerSignal && dangerSignal.location && agent.dna.fear > 0.3) {
      // COMMUNITY AWARENESS: React to danger signals from others
      const dx = agent.x - dangerSignal.location.x;
      const dy = agent.y - dangerSignal.location.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0 && dist < 8) {
        agent.move((dx / dist) * agent.speed * deltaTime, (dy / dist) * agent.speed * deltaTime, rulesEngine);
      }
    }
    // Priority 2: Find food (including from community signals)
    else if (nearbyFood && agent.hunger > 30) {
      // Move towards nearby food
      const dx = nearbyFood.x - agent.x;
      const dy = nearbyFood.y - agent.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0) {
        agent.move((dx / dist) * agent.speed * deltaTime, (dy / dist) * agent.speed * deltaTime, rulesEngine);
        
        // BASIC SURVIVAL: Eat if close enough (auto-eat if enabled)
        if (dist < 1) {
          const tile = this.world.consumeTile(Math.floor(agent.x), Math.floor(agent.y));
          if (tile === 'food') {
            const foodValue = rulesEngine.getFoodValue();
            const maxEnergy = rulesEngine.getRules().maxHealth;
            
            // Auto-eat if survival rules allow
            if (this.survivalEngine.shouldAutoEat(agent) || survivalPriority === 'food') {
              agent.eat(foodValue, maxEnergy, this.tickCount);
              agent.memory.lastFoodSeenAt = { x: nearbyFood.x, y: nearbyFood.y };
            }
          } else if (tile === 'poison') {
            // BASIC SURVIVAL: Auto-flee from poison if enabled
            if (this.survivalEngine.shouldAutoFlee({ fear: agent.dna.fear, health: agent.health })) {
              agent.takeDamage(rulesEngine.getPoisonDamage(), undefined, this.tickCount, 'poison');
            }
          }
        }
      }
    } else if (foodSignal && foodSignal.location && agent.hunger > 40 && agent.dna.socialness > 0.3) {
      // COMMUNITY AWARENESS: Follow food signals from other agents
      const dx = foodSignal.location.x - agent.x;
      const dy = foodSignal.location.y - agent.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0 && dist < 10) {
        agent.move((dx / dist) * agent.speed * deltaTime, (dy / dist) * agent.speed * deltaTime, rulesEngine);
      }
    }
    // Priority 3: Collect materials (if not in immediate danger and has space)
    else if (agent.hunger < 60 && agent.health > 40 && agent.energy > 30) {
      // Check if on a material resource
      if (this.world.hasMaterial(Math.floor(agent.x), Math.floor(agent.y))) {
        agent.harvestMaterial(this.world, this.tickCount);
      } else {
        // Look for nearby materials - prioritize based on needs
        let targetMaterial = null;
        
        // Priority: berries (food), water (health), then materials
        if (agent.hunger > 40) {
          targetMaterial = this.world.findNearbyMaterial(agent.x, agent.y, detectionRange, 'berry_bush');
        }
        if (!targetMaterial && agent.health < 70) {
          targetMaterial = this.world.findNearbyMaterial(agent.x, agent.y, detectionRange, 'water');
        }
        if (!targetMaterial && agent.inventory.wood < 3) {
          targetMaterial = this.world.findNearbyMaterial(agent.x, agent.y, detectionRange, 'tree');
        }
        if (!targetMaterial && agent.inventory.stone < 2) {
          targetMaterial = this.world.findNearbyMaterial(agent.x, agent.y, detectionRange, 'rock');
        }
        if (!targetMaterial && agent.inventory.iron < 1) {
          targetMaterial = this.world.findNearbyMaterial(agent.x, agent.y, detectionRange, 'iron_ore');
        }
        if (!targetMaterial) {
          // Look for any material
          targetMaterial = this.world.findNearbyMaterial(agent.x, agent.y, detectionRange);
        }
        
        if (targetMaterial) {
          const dx = targetMaterial.x - agent.x;
          const dy = targetMaterial.y - agent.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0) {
            agent.move((dx / dist) * agent.speed * deltaTime, (dy / dist) * agent.speed * deltaTime, rulesEngine);
          }
        }
      }
    }
    // Priority 4: Build structures (if has materials and safe)
    else if (agent.hunger < 50 && agent.health > 50 && agent.energy > 40) {
      // Build home if has materials and no safe zone
      if (!agent.memory.safeZone && agent.inventory.wood >= 2 && agent.inventory.stone >= 1) {
        if (agent.buildStructure(this.world, 'home', this.tickCount)) {
          return;
        }
      }
      // Build farm if has materials (produces food)
      else if (agent.inventory.wood >= 1 && agent.inventory.stone >= 1 && agent.dna.curiosity > 0.5) {
        if (agent.buildStructure(this.world, 'farm', this.tickCount)) {
          return;
        }
      }
      // Build storage if has materials (store resources)
      else if (agent.inventory.wood >= 2 && agent.inventory.stone >= 1 && agent.inventory.wood + agent.inventory.stone + agent.inventory.iron > 5) {
        if (agent.buildStructure(this.world, 'storage', this.tickCount)) {
          return;
        }
      }
      // Build tower if has advanced materials (defense)
      else if (agent.inventory.wood >= 3 && agent.inventory.stone >= 2 && agent.inventory.iron >= 1 && agent.dna.loyalty > 0.6) {
        if (agent.buildStructure(this.world, 'tower', this.tickCount)) {
          return;
        }
      }
      // Build workshop if has advanced materials (crafting)
      else if (agent.inventory.wood >= 3 && agent.inventory.stone >= 2 && agent.inventory.iron >= 1 && agent.dna.curiosity > 0.6) {
        if (agent.buildStructure(this.world, 'workshop', this.tickCount)) {
          return;
        }
      }
      // Build wall if has wood and wants to protect area
      else if (agent.inventory.wood >= 1 && agent.dna.loyalty > 0.5 && agent.memory.safeZone) {
        const safeZone = agent.memory.safeZone;
        const dx = safeZone.x - agent.x;
        const dy = safeZone.y - agent.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < 3 && dist > 1) {
          const buildX = Math.floor(agent.x + (dx / dist));
          const buildY = Math.floor(agent.y + (dy / dist));
          const tile = this.world.getTile(buildX, buildY);
          if (tile && tile.type === 'empty') {
            agent.buildStructure(this.world, 'wall', this.tickCount);
          }
        }
      }
      // Build gate if has materials (entrance to territory)
      else if (agent.inventory.wood >= 2 && agent.inventory.stone >= 1 && agent.memory.safeZone) {
        const safeZone = agent.memory.safeZone;
        const dx = safeZone.x - agent.x;
        const dy = safeZone.y - agent.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < 2) {
          agent.buildStructure(this.world, 'gate', this.tickCount);
        }
      }
    }
    // Priority 5: Community gathering (if social and safe)
    else if (agent.memory.nearbyAgents.length > 0 && agent.dna.socialness > 0.6 && agent.hunger < 50 && agent.health > 50) {
      // Move towards nearby agents (community building)
      const nearest = agent.memory.nearbyAgents.reduce((prev, curr) => 
        curr.distance < prev.distance ? curr : prev
      );
      
      if (nearest.distance > 2) {
        const dx = nearest.x - agent.x;
        const dy = nearest.y - agent.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 0) {
          agent.move((dx / dist) * agent.speed * deltaTime * 0.5, (dy / dist) * agent.speed * deltaTime * 0.5, rulesEngine);
        }
      }
    }
    // Priority 4: Rest if critical energy and can rest
    else if (survivalPriority === 'energy' && this.survivalEngine.canRest(agent)) {
      // BASIC SURVIVAL: Rest to recover energy
      // Don't move, just rest (energy recovery happens in update)
      // This is handled by not moving
    }
    // Priority 5: Exploration
    else {
      // Random exploration based on curiosity
      const moveX = (Math.random() - 0.5) * agent.dna.curiosity * agent.speed * deltaTime;
      const moveY = (Math.random() - 0.5) * agent.dna.curiosity * agent.speed * deltaTime;
      const newX = agent.x + moveX;
      const newY = agent.y + moveY;
      
      // COMMUNITY AWARENESS: Don't explore into death areas
      if (!agent.shouldAvoidLocation(Math.floor(newX), Math.floor(newY), this.tickCount)) {
        if (this.world.canMoveTo(Math.floor(newX), Math.floor(newY))) {
          agent.move(moveX, moveY, rulesEngine);
        }
      }
    }
  }

  /**
   * Simple 4-directional radar scan (up/down/left/right) with radius 3
   * Returns nearest food with direction and distance
   */
  private findNearbyFood(agent: Agent, range: number = 3): { x: number; y: number; direction: string; distance: number } | null {
    const agentX = Math.floor(agent.x);
    const agentY = Math.floor(agent.y);
    let nearestFood: { x: number; y: number; direction: string; distance: number } | null = null;
    let minDistance = Infinity;

    // Scan 4 directions: up, down, left, right
    const directions = [
      { name: 'up', dx: 0, dy: -1 },
      { name: 'down', dx: 0, dy: 1 },
      { name: 'left', dx: -1, dy: 0 },
      { name: 'right', dx: 1, dy: 0 }
    ];

    for (const dir of directions) {
      // Scan in this direction up to range
      for (let dist = 1; dist <= range; dist++) {
        const x = agentX + dir.dx * dist;
        const y = agentY + dir.dy * dist;
        const tile = this.world.getTile(x, y);
        
        if (tile && tile.type === 'food') {
          // Found food in this direction
          if (dist < minDistance) {
            minDistance = dist;
            nearestFood = { x, y, direction: dir.name, distance: dist };
          }
          break; // Found food in this direction, move to next direction
        }
      }
    }

    return nearestFood;
  }

  /**
   * Simple 4-directional radar scan (up/down/left/right) with radius 3
   * Returns nearest poison with direction and distance
   */
  private findNearbyDanger(agent: Agent, range: number = 3): { x: number; y: number; direction: string; distance: number } | null {
    const agentX = Math.floor(agent.x);
    const agentY = Math.floor(agent.y);
    let nearestPoison: { x: number; y: number; direction: string; distance: number } | null = null;
    let minDistance = Infinity;

    // Scan 4 directions: up, down, left, right
    const directions = [
      { name: 'up', dx: 0, dy: -1 },
      { name: 'down', dx: 0, dy: 1 },
      { name: 'left', dx: -1, dy: 0 },
      { name: 'right', dx: 1, dy: 0 }
    ];

    for (const dir of directions) {
      // Scan in this direction up to range
      for (let dist = 1; dist <= range; dist++) {
        const x = agentX + dir.dx * dist;
        const y = agentY + dir.dy * dist;
        const tile = this.world.getTile(x, y);
        
        if (tile && tile.type === 'poison') {
          // Found poison in this direction
          if (dist < minDistance) {
            minDistance = dist;
            nearestPoison = { x, y, direction: dir.name, distance: dist };
          }
          break; // Found poison in this direction, move to next direction
        }
      }
    }

    return nearestPoison;
  }

  /**
   * Execute microcode program for an agent
   */
  private executeMicrocode(
    agent: Agent,
    allAgents: Agent[],
    rulesEngine: WorldRulesEngine
  ): { action: string; targetX?: number; targetY?: number; targetId?: string } | null {
    // Find nearby food
    const detectionRange = this.survivalEngine.getDetectionRange(agent);
    const nearbyFood = this.findNearbyFood(agent, detectionRange);
    
    // Find nearby danger
    const nearbyDanger = this.findNearbyDanger(agent, detectionRange);
    
    // Get nearby agents
    const nearbyAgents = agent.memory.nearbyAgents.map(n => {
      const other = allAgents.find(a => a.id === n.id);
      return {
        id: n.id,
        x: n.x,
        y: n.y,
        distance: n.distance,
        health: other?.health,
        hunger: other?.hunger
      };
    });

    const context = {
      hunger: agent.hunger,
      health: agent.health,
      energy: agent.energy,
      age: agent.age,
      x: agent.x,
      y: agent.y,
      // Simple radar: nearest food with direction and distance
      nearbyFood: nearbyFood ? { 
        x: nearbyFood.x, 
        y: nearbyFood.y, 
        distance: nearbyFood.distance,
        direction: nearbyFood.direction // "up", "down", "left", "right"
      } : null,
      // Simple radar: nearest poison with direction and distance
      nearbyDanger: nearbyDanger ? { 
        x: nearbyDanger.x, 
        y: nearbyDanger.y, 
        distance: nearbyDanger.distance,
        direction: nearbyDanger.direction // "up", "down", "left", "right"
      } : null,
      nearbyAgents: nearbyAgents.map(n => ({
        ...n,
        role: allAgents.find(a => a.id === n.id)?.role
      })),
      inventory: agent.inventory,
      hasSafeZone: agent.memory.safeZone !== undefined,
      dna: agent.dna,
      mode: agent.mode, // 🔥 Goal mode: SURVIVE, HUNT, or BUILD
      memory: {
        lastFoodLocation: agent.memory.lastFoodLocation,
        lastDamageLocation: agent.memory.lastDamageLocation,
        homeLocation: agent.memory.homeLocation || agent.memory.safeZone,
        // 🔥 Microcode v2: Planning variables
        targetX: agent.memory.targetX,
        targetY: agent.memory.targetY,
        homeX: agent.memory.homeX,
        homeY: agent.memory.homeY,
        lastHurtX: agent.memory.lastHurtX,
        lastHurtY: agent.memory.lastHurtY
      },
      currentTick: this.tickCount
    };

    return MicrocodeInterpreter.execute(agent.brain, context);
  }

  /**
   * Execute a microcode decision
   */
  private executeMicrocodeDecision(
    agent: Agent,
    decision: { action: string; targetX?: number; targetY?: number; targetId?: string; memoryUpdate?: { [key: string]: any } },
    deltaTime: number,
    rulesEngine: WorldRulesEngine,
    allAgents: Agent[]
  ): void {
    switch (decision.action) {
      case 'MOVE':
        if (decision.targetX !== undefined && decision.targetY !== undefined) {
          const dx = decision.targetX - agent.x;
          const dy = decision.targetY - agent.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0) {
            agent.move((dx / dist) * agent.speed * deltaTime, (dy / dist) * agent.speed * deltaTime, rulesEngine);
          }
        }
        break;

      case 'FLEE':
        if (decision.targetX !== undefined && decision.targetY !== undefined) {
          const dx = agent.x - decision.targetX;
          const dy = agent.y - decision.targetY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0) {
            agent.move((dx / dist) * agent.speed * deltaTime, (dy / dist) * agent.speed * deltaTime, rulesEngine);
          }
        }
        break;

      case 'RANDOM_MOVE':
        const moveX = (Math.random() - 0.5) * agent.dna.curiosity * agent.speed * deltaTime * 2;
        const moveY = (Math.random() - 0.5) * agent.dna.curiosity * agent.speed * deltaTime * 2;
        agent.move(moveX, moveY, rulesEngine);
        break;

      case 'EAT':
        const tile = this.world.consumeTile(Math.floor(agent.x), Math.floor(agent.y));
        if (tile === 'food') {
          const foodValue = rulesEngine.getFoodValue();
          const maxEnergy = rulesEngine.getRules().maxHealth;
          agent.eat(foodValue, maxEnergy, this.tickCount);
        }
        break;

      case 'REST':
        // Agent rests (energy regen handled in update)
        break;

      case 'ATTACK':
        if (decision.targetId) {
          const target = allAgents.find(a => a.id === decision.targetId);
          if (target && target.isAlive()) {
            agent.attack(target, 10, this.tickCount);
          }
        }
        break;

      case 'HELP':
        if (decision.targetId) {
          const target = allAgents.find(a => a.id === decision.targetId);
          if (target && target.isAlive()) {
            agent.help(target, 'food', this.tickCount);
          }
        }
        break;

      case 'HARVEST':
        agent.harvestMaterial(this.world, this.tickCount);
        break;

      case 'BUILD':
        agent.buildStructure(this.world, 'home', this.tickCount);
        break;

      case 'BUILD_WALL':
        agent.buildStructure(this.world, 'wall', this.tickCount);
        break;

      case 'BUILD_HOME':
        agent.buildStructure(this.world, 'home', this.tickCount);
        break;

      // 🔥 Tier 2: World Change Actions
      case 'PICKUP':
        // PICKUP(resource) - pick up resource from ground
        const pickupTile = this.world.getTile(Math.floor(agent.x), Math.floor(agent.y));
        if (pickupTile && this.world.hasMaterial(Math.floor(agent.x), Math.floor(agent.y))) {
          agent.harvestMaterial(this.world, this.tickCount);
        }
        break;

      case 'DROP':
        // DROP(resource) - drop resource on ground
        const resourceType = decision.targetId || 'food';
        if (resourceType === 'food' && agent.inventory.food > 0) {
          agent.inventory.food -= 1;
          // TODO: Add dropped item to world
        } else if (resourceType === 'wood' && agent.inventory.wood > 0) {
          agent.inventory.wood -= 1;
          // TODO: Add dropped item to world
        } else if (resourceType === 'stone' && agent.inventory.stone > 0) {
          agent.inventory.stone -= 1;
          // TODO: Add dropped item to world
        }
        break;

      // 🔥 Tier 3: Society Actions
      case 'STORE':
        // STORE(food) - store resource in storage structure
        const storeResource = decision.targetId || 'food';
        const storageTile = this.world.getTile(Math.floor(agent.x), Math.floor(agent.y));
        if (storageTile && storageTile.type === 'storage') {
          // TODO: Implement storage system
          if (storeResource === 'food' && agent.inventory.food > 0) {
            agent.inventory.food -= 1;
            // Store in structure
          }
        }
        break;

      case 'STEAL':
        // STEAL(from other) - steal from another agent
        if (decision.targetId) {
          const target = allAgents.find(a => a.id === decision.targetId);
          if (target && target.isAlive()) {
            const distance = Math.sqrt(
              Math.pow(agent.x - target.x, 2) + Math.pow(agent.y - target.y, 2)
            );
            if (distance <= 1.5) {
              // Steal food if target has it
              if (target.inventory.food > 2) {
                const stolen = Math.min(2, target.inventory.food - 1);
                target.inventory.food -= stolen;
                agent.inventory.food += stolen;
                agent.addLifeEvent('stole', this.tickCount, `Stole from ${target.id.substring(0, 8)}`, { x: target.x, y: target.y }, target.id);
                // Update reputation
                if (target.memory.enemies.indexOf(agent.id) === -1) {
                  target.memory.enemies.push(agent.id);
                }
              }
            }
          }
        }
        break;

      case 'SIGNAL':
        // SIGNAL(value) - send signal to nearby agents
        const signalType = decision.targetId || 'food';
        const signal = agent.sendSignal(signalType as any, { x: agent.x, y: agent.y });
        // Broadcast to nearby agents
        for (const nearby of agent.memory.nearbyAgents) {
          const otherAgent = allAgents.find(a => a.id === nearby.id);
          if (otherAgent && otherAgent.isAlive() && otherAgent.dna.socialness > 0.3) {
            otherAgent.receiveSignal(signal.from, signal.type as any, signal.location, this.tickCount);
          }
        }
        break;

      case 'FOLLOW':
        // FOLLOW(signal) - follow a signal from other agents
        const followSignalType = decision.targetId || 'food';
        const followSignal = agent.memory.communitySignals.find(
          s => s.type === followSignalType && (this.tickCount - s.tick) < 20
        );
        if (followSignal && followSignal.location) {
          const dx = followSignal.location.x - agent.x;
          const dy = followSignal.location.y - agent.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0 && dist < 10) {
            agent.move((dx / dist) * agent.speed * deltaTime, (dy / dist) * agent.speed * deltaTime, rulesEngine);
          }
        }
        break;

      // 🔥 Tier 4: Civilization Actions
      case 'PLANT':
        // PLANT(seed) - plant a seed/food
        const seedType = decision.targetId || 'berry';
        if (agent.inventory.food > 0 || agent.inventory.berries > 0) {
          const plantX = Math.floor(agent.x);
          const plantY = Math.floor(agent.y);
          const tile = this.world.getTile(plantX, plantY);
          if (tile && tile.type === 'empty') {
            // TODO: Add planting system - create berry_bush or farm tile
            if (agent.inventory.berries > 0) {
              agent.inventory.berries -= 1;
            } else {
              agent.inventory.food -= 1;
            }
            agent.addLifeEvent('planted', this.tickCount, `Planted ${seedType}`, { x: plantX, y: plantY });
          }
        }
        break;

      case 'CRAFT':
        // CRAFT(tool) - craft a tool from materials
        const toolType = decision.targetId || 'tool';
        if (agent.inventory.wood >= 2 && agent.inventory.stone >= 1) {
          agent.inventory.wood -= 2;
          agent.inventory.stone -= 1;
          agent.inventory.tools += 1;
          agent.addLifeEvent('crafted', this.tickCount, `Crafted ${toolType}`, { x: agent.x, y: agent.y });
        }
        break;

      case 'TRADE':
        // TRADE(resource) - trade with another agent
        if (decision.targetId) {
          const target = allAgents.find(a => a.id === decision.targetId);
          if (target && target.isAlive()) {
            const distance = Math.sqrt(
              Math.pow(agent.x - target.x, 2) + Math.pow(agent.y - target.y, 2)
            );
            if (distance <= 2) {
              const tradeResource = decision.memoryUpdate?.tradeResource || 'food';
              // Simple trade: exchange food for wood/stone
              if (tradeResource === 'food' && agent.inventory.food > 2 && target.inventory.wood > 0) {
                agent.inventory.food -= 2;
                agent.inventory.wood += 1;
                target.inventory.food += 2;
                target.inventory.wood -= 1;
                agent.addLifeEvent('traded', this.tickCount, `Traded with ${target.id.substring(0, 8)}`, { x: target.x, y: target.y }, target.id);
              }
            }
          }
        }
        break;

      case 'REPRODUCE':
        // Reproduction handled separately in tick loop
        break;
    }
  }

  /**
   * Simple brain-based agent step (drop-in replacement for random movement)
   * This is a simpler alternative to the full microcode system
   * Use this instead of executeMicrocode for simpler behavior
   */
  private stepAgentSimple(
    agent: Agent,
    deltaTime: number,
    rulesEngine: WorldRulesEngine
  ): void {
    agent.age++;
    agent.energy -= 0.6 * deltaTime;

    // Sense
    const nearestFood = findNearest(this.world, agent.x, agent.y, 'food', 6);
    const nearestPoison = findNearest(this.world, agent.x, agent.y, 'poison', 4);

    // Update memory
    if (nearestFood) {
      agent.memory.lastFoodLocation = { x: nearestFood.x, y: nearestFood.y, tick: this.tickCount };
    }

    // Evaluate rules (score-based)
    let bestAction = 'WANDER';
    let bestScore = -Infinity;

    for (const rule of agent.brain.instructions) {
      const score = scoreRule(rule, agent, nearestFood, nearestPoison);
      if (score > bestScore) {
        bestScore = score;
        bestAction = rule.action;
      }
    }

    // Execute action
    const move = actionToMove(bestAction, agent, nearestFood, nearestPoison, this.world);

    if (move) {
      const newX = Math.max(0, Math.min(this.world.config.width - 1, agent.x + move.dx * agent.speed * deltaTime));
      const newY = Math.max(0, Math.min(this.world.config.height - 1, agent.y + move.dy * agent.speed * deltaTime));
      
      // Use agent.move() to handle costs and boundaries
      agent.move(newX - agent.x, newY - agent.y, rulesEngine);
    }

    // Interact with cell
    const tile = this.world.getTile(Math.floor(agent.x), Math.floor(agent.y));
    if (tile) {
      if (tile.type === 'food') {
        agent.eat(this.world.rulesEngine.getFoodValue(), 100, this.tickCount);
        this.world.consumeTile(Math.floor(agent.x), Math.floor(agent.y));
      } else if (tile.type === 'poison') {
        agent.takeDamage(22, undefined, this.tickCount, 'poison');
        this.world.consumeTile(Math.floor(agent.x), Math.floor(agent.y));
      }
    }
  }

  /**
   * Get brain archive
   */
  public getBrainArchive(): BrainArchive {
    return this.brainArchive;
  }

  public getState() {
    return {
      tickCount: this.tickCount,
      world: this.world.getState(),
      agents: Array.from(this.agents.values()).map(a => a.getState())
    };
  }
}
