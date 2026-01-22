export interface AgentDNA {
  aggression: number; // 0-1
  curiosity: number; // 0-1
  fear: number; // 0-1
  socialness: number; // 0-1
  greed: number; // 0-1
  loyalty: number; // 0-1
}

export interface DeathRecord {
  agentId: string;
  location: { x: number; y: number };
  tick: number;
  cause?: 'starvation' | 'poison' | 'low_health' | 'low_energy' | 'killed' | 'unknown';
  killerId?: string;  // If killed by another agent
}

export interface AgentMemory {
  // Core memory slots (makes them feel smarter!)
  lastFoodLocation?: { x: number; y: number; tick: number };  // Remember where food was
  lastDamageLocation?: { x: number; y: number; tick: number };  // Remember where they got hurt
  homeLocation?: { x: number; y: number };  // Remember home/safe zone
  
  // 🔥 Microcode v2: Planning & Variables (makes them "think" not just react)
  targetX?: number | null;  // Current target X (for planning)
  targetY?: number | null;  // Current target Y (for planning)
  homeX?: number | null;    // Home X coordinate
  homeY?: number | null;    // Home Y coordinate
  lastHurtX?: number | null; // Last hurt location X
  lastHurtY?: number | null; // Last hurt location Y
  
  // Legacy fields (still used)
  lastDamageFrom?: string;
  lastFoodSeenAt?: { x: number; y: number };
  safeZone?: { x: number; y: number };
  friends: string[];
  enemies: string[];
  // Community awareness
  witnessedDeaths: DeathRecord[];  // Deaths this agent has seen
  nearbyAgents: Array<{ id: string; x: number; y: number; distance: number }>;  // Current nearby agents
  communitySignals: Array<{ from: string; type: 'food' | 'danger' | 'help' | 'gather'; location?: { x: number; y: number }; tick: number }>;  // Signals from other agents
  lastCommunityInteraction: number;  // Tick of last interaction
}

export interface AgentInventory {
  wood: number;
  stone: number;
  food: number;
  iron: number;
  crystal: number;
  berries: number;
  water: number;
  tools: number;  // Crafted tools
}

// Import microcode types
import { MicrocodeProgram, MicrocodeInterpreter } from './microcode';

export interface LifeEvent {
  type: 'born' | 'first_food' | 'first_danger' | 'first_friend' | 'reproduced' | 'witnessed_death' | 'built' | 'milestone';
  tick: number;
  description: string;
  location?: { x: number; y: number };
  relatedAgentId?: string;
}

export interface FamilyRelations {
  parentId?: string;              // Direct parent
  childrenIds: string[];           // Direct children
  siblingsIds: string[];          // Siblings (share same parent)
  lineageId: string;              // Family lineage identifier
  familyName?: string;            // Optional family name
}

export class Agent {
  public id: string;
  public x: number;
  public y: number;
  public energy: number;
  public health: number;
  public hunger: number;
  public age: number;
  public speed: number;
  public strength: number;
  
  public dna: AgentDNA;
  public memory: AgentMemory;
  public inventory: AgentInventory;
  public brain: MicrocodeProgram;
  
  // Family and relationships
  public family: FamilyRelations;
  public children: number;
  public kills: number;
  public generation: number;
  
  // Reputation and role
  public reputationScore: number;  // -100 to +100
  public role: 'killer' | 'police' | 'helper' | 'defender' | 'neutral' | 'citizen';
  public knownThreats: string[];   // Agents known to be dangerous
  public knownHelpers: string[];   // Agents known to help
  public mode: 'SURVIVE' | 'HUNT' | 'BUILD' = 'SURVIVE';  // 🔥 Goal mode - changes based on energy/threats
  
  // Individual life story
  public lifeEvents: LifeEvent[];
  public birthTick: number;
  public firstFoodTick?: number;
  public firstDangerTick?: number;
  public firstFriendTick?: number;
  public milestones: string[];

