/**
 * WORLD RULES - The fundamental laws that create pressure for learning
 * 
 * Core principle: "If nothing matters, nothing learns"
 * These rules ensure that agents face real consequences for their actions
 * 
 * The World Rules Engine enforces these rules consistently across the simulation,
 * creating the pressure necessary for agents to evolve better strategies.
 */

export interface WorldRules {
  // ============================================
  // SCARCITY RULES - Resources are limited
  // ============================================
  maxFoodOnMap: number;           // Maximum food tiles that can exist
  foodRegrowthTime: number;       // Seconds before empty tile can regrow food
  foodRegrowthChance: number;     // Probability of regrowth (0-1)
  foodValue: number;              // Energy gained from eating food
  foodDecayRate?: number;         // Optional: Food loses value over time (0-1 per second)
  
  // ============================================
  // DANGER RULES - Threats that must be avoided
  // ============================================
  poisonSpawnRate: number;        // Probability per second of poison spawning
  poisonDamage: number;           // Health damage from poison
  poisonLifetime: number;         // Seconds before poison despawns
  poisonSpreadChance?: number;    // Optional: Chance poison spreads to adjacent tiles
  starvationDamageRate: number;  // Health damage per second when starving
  starvationThreshold: number;    // Hunger level that triggers starvation
  starvationAcceleration?: number; // Optional: Damage increases over time when starving
  
  // ============================================
  // EXISTENCE COST RULES - Living has a price
  // ============================================
  baseEnergyDrain: number;        // Energy lost per second (base metabolism)
  movementEnergyCost: number;     // Energy cost per unit of movement
  hungerEnergyMultiplier: number; // Energy drain multiplier when hungry
  ageEnergyPenalty: number;       // Additional energy drain per age unit
  healthEnergyPenalty?: number;   // Optional: Extra energy drain when low health
  combatEnergyCost?: number;      // Optional: Energy cost for combat actions
  
  // ============================================
  // HEALTH RULES - Survival mechanics
  // ============================================
  maxHealth: number;
  healthRegenRate: number;        // Health regenerated per second when well-fed
  healthRegenThreshold: number;   // Hunger must be below this to regen
  minHealthForReproduction: number;
  healthDecayRate?: number;       // Optional: Natural health decay over time
  criticalHealthThreshold?: number; // Optional: Health level considered critical
  
  // ============================================
  // REPRODUCTION RULES - Passing on genes has requirements
  // ============================================
  minEnergyForReproduction: number;
  minAgeForReproduction: number;
  reproductionEnergyCost: number; // Energy cost to reproduce
  reproductionHealthCost?: number; // Optional: Health cost to reproduce
  maxReproductionAge?: number;     // Optional: Age limit for reproduction
  
  // ============================================
  // WORLD BOUNDARIES & ENVIRONMENT
  // ============================================
  worldWidth: number;
  worldHeight: number;
  boundaryDamage: number;        // Damage when hitting world edge
  boundaryReflect?: boolean;      // Optional: Reflect off boundaries instead of damage
  
  // ============================================
  // ENVIRONMENTAL FACTORS
  // ============================================
  temperatureEffect?: number;     // Optional: Environmental temperature modifier
  crowdingPenalty?: number;       // Optional: Energy penalty when too many agents nearby
  crowdingRadius?: number;        // Optional: Radius for crowding detection
}

/**
 * Default world rules - Balanced for emergent learning
 * These values create meaningful pressure without being too harsh
 */