  constructor(
    id: string,
    x: number,
    y: number,
    dna?: AgentDNA,
    brain?: MicrocodeProgram,
    generation: number = 0,
    maxEnergy: number = 100,
    parentId?: string,
    lineageId?: string,
    birthTick: number = 0
  ) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.energy = maxEnergy;
    this.health = 100;
    this.hunger = 0;
    this.age = 0;
    this.speed = 1;
    this.strength = 1;
    
    this.dna = dna || this.generateRandomDNA();
    this.memory = {
      friends: [],
      enemies: [],
      witnessedDeaths: [],
      nearbyAgents: [],
      communitySignals: [],
      lastCommunityInteraction: 0,
      // 🔥 Microcode v2: Initialize planning variables
      targetX: null,
      targetY: null,
      homeX: null,
      homeY: null,
      lastHurtX: null,
      lastHurtY: null
    };
    this.inventory = {
      wood: 0,
      stone: 0,
      food: 0,
      iron: 0,
      crystal: 0,
      berries: 0,
      water: 0,
      tools: 0
    };
    this.brain = brain || MicrocodeInterpreter.generateRandomProgram();
    
    // Family relationships
    this.family = {
      parentId: parentId,
      childrenIds: [],
      siblingsIds: [],
      lineageId: lineageId || this.generateLineageId(),
      familyName: this.generateFamilyName()
    };
    
    this.children = 0;
    this.kills = 0;
    this.generation = generation;
    
    // Reputation and role
    this.reputationScore = 0;
    this.role = 'citizen';
    this.knownThreats = [];
    this.knownHelpers = [];
    
    // Individual life story
    this.lifeEvents = [];
    this.birthTick = birthTick;
    this.milestones = [];
    