export const DEFAULT_WORLD_RULES: WorldRules = {
  // Scarcity - Food is rare and slow to regrow
  maxFoodOnMap: 30,              // Limited food supply creates competition
  foodRegrowthTime: 8.0,          // 8 seconds before regrowth possible
  foodRegrowthChance: 0.05,       // 5% chance per eligible tile per check
  foodValue: 25,                  // Moderate food value
  foodDecayRate: 0.02,            // Food loses 2% value per second (optional)
  
  // Danger - Multiple threats create learning pressure
  poisonSpawnRate: 0.02,          // 2% chance per second
  poisonDamage: 15,               // Significant damage
  poisonLifetime: 10.0,           // Poison lasts 10 seconds
  poisonSpreadChance: 0.1,        // 10% chance poison spreads to adjacent tiles
  starvationDamageRate: 2.0,      // 2 health per second when starving
  starvationThreshold: 70,        // Starving at 70+ hunger
  starvationAcceleration: 0.1,    // Damage increases by 0.1 per second when starving
  
  // Existence cost - Living is expensive
  baseEnergyDrain: 0.8,           // 0.8 energy per second base metabolism
  movementEnergyCost: 0.3,         // 0.3 energy per unit moved
  hungerEnergyMultiplier: 2.0,    // 2x energy drain when hungry (>50)
  ageEnergyPenalty: 0.01,         // +0.01 energy drain per age unit
  healthEnergyPenalty: 0.5,      // +0.5 energy drain when health < 30
  combatEnergyCost: 2.0,          // 2 energy per combat action
  
  // Health - Survival requires maintenance
  maxHealth: 100,
  healthRegenRate: 0.15,          // Slow regen when well-fed
  healthRegenThreshold: 30,        // Must have hunger < 30 to regen
  minHealthForReproduction: 60,    // Need 60+ health to reproduce
  healthDecayRate: 0.01,          // 0.01 health lost per second naturally
  criticalHealthThreshold: 25,    // Health < 25 is critical
  
  // Reproduction - Requires investment
  minEnergyForReproduction: 75,   // Need 75+ energy
  minAgeForReproduction: 8.0,     // Must be 8+ seconds old
  reproductionEnergyCost: 30,     // Costs 30 energy to reproduce
  reproductionHealthCost: 5,      // Costs 5 health to reproduce
  maxReproductionAge: 60.0,       // Cannot reproduce after 60 seconds old
  
  // World boundaries
  worldWidth: 100,
  worldHeight: 100,
  boundaryDamage: 5,              // Damage when hitting edge
  boundaryReflect: false,          // Don't reflect, just damage
  
  // Environmental factors
  temperatureEffect: 0.0,         // No temperature effect by default
  crowdingPenalty: 0.2,           // 0.2 extra energy drain per nearby agent
  crowdingRadius: 3,              // 3 tile radius for crowding detection
};

/**
 * World Rules Engine - Enforces world rules consistently
 * 
 * This engine applies all world rules to agents and the world state,
 * ensuring that the fundamental laws of the microverse are respected.
 * 
 * All calculations are deterministic and based on the current rules configuration.
 */
export class WorldRulesEngine {
  private rules: WorldRules;
  private starvationTimeTracker: Map<string, number>; // Track how long agents have been starving

  constructor(rules: WorldRules = DEFAULT_WORLD_RULES) {
    this.rules = rules;
    this.starvationTimeTracker = new Map();
    this.validateRules();
  }

  /**
   * Validate that rules are within acceptable ranges
   */
  private validateRules(): void {
    if (this.rules.maxFoodOnMap < 1) {
      throw new Error('maxFoodOnMap must be at least 1');
    }
    if (this.rules.foodRegrowthTime < 0) {
      throw new Error('foodRegrowthTime must be non-negative');
    }
    if (this.rules.foodRegrowthChance < 0 || this.rules.foodRegrowthChance > 1) {
      throw new Error('foodRegrowthChance must be between 0 and 1');
    }
    if (this.rules.baseEnergyDrain < 0) {
      throw new Error('baseEnergyDrain must be non-negative');
    }
    if (this.rules.maxHealth <= 0) {
      throw new Error('maxHealth must be positive');
    }
  }