    // Record birth event
    this.addLifeEvent('born', birthTick, `Born at (${Math.floor(x)}, ${Math.floor(y)})`, { x, y });
  }

  private generateLineageId(): string {
    // Generate a unique lineage identifier
    return `lineage_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateFamilyName(): string {
    // Generate a simple family name based on DNA traits
    const traits = ['Swift', 'Bold', 'Wise', 'Brave', 'Curious', 'Social', 'Loyal', 'Strong'];
    const trait1 = traits[Math.floor(Math.random() * traits.length)];
    const trait2 = traits[Math.floor(Math.random() * traits.length)];
    return `${trait1}${trait2}`;
  }

  public addLifeEvent(
    type: LifeEvent['type'],
    tick: number,
    description: string,
    location?: { x: number; y: number },
    relatedAgentId?: string
  ): void {
    // Keep only last 20 life events
    if (this.lifeEvents.length >= 20) {
      this.lifeEvents.shift();
    }
    
    this.lifeEvents.push({
      type,
      tick,
      description,
      location,
      relatedAgentId
    });
  }

  public addMilestone(milestone: string): void {
    if (!this.milestones.includes(milestone)) {
      this.milestones.push(milestone);
    }
  }

  private generateRandomDNA(): AgentDNA {
    // Generate random personality traits (0-1 range)
    // Each trait is independent and random
    return {
      aggression: Math.random(),      // 0-1: How likely to attack
      curiosity: Math.random(),       // 0-1: How much to explore
      fear: Math.random(),            // 0-1: How much to avoid danger
      socialness: Math.random(),      // 0-1: How much to interact with others
      greed: Math.random(),           // 0-1: How much to hoard resources
      loyalty: Math.random()          // 0-1: How much to protect/defend
    };
  }

  // Removed - using MicrocodeInterpreter.generateRandomProgram() instead
  // private generateRandomBrain(): MicrocodeProgram {
    // Simple random brain - will be evolved
    const actions = ['MOVE_RANDOM', 'SEEK_FOOD', 'EXPLORE', 'REST'];
    return {
      instructions: [
        'IF food_near THEN MOVE_TO_FOOD',
        'IF danger_near THEN FLEE',
        'ELSE EXPLORE'
      ]
    };
  }

  /**
   * Mutate DNA traits for reproduction
   * Each trait has a chance to mutate, creating genetic variation
   */
  public mutateDNA(mutationRate: number = 0.1): AgentDNA {
    const newDNA = { ...this.dna };
    
    // Each personality trait can mutate independently
    Object.keys(newDNA).forEach(key => {
      if (Math.random() < mutationRate) {
        // Mutate trait: add/subtract random amount (clamped to 0-1)
        const mutationAmount = (Math.random() - 0.5) * 0.2; // -0.1 to +0.1
        newDNA[key as keyof AgentDNA] = Math.max(0, Math.min(1, 
          newDNA[key as keyof AgentDNA] + mutationAmount
        ));
      }
    });
    
    return newDNA;
  }

  public mutateBrain(mutationRate: number = 0.1): MicrocodeProgram {
    // Mutate microcode program - children inherit mutated version
    // This is how agents "code their own brain" - through evolution
    return MicrocodeInterpreter.mutateProgram(this.brain, mutationRate);
  }

  public reproduce(mutationRate: number = 0.1, maxEnergy: number = 100, birthTick: number = 0): Agent {
    const childId = `${this.id}_child_${Date.now()}_${Math.random()}`;
    const childDNA = this.mutateDNA(mutationRate);
    const childBrain = this.mutateBrain(mutationRate);
    
    // Create child with family relationship
    const child = new Agent(
      childId,
      this.x + (Math.random() - 0.5) * 2,
      this.y + (Math.random() - 0.5) * 2,
      childDNA,
      childBrain,
      this.generation + 1,
      maxEnergy,
      this.id,                    // Parent ID
      this.family.lineageId,       // Same lineage
      birthTick
    );
    
    // Update family relationships
    this.family.childrenIds.push(childId);
    this.children++;
    
    // Record reproduction event
    this.addLifeEvent('reproduced', birthTick, `Gave birth to child ${childId.substring(0, 8)}`, { x: this.x, y: this.y }, childId);
    this.addMilestone('Parent');
    
    return child;
  }

  /**
   * Add a sibling relationship
   */
  public addSibling(siblingId: string): void {
    if (!this.family.siblingsIds.includes(siblingId)) {
      this.family.siblingsIds.push(siblingId);
    }
  }

  /**
   * Get family size (including self)
   */
  public getFamilySize(): number {
    return 1 + this.family.childrenIds.length + this.family.siblingsIds.length;
  }

  /**
   * Check if another agent is family
   */
  public isFamily(otherAgentId: string): boolean {
    return this.family.parentId === otherAgentId ||
           this.family.childrenIds.includes(otherAgentId) ||
           this.family.siblingsIds.includes(otherAgentId);
  }

  /**
   * Get life summary
   */
  public getLifeSummary(): string {
    const events = this.lifeEvents.length;
    const milestones = this.milestones.length;
    const children = this.children;
    const age = this.age.toFixed(1);
    
    return `Age: ${age}s | Events: ${events} | Milestones: ${milestones} | Children: ${children} | Generation: ${this.generation}`;
  }

  public update(deltaTime: number, rulesEngine?: { 
    calculateEnergyDrain: (agent: { hunger: number; age: number; health: number; nearbyAgentsCount?: number }) => number;
    calculateStarvationDamage: (agent: { hunger: number; id: string }) => number;
    calculateHealthRegen: (agent: { hunger: number; health: number }) => number;
    canRegenerateHealth: (agent: { hunger: number; health: number }) => boolean;
    getRules: () => { healthRegenRate: number; maxHealth: number; healthDecayRate?: number };
  }): void {
    this.age += deltaTime;
    this.hunger += deltaTime * 0.1;
    
    // EXISTENCE COST RULE: Energy drain based on world rules
    if (rulesEngine) {
      const nearbyAgentsCount = this.memory.nearbyAgents.length;
      const energyDrain = rulesEngine.calculateEnergyDrain({ 
        hunger: this.hunger, 
        age: this.age,
        health: this.health,
        nearbyAgentsCount
      });
      this.energy -= energyDrain * deltaTime;
      
      // STARVATION RULE: Hunger causes health damage (with acceleration)
      const starvationDamage = rulesEngine.calculateStarvationDamage({ 
        hunger: this.hunger,
        id: this.id
      });
      if (starvationDamage > 0) {
        this.health -= starvationDamage * deltaTime;
      }
      
      // HEALTH REGEN RULE: Only regen when well-fed (uses improved calculation)
      const healthRegen = rulesEngine.calculateHealthRegen({ 
        hunger: this.hunger, 
        health: this.health 
      });
      if (healthRegen > 0) {
        const rules = rulesEngine.getRules();
        this.health = Math.min(rules.maxHealth, this.health + healthRegen * deltaTime);
      }
      
      // HEALTH DECAY RULE: Natural health decay over time (if enabled)
      const rules = rulesEngine.getRules();
      if (rules.healthDecayRate) {
        this.health = Math.max(0, this.health - rules.healthDecayRate * deltaTime);
      }
    } else {
      // Fallback to old behavior if no rules engine
      this.energy -= deltaTime * 0.5;
      if (this.hunger > 50) {
        this.energy -= deltaTime * 1.0;
      }
      if (this.hunger < 20 && this.health < 100) {
        this.health += deltaTime * 0.2;
      }
    }
    
    // 🔥 GOAL MODE: Update mode based on energy/threats
    this.updateMode();
  }

  /**
   * Update goal mode based on energy and threats
   * Makes agents feel smarter by having high-level goals
   */
  private updateMode(): void {
    // SURVIVE mode: Low energy, low health, or high hunger
    if (this.energy < 30 || this.health < 40 || this.hunger > 60) {
      this.mode = 'SURVIVE';
      return;
    }

    // HUNT mode: High energy, good health, and aggressive DNA
    if (this.energy > 70 && this.health > 60 && this.dna.aggression > 0.6) {
      // Check if there are nearby weak agents to hunt
      const nearbyWeakAgents = this.memory.nearbyAgents.filter(n => {
        // Would need agent health data - simplified for now
        return n.distance < 3;
      });
      
      if (nearbyWeakAgents.length > 0 || this.reputationScore < -10) {
        this.mode = 'HUNT';
        return;
      }
    }

    // BUILD mode: Good energy, good health, has materials
    if (this.energy > 50 && this.health > 50 && (this.inventory.wood > 0 || this.inventory.stone > 0)) {
      this.mode = 'BUILD';
      return;
    }

    // Default: SURVIVE if uncertain
    this.mode = 'SURVIVE';
  }

  public isAlive(survivalEngine?: { isAlive: (agent: { energy: number; health: number; hunger: number }) => boolean }): boolean {
    if (survivalEngine) {
      return survivalEngine.isAlive({
        energy: this.energy,
        health: this.health,
        hunger: this.hunger
      });
    }
    // Fallback to basic check
    return this.energy > 0 && this.health > 0;
  }

  public canReproduce(rulesEngine?: {
    canReproduce: (agent: { energy: number; health: number; age: number }) => boolean;
  }): boolean {
    if (rulesEngine) {
      return rulesEngine.canReproduce({
        energy: this.energy,
        health: this.health,
        age: this.age
      });
    }
    // Fallback
    return this.energy > 80 && this.health > 70 && this.age > 5;
  }

  public move(dx: number, dy: number, rulesEngine?: {
    calculateMovementCost: (distance: number) => number;
    handleBoundaryCollision: (x: number, y: number) => { 
      damage: number; 
      reflect: boolean;
      newX?: number;
      newY?: number;
    };
  }): void {
    const distance = Math.sqrt(dx * dx + dy * dy);
    const newX = this.x + dx;
    const newY = this.y + dy;
    
    // MOVEMENT COST RULE: Movement costs energy
    if (rulesEngine) {
      const cost = rulesEngine.calculateMovementCost(distance);
      this.energy -= cost;
      
      // BOUNDARY RULE: Handle boundary collision (damage or reflect)
      const boundaryResult = rulesEngine.handleBoundaryCollision(newX, newY);
      if (boundaryResult.damage > 0) {
        this.takeDamage(boundaryResult.damage);
        // Don't move if out of bounds and not reflecting
        return;
      } else if (boundaryResult.reflect && boundaryResult.newX !== undefined && boundaryResult.newY !== undefined) {
        // Reflect position back into bounds
        this.x = boundaryResult.newX;
        this.y = boundaryResult.newY;
        return;
      }
    } else {
      // Fallback
      this.energy -= distance * 0.5;
    }
    
    this.x = newX;
    this.y = newY;
  }

  public eat(foodValue: number, maxEnergy: number = 100, tick: number = 0): void {
    this.energy = Math.min(maxEnergy, this.energy + foodValue);
    this.hunger = Math.max(0, this.hunger - foodValue * 0.5);
    
    // Record first food milestone
    if (!this.firstFoodTick) {
      this.firstFoodTick = tick;
      this.addLifeEvent('first_food', tick, 'Found and ate first food', { x: this.x, y: this.y });
      this.addMilestone('First Meal');
    }
  }

  public takeDamage(amount: number, attackerId?: string, tick: number = 0, cause?: string): void {
    this.health -= amount;
    
    // MEMORY: Remember damage location (makes them smarter!)
    this.memory.lastDamageLocation = { x: this.x, y: this.y, tick };
    
    if (attackerId) {
      this.memory.lastDamageFrom = attackerId;
      if (!this.memory.enemies.includes(attackerId)) {
        this.memory.enemies.push(attackerId);
      }
      // Mark as known threat
      if (!this.knownThreats.includes(attackerId)) {
        this.knownThreats.push(attackerId);
      }
    }
    
    // Record first danger milestone
    if (!this.firstDangerTick && (cause === 'poison' || attackerId)) {
      this.firstDangerTick = tick;
      this.addLifeEvent('first_danger', tick, `Encountered first danger: ${cause || 'attack'}`, { x: this.x, y: this.y }, attackerId);
      this.addMilestone('Survived Danger');
    }
  }

  /**
   * Attack another agent
   */
  public attack(target: Agent, damage: number, tick: number): boolean {
    // Check if agent is aggressive enough to attack
    if (this.dna.aggression < 0.3) {
      return false; // Not aggressive enough
    }
    
    // Check if target is too close
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > 1.5) {
      return false; // Too far to attack
    }
    
    // Attack
    target.takeDamage(damage, this.id, tick, 'attack');
    
    // Update reputation
    this.reputationScore -= 5;
    this.reputationScore = Math.max(-100, this.reputationScore);
    
    // If kill, update kills
    if (!target.isAlive()) {
      this.kills++;
      this.reputationScore -= 20;
      this.reputationScore = Math.max(-100, this.reputationScore);
      this.addMilestone('Killer');
      this.role = 'killer';
    }
    
    return true;
  }

  /**
   * Help another agent (share food, protect, etc.)
   */
  public help(target: Agent, helpType: 'food' | 'protection' | 'healing', tick: number): void {
    if (helpType === 'food' && this.inventory.food > 0) {
      // Share food
      const foodToShare = Math.min(1, this.inventory.food);
      target.eat(foodToShare * 25, 100, tick);
      this.inventory.food -= foodToShare;
    } else if (helpType === 'healing' && this.health > 50) {
      // Share health (if possible)
      const healAmount = Math.min(10, this.health - 30);
      target.heal(healAmount);
      this.health -= healAmount * 0.5; // Cost to help
    }
    
    // Update reputation
    this.reputationScore += 5;
    this.reputationScore = Math.min(100, this.reputationScore);
    
    // Update role
    if (this.reputationScore > 20 && this.role === 'citizen') {
      this.role = 'helper';
    }
  }

  /**
   * Protect another agent from attacker
   */
  public protect(target: Agent, attackerId: string, tick: number): void {
    // Move towards attacker or target
    // This is handled in decision making
    
    // Update reputation
    this.reputationScore += 10;
    this.reputationScore = Math.min(100, this.reputationScore);
    
    // Update role
    if (this.reputationScore > 20 && this.protected >= 2) {
      this.role = 'police';
    }
    
    this.addMilestone('Protector');
  }

  // Track protected count
  private _protectedCount: number = 0;

  /**
   * Get protected count (for role determination)
   */
  public get protected(): number {
    return this._protectedCount;
  }

  /**
   * Increment protected count
   */
  public incrementProtected(): void {
    this._protectedCount++;
  }

  /**
   * Learn about another agent's reputation
   */
  public learnReputation(agentId: string, isThreat: boolean, isHelper: boolean): void {
    if (isThreat && !this.knownThreats.includes(agentId)) {
      this.knownThreats.push(agentId);
    }
    if (isHelper && !this.knownHelpers.includes(agentId)) {
      this.knownHelpers.push(agentId);
    }
  }

  /**
   * Harvest material from world (mine/dig)
   */
  public harvestMaterial(
    world: { 
      harvestMaterial: (x: number, y: number) => { 
        type: 'wood' | 'stone' | 'iron' | 'crystal' | 'berries' | 'water' | null; 
        amount: number;
        foodValue?: number;
      } 
    }, 
    tick: number
  ): boolean {
    const result = world.harvestMaterial(Math.floor(this.x), Math.floor(this.y));
    
    if (result.type === 'wood' && result.amount > 0) {
      this.inventory.wood += result.amount;
      this.addLifeEvent('milestone', tick, `Harvested wood`, { x: this.x, y: this.y });
      if (!this.milestones.includes('Harvester')) {
        this.addMilestone('Harvester');
      }
      return true;
    }
    
    if (result.type === 'stone' && result.amount > 0) {
      this.inventory.stone += result.amount;
      this.addLifeEvent('milestone', tick, `Mined stone`, { x: this.x, y: this.y });
      if (!this.milestones.includes('Miner')) {
        this.addMilestone('Miner');
      }
      return true;
    }

    if (result.type === 'iron' && result.amount > 0) {
      this.inventory.iron += result.amount;
      this.addLifeEvent('milestone', tick, `Mined iron`, { x: this.x, y: this.y });
      if (!this.milestones.includes('Iron Miner')) {
        this.addMilestone('Iron Miner');
      }
      return true;
    }

    if (result.type === 'crystal' && result.amount > 0) {
      this.inventory.crystal += result.amount;
      this.addLifeEvent('milestone', tick, `Found crystal`, { x: this.x, y: this.y });
      if (!this.milestones.includes('Crystal Hunter')) {
        this.addMilestone('Crystal Hunter');
      }
      return true;
    }

    if (result.type === 'berries' && result.amount > 0) {
      this.inventory.berries += result.amount;
      if (result.foodValue) {
        this.eat(result.foodValue, 100, tick);
      }
      this.addLifeEvent('milestone', tick, `Picked berries`, { x: this.x, y: this.y });
      return true;
    }

    if (result.type === 'water' && result.amount > 0) {
      this.inventory.water += result.amount;
      // Water can help with health
      if (this.health < 100) {
        this.heal(2);
      }
      return true;
    }
    
    return false;
  }

  /**
   * Build a structure (wall, home, tower, etc.)
   */
  public buildStructure(
    world: { 
      build: (
        x: number, 
        y: number, 
        type: 'wall' | 'home' | 'tower' | 'gate' | 'storage' | 'workshop' | 'farm', 
        ownerId?: string, 
        materials?: { wood: number; stone: number; iron?: number; crystal?: number }
      ) => boolean;
      getTile: (x: number, y: number) => { type: string } | null;
    },
    type: 'wall' | 'home' | 'tower' | 'gate' | 'storage' | 'workshop' | 'farm',
    tick: number
  ): boolean {
    const buildX = Math.floor(this.x);
    const buildY = Math.floor(this.y);
    const tile = world.getTile(buildX, buildY);
    
    if (!tile || tile.type !== 'empty') {
      return false;
    }

    // Check materials based on type
    let materials: { wood: number; stone: number; iron?: number; crystal?: number } = { wood: 0, stone: 0 };
    let hasMaterials = false;

    switch (type) {
      case 'wall':
        hasMaterials = this.inventory.wood >= 1;
        if (hasMaterials) materials = { wood: 1, stone: 0 };
        break;
      case 'home':
        hasMaterials = this.inventory.wood >= 2 && this.inventory.stone >= 1;
        if (hasMaterials) materials = { wood: 2, stone: 1 };
        break;
      case 'tower':
        hasMaterials = this.inventory.wood >= 3 && this.inventory.stone >= 2 && this.inventory.iron >= 1;
        if (hasMaterials) materials = { wood: 3, stone: 2, iron: 1 };
        break;
      case 'gate':
        hasMaterials = this.inventory.wood >= 2 && this.inventory.stone >= 1;
        if (hasMaterials) materials = { wood: 2, stone: 1 };
        break;
      case 'storage':
        hasMaterials = this.inventory.wood >= 2 && this.inventory.stone >= 1;
        if (hasMaterials) materials = { wood: 2, stone: 1 };
        break;
      case 'workshop':
        hasMaterials = this.inventory.wood >= 3 && this.inventory.stone >= 2 && this.inventory.iron >= 1;
        if (hasMaterials) materials = { wood: 3, stone: 2, iron: 1 };
        break;
      case 'farm':
        hasMaterials = this.inventory.wood >= 1 && this.inventory.stone >= 1;
        if (hasMaterials) materials = { wood: 1, stone: 1 };
        break;
    }

    if (!hasMaterials) {
      return false;
    }

    // Build
    const success = world.build(buildX, buildY, type, this.id, materials);

    if (success) {
      // Consume materials
      this.inventory.wood -= materials.wood;
      this.inventory.stone -= materials.stone;
      if (materials.iron) this.inventory.iron -= materials.iron;
      if (materials.crystal) this.inventory.crystal -= materials.crystal;

      this.addLifeEvent('built', tick, `Built ${type} at (${buildX}, ${buildY})`, { x: buildX, y: buildY });
      if (!this.milestones.includes('Builder')) {
        this.addMilestone('Builder');
      }
      if (type === 'home' && !this.milestones.includes('Homeowner')) {
        this.addMilestone('Homeowner');
      }
      if (type === 'tower' && !this.milestones.includes('Architect')) {
        this.addMilestone('Architect');
      }
      if (type === 'farm' && !this.milestones.includes('Farmer')) {
        this.addMilestone('Farmer');
      }
      
      // Set safe zone for homes
      if (type === 'home') {
        this.memory.safeZone = { x: buildX, y: buildY };
        // MEMORY: Remember home location (makes them smarter!)
        this.memory.homeLocation = { x: buildX, y: buildY };
      }
    }

    return success;
  }

  public heal(amount: number): void {
    this.health = Math.min(100, this.health + amount);
  }

  /**
   * Witness a death - adds to memory for community awareness
   */
  public witnessDeath(deadAgent: { id: string; x: number; y: number }, cause: DeathRecord['cause'], currentTick: number): void {
    // Only remember recent deaths (last 10)
    if (this.memory.witnessedDeaths.length > 10) {
      this.memory.witnessedDeaths.shift();
    }
    
    this.memory.witnessedDeaths.push({
      agentId: deadAgent.id,
      location: { x: deadAgent.x, y: deadAgent.y },
      tick: currentTick,
      cause: cause
    });

    // If it was a friend, remove from friends list
    const friendIndex = this.memory.friends.indexOf(deadAgent.id);
    if (friendIndex > -1) {
      this.memory.friends.splice(friendIndex, 1);
    }
  }

  /**
   * Update awareness of nearby agents
   */
  public updateNearbyAgents(agents: Array<{ id: string; x: number; y: number }>, awarenessRange: number = 5): void {
    this.memory.nearbyAgents = [];
    
    for (const other of agents) {
      if (other.id === this.id) continue;
      
      const dx = other.x - this.x;
      const dy = other.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance <= awarenessRange) {
        this.memory.nearbyAgents.push({
          id: other.id,
          x: other.x,
          y: other.y,
          distance: distance
        });
      }
    }
  }

  /**
   * Receive a signal from another agent
   */
  public receiveSignal(from: string, type: 'food' | 'danger' | 'help' | 'gather', location?: { x: number; y: number }, tick: number = 0): void {
    // Only remember recent signals (last 5)
    if (this.memory.communitySignals.length > 5) {
      this.memory.communitySignals.shift();
    }
    
    this.memory.communitySignals.push({
      from,
      type,
      location,
      tick
    });
    
    this.memory.lastCommunityInteraction = tick;
    
    // Record first friend milestone
    if (!this.firstFriendTick && type !== 'danger' && !this.memory.friends.includes(from)) {
      this.memory.friends.push(from);
      this.firstFriendTick = tick;
      this.addLifeEvent('first_friend', tick, `Made first friend: ${from.substring(0, 8)}`, { x: this.x, y: this.y }, from);
      this.addMilestone('First Friend');
    }
  }

  /**
   * Send a signal to nearby agents (returns signal data)
   */
  public sendSignal(type: 'food' | 'danger' | 'help' | 'gather', location?: { x: number; y: number }): { from: string; type: string; location?: { x: number; y: number } } {
    return {
      from: this.id,
      type,
      location
    };
  }

  /**
   * Check if agent should avoid an area due to witnessed deaths
   */
  public shouldAvoidLocation(x: number, y: number, currentTick: number, memoryDecay: number = 50): boolean {
    // Check if there were recent deaths nearby
    for (const death of this.memory.witnessedDeaths) {
      if (currentTick - death.tick > memoryDecay) continue; // Forget old deaths
      
      const dx = death.location.x - x;
      const dy = death.location.y - y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // Avoid areas where deaths occurred (especially if high fear)
      if (distance < 3 && this.dna.fear > 0.4) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get nearest death location (for avoidance or investigation)
   */
  public getNearestDeath(currentTick: number, memoryDecay: number = 50): DeathRecord | null {
    let nearest: DeathRecord | null = null;
    let minDist = Infinity;
    
    for (const death of this.memory.witnessedDeaths) {
      if (currentTick - death.tick > memoryDecay) continue;
      
      const dx = death.location.x - this.x;
      const dy = death.location.y - this.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < minDist) {
        minDist = distance;
        nearest = death;
      }
    }
    
    return nearest;
  }

  /**
   * Get brain type based on DNA and behavior
   */
  public getBrainType(): string {
    // Determine brain type from DNA traits
    const traits = [];
    if (this.dna.aggression > 0.7) traits.push('Aggressive');
    if (this.dna.curiosity > 0.7) traits.push('Curious');
    if (this.dna.fear > 0.7) traits.push('Cautious');
    if (this.dna.socialness > 0.7) traits.push('Social');
    if (this.dna.loyalty > 0.7) traits.push('Loyal');
    
    if (traits.length === 0) {
      // Determine from role
      if (this.role === 'killer') return 'Predator';
      if (this.role === 'police') return 'Protector';
      if (this.role === 'helper') return 'Helper';
      return 'Balanced';
    }
    
    return traits.slice(0, 2).join(' ');
  }

  public getState() {
    return {
      id: this.id,
      x: this.x,
      y: this.y,
      energy: this.energy,
      health: this.health,
      hunger: this.hunger,
      age: this.age,
      dna: this.dna,
      inventory: this.inventory,
      children: this.children,
      kills: this.kills,
      generation: this.generation,
      nearbyAgentsCount: this.memory.nearbyAgents.length,
      witnessedDeathsCount: this.memory.witnessedDeaths.length,
      // Family information (tribe)
      family: {
        parentId: this.family.parentId,
        childrenCount: this.family.childrenIds.length,
        siblingsCount: this.family.siblingsIds.length,
        lineageId: this.family.lineageId,
        familyName: this.family.familyName
      },
      tribe: this.family.familyName || this.family.lineageId.substring(0, 8), // Tribe identifier
      // Life story
      lifeEventsCount: this.lifeEvents.length,
      milestones: this.milestones,
      lifeSummary: this.getLifeSummary(),
      // Reputation
      reputationScore: this.reputationScore,
      role: this.role,
      mode: this.mode, // 🔥 Goal mode
      knownThreatsCount: this.knownThreats.length,
      knownHelpersCount: this.knownHelpers.length,
      // Brain type
      brainType: this.getBrainType()
    };
  }
}