  /**
   * Calculate total energy drain for an agent based on all world rules
   * 
   * Factors considered:
   * - Base metabolism
   * - Hunger multiplier
   * - Age penalty
   * - Health penalty (if low health)
   * - Crowding penalty (if too many agents nearby)
   */
  public calculateEnergyDrain(agent: { 
    hunger: number; 
    age: number; 
    health: number;
    nearbyAgentsCount?: number;
  }): number {
    let drain = this.rules.baseEnergyDrain;
    
    // Hunger multiplier - starving costs more energy
    if (agent.hunger > 50) {
      drain *= this.rules.hungerEnergyMultiplier;
    }
    
    // Age penalty - older agents use more energy
    drain += agent.age * this.rules.ageEnergyPenalty;
    
    // Health penalty - low health increases energy drain
    if (this.rules.healthEnergyPenalty && agent.health < 30) {
      drain += this.rules.healthEnergyPenalty;
    }
    
    // Crowding penalty - too many agents nearby increases energy drain
    if (this.rules.crowdingPenalty && this.rules.crowdingRadius && agent.nearbyAgentsCount) {
      const crowdingFactor = Math.min(agent.nearbyAgentsCount / (this.rules.crowdingRadius * 2), 1);
      drain += this.rules.crowdingPenalty * crowdingFactor;
    }
    
    return Math.max(0, drain); // Ensure non-negative
  }

  /**
   * Calculate health damage from starvation
   * Damage increases over time if starvation acceleration is enabled
   */
  public calculateStarvationDamage(agent: { 
    hunger: number; 
    id: string;
  }): number {
    if (agent.hunger < this.rules.starvationThreshold) {
      // Reset starvation timer if not starving
      this.starvationTimeTracker.delete(agent.id);
      return 0;
    }
    
    // Track how long agent has been starving
    const currentTime = this.starvationTimeTracker.get(agent.id) || 0;
    this.starvationTimeTracker.set(agent.id, currentTime + 1); // Increment by 1 tick
    
    let damage = this.rules.starvationDamageRate;
    
    // Apply acceleration if enabled
    if (this.rules.starvationAcceleration) {
      damage += this.rules.starvationAcceleration * currentTime;
    }
    
    return damage;
  }

  /**
   * Calculate health regeneration rate
   */
  public calculateHealthRegen(agent: { hunger: number; health: number }): number {
    if (!this.canRegenerateHealth(agent)) {
      return 0;
    }
    
    let regen = this.rules.healthRegenRate;
    
    // Health regen is slower when hunger is higher (even if below threshold)
    if (agent.hunger > 0) {
      const hungerFactor = 1 - (agent.hunger / this.rules.healthRegenThreshold);
      regen *= Math.max(0, hungerFactor);
    }
    
    return regen;
  }

  /**
   * Check if agent can regenerate health
   */
  public canRegenerateHealth(agent: { hunger: number; health: number }): boolean {
    return agent.hunger < this.rules.healthRegenThreshold && 
           agent.health < this.rules.maxHealth;
  }

  /**
   * Check if agent is in critical health
   */
  public isCriticalHealth(agent: { health: number }): boolean {
    const threshold = this.rules.criticalHealthThreshold || this.rules.maxHealth * 0.25;
    return agent.health <= threshold;
  }

  /**
   * Check if agent can reproduce (all requirements met)
   */
  public canReproduce(agent: { 
    energy: number; 
    health: number; 
    age: number;
  }): boolean {
    const energyOk = agent.energy >= this.rules.minEnergyForReproduction;
    const healthOk = agent.health >= this.rules.minHealthForReproduction;
    const ageOk = agent.age >= this.rules.minAgeForReproduction;
    const notTooOld = !this.rules.maxReproductionAge || agent.age <= this.rules.maxReproductionAge;
    
    return energyOk && healthOk && ageOk && notTooOld;
  }

  /**
   * Calculate total reproduction cost (energy + health)
   */
  public getReproductionCost(): { energy: number; health: number } {
    return {
      energy: this.rules.reproductionEnergyCost,
      health: this.rules.reproductionHealthCost || 0
    };
  }

  /**
   * Calculate movement energy cost
   * Cost scales with distance moved
   */
  public calculateMovementCost(distance: number): number {
    return distance * this.rules.movementEnergyCost;
  }

  /**
   * Calculate combat energy cost
   */
  public calculateCombatCost(): number {
    return this.rules.combatEnergyCost || 0;
  }

  /**
   * Get food value (may decay over time)
   */
  public getFoodValue(age?: number): number {
    let value = this.rules.foodValue;
    
    // Apply decay if food has been sitting
    if (this.rules.foodDecayRate && age !== undefined) {
      const decayFactor = Math.max(0, 1 - (this.rules.foodDecayRate * age));
      value *= decayFactor;
    }
    
    return Math.max(0, value);
  }

  /**
   * Get poison damage
   */
  public getPoisonDamage(): number {
    return this.rules.poisonDamage;
  }

  /**
   * Check if poison should spread to adjacent tiles
   */
  public shouldPoisonSpread(): boolean {
    if (!this.rules.poisonSpreadChance) return false;
    return Math.random() < this.rules.poisonSpreadChance;
  }

  /**
   * Check if position is within world boundaries
   */
  public isWithinBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.rules.worldWidth &&
           y >= 0 && y < this.rules.worldHeight;
  }

  /**
   * Handle boundary collision
   * Returns damage if boundaryReflect is false, otherwise returns 0
   */
  public handleBoundaryCollision(x: number, y: number): { 
    damage: number; 
    reflect: boolean;
    newX?: number;
    newY?: number;
  } {
    if (this.isWithinBounds(x, y)) {
      return { damage: 0, reflect: false };
    }
    
    if (this.rules.boundaryReflect) {
      // Reflect position back into bounds
      const newX = Math.max(0, Math.min(this.rules.worldWidth - 1, x));
      const newY = Math.max(0, Math.min(this.rules.worldHeight - 1, y));
      return { damage: 0, reflect: true, newX, newY };
    } else {
      return { damage: this.rules.boundaryDamage, reflect: false };
    }
  }

  /**
   * Get boundary damage
   */
  public getBoundaryDamage(): number {
    return this.rules.boundaryDamage;
  }

  /**
   * Calculate crowding penalty for an area
   */
  public calculateCrowdingPenalty(nearbyAgentsCount: number): number {
    if (!this.rules.crowdingPenalty || !this.rules.crowdingRadius) {
      return 0;
    }
    
    const maxCrowding = Math.PI * this.rules.crowdingRadius * this.rules.crowdingRadius;
    const crowdingFactor = Math.min(nearbyAgentsCount / maxCrowding, 1);
    return this.rules.crowdingPenalty * crowdingFactor;
  }

  /**
   * Get all current rules
   */
  public getRules(): WorldRules {
    return { ...this.rules }; // Return copy to prevent external mutation
  }

  /**
   * Update rules (with validation)
   */
  public updateRules(updates: Partial<WorldRules>): void {
    this.rules = { ...this.rules, ...updates };
    this.validateRules();
  }

  /**
   * Reset starvation tracker (useful when agent dies or is removed)
   */
  public resetStarvationTracker(agentId: string): void {
    this.starvationTimeTracker.delete(agentId);
  }

  /**
   * Get world dimensions
   */
  public getWorldDimensions(): { width: number; height: number } {
    return {
      width: this.rules.worldWidth,
      height: this.rules.worldHeight
    };
  }

  /**
   * Check if food can regrow (time and chance requirements)
   */
  public canFoodRegrow(regrowthTimer: number, currentFoodCount: number): boolean {
    return regrowthTimer >= this.rules.foodRegrowthTime &&
           currentFoodCount < this.rules.maxFoodOnMap &&
           Math.random() < this.rules.foodRegrowthChance;
  }

  /**
   * Check if poison should spawn
   */
  public shouldSpawnPoison(deltaTime: number): boolean {
    return Math.random() < this.rules.poisonSpawnRate * deltaTime;
  }

  /**
   * Check if poison should despawn
   */
  public shouldDespawnPoison(lifetime: number): boolean {
    return lifetime <= 0;
  }
}
