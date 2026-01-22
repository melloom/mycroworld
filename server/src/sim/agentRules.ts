/**
 * AGENT RULES - Basic Survival Mechanics
 * 
 * These are the fundamental rules that govern how agents survive.
 * Every agent must follow these rules to stay alive.
 * 
 * Core Principle: "Survival is the foundation of all behavior"
 * 
 * These rules work in conjunction with World Rules to create the survival
 * pressure that drives agent evolution and learning.
 */

import { Agent } from './agent';

export interface AgentSurvivalRules {
  // ============================================
  // SURVIVAL NEEDS - What agents need to live
  // ============================================
  minEnergyToLive: number;        // Below this = death
  minHealthToLive: number;        // Below this = death
  maxEnergy: number;              // Maximum energy capacity
  maxHealth: number;              // Maximum health capacity
  maxHunger: number;              // Maximum hunger (100 = starving)
  
  // ============================================
  // HUNGER RULES - Food is essential
  // ============================================
  hungerIncreaseRate: number;      // Base hunger increases per second
  hungerIncreaseMultiplier?: number; // Optional: Hunger increases faster when active
  hungerFromStarvation: number;    // Hunger level that triggers starvation
  hungerReductionPerFood: number;   // How much hunger decreases per food
  hungerReductionEfficiency?: number; // Optional: Efficiency of food consumption (0-1)
  
  // ============================================
  // SENSING RULES - How agents perceive the world
  // ============================================
  visionRange: number;             // How far agents can see (tiles)
  detectionRange: number;          // Range for detecting food/danger (tiles)
  awarenessRange: number;          // Range for detecting other agents (tiles)
  sensingAccuracy?: number;         // Optional: Accuracy of sensing (0-1, 1 = perfect)
  sensingDecay?: number;            // Optional: Sensing range decreases when low energy
  
  // ============================================
  // ACTION COSTS & RECOVERY - Every action has a price
  // ============================================
  restEnergyRecovery: number;      // Energy recovered per second when resting
  restHealthRecovery: number;      // Health recovered per second when resting (if well-fed)
  restHungerThreshold: number;     // Must have hunger below this to rest effectively
  restEfficiencyMultiplier?: number; // Optional: Rest efficiency based on health/energy
  actionEnergyCost?: number;        // Optional: Base energy cost for actions
  actionHealthCost?: number;        // Optional: Base health cost for actions
  
  // ============================================
  // SURVIVAL PRIORITIES - What matters most
  // ============================================
  criticalHungerThreshold: number; // Hunger level that triggers urgent food search
  criticalHealthThreshold: number; // Health level that triggers urgent healing
  criticalEnergyThreshold: number; // Energy level that triggers urgent rest
  priorityWeighting?: {            // Optional: Weighting for priority calculation
    food: number;
    health: number;
    energy: number;
  };
  
  // ============================================
  // DEATH CONDITIONS
  // ============================================
  deathFromStarvation: boolean;     // Can die from hunger alone
  deathFromLowHealth: boolean;     // Can die from health alone
  deathFromLowEnergy: boolean;     // Can die from energy alone
  deathGracePeriod?: number;        // Optional: Grace period before death (seconds)
  
  // ============================================
  // BASIC SURVIVAL BEHAVIORS
  // ============================================
  autoEatWhenNearFood: boolean;    // Automatically eat when on food tile
  autoFleeFromDanger: boolean;     // Automatically flee from poison
  autoRestWhenCritical: boolean;   // Automatically rest when energy critical
  autoHealWhenSafe?: boolean;      // Optional: Automatically heal when safe
  autoConserveEnergy?: boolean;     // Optional: Automatically conserve energy when low
  
  // ============================================
  // ADVANCED SURVIVAL MECHANICS
  // ============================================
  energyEfficiency?: number;         // Optional: Energy efficiency multiplier (0-1)
  healthResilience?: number;        // Optional: Health resilience (damage reduction 0-1)
  hungerTolerance?: number;         // Optional: Hunger tolerance (how long can survive starving)
  recoveryBoost?: number;            // Optional: Recovery boost when well-fed
  stressPenalty?: number;            // Optional: Penalty when multiple critical needs
}

/**
 * Default Agent Survival Rules - Balanced for emergent learning
 * These values create meaningful survival pressure without being too harsh
 */
export const DEFAULT_AGENT_SURVIVAL_RULES: AgentSurvivalRules = {
  // Survival needs
  minEnergyToLive: 0,              // Die if energy reaches 0
  minHealthToLive: 0,              // Die if health reaches 0
  maxEnergy: 100,                  // Maximum energy
  maxHealth: 100,                  // Maximum health
  maxHunger: 100,                  // Maximum hunger (100 = starving)
  
  // Hunger rules
  hungerIncreaseRate: 0.1,         // Base hunger increases 0.1 per second
  hungerIncreaseMultiplier: 1.2,   // Hunger increases 20% faster when active
  hungerFromStarvation: 70,        // Starving at 70+ hunger
  hungerReductionPerFood: 12.5,    // Each food reduces hunger by 12.5
  hungerReductionEfficiency: 0.9,  // 90% efficiency (some hunger reduction lost)
  
  // Sensing rules
  visionRange: 5,                  // Can see 5 tiles away
  detectionRange: 5,               // Detect food/danger within 5 tiles
  awarenessRange: 5,               // Detect other agents within 5 tiles
  sensingAccuracy: 0.95,           // 95% accuracy (occasional false positives)
  sensingDecay: 0.5,               // Sensing range decreases by 50% when energy < 20
  
  // Action costs
  restEnergyRecovery: 0.2,         // Recover 0.2 energy per second when resting
  restHealthRecovery: 0.1,         // Recover 0.1 health per second when resting (if well-fed)
  restHungerThreshold: 40,         // Must have hunger < 40 to rest effectively
  restEfficiencyMultiplier: 1.5,   // 50% more efficient when health > 70
  actionEnergyCost: 0.1,           // Base 0.1 energy cost per action
  actionHealthCost: 0.0,            // No base health cost (only from damage)
  
  // Survival priorities
  criticalHungerThreshold: 60,     // Urgent food search at 60+ hunger
  criticalHealthThreshold: 30,     // Urgent healing at 30- health
  criticalEnergyThreshold: 20,     // Urgent rest at 20- energy
  priorityWeighting: {              // Weighting for priority calculation
    food: 1.0,
    health: 0.8,
    energy: 0.6
  },
  
  // Death conditions
  deathFromStarvation: true,       // Can die from starvation
  deathFromLowHealth: true,        // Can die from low health
  deathFromLowEnergy: true,        // Can die from low energy
  deathGracePeriod: 0.5,           // 0.5 second grace period before death
  
  // Basic survival behaviors
  autoEatWhenNearFood: true,       // Automatically eat when on food
  autoFleeFromDanger: true,         // Automatically flee from poison
  autoRestWhenCritical: false,      // Don't auto-rest (agents decide)
  autoHealWhenSafe: true,          // Automatically heal when safe and well-fed
  autoConserveEnergy: true,         // Automatically conserve energy when low
  
  // Advanced survival mechanics
  energyEfficiency: 0.85,           // 85% energy efficiency (some energy wasted)
  healthResilience: 0.1,           // 10% damage reduction
  hungerTolerance: 30.0,            // Can survive 30 seconds of starvation
  recoveryBoost: 1.2,              // 20% recovery boost when well-fed
  stressPenalty: 0.15,             // 15% penalty when multiple critical needs
};

/**
 * Agent Survival Rules Engine
 * Enforces basic survival rules for agents
 * 
 * This engine applies survival rules consistently, ensuring agents face
 * real consequences for their survival decisions. Works in conjunction
 * with World Rules to create the survival pressure that drives evolution.
 */
export class AgentSurvivalEngine {
  private rules: AgentSurvivalRules;
  private starvationTimers: Map<string, number>; // Track how long agents have been starving

  constructor(rules: AgentSurvivalRules = DEFAULT_AGENT_SURVIVAL_RULES) {
    this.rules = rules;
    this.starvationTimers = new Map();
    this.validateRules();
  }

  /**
   * Validate that rules are within acceptable ranges
   */
  private validateRules(): void {
    if (this.rules.maxEnergy <= 0 || this.rules.maxHealth <= 0) {
      throw new Error('maxEnergy and maxHealth must be positive');
    }
    if (this.rules.hungerIncreaseRate < 0) {
      throw new Error('hungerIncreaseRate must be non-negative');
    }
    if (this.rules.visionRange < 0 || this.rules.detectionRange < 0 || this.rules.awarenessRange < 0) {
      throw new Error('Sensing ranges must be non-negative');
    }
  }

  /**
   * Check if agent is alive based on survival rules
   * Includes grace period for death conditions
   */
  public isAlive(agent: { 
    energy: number; 
    health: number; 
    hunger: number;
    id?: string;
  }): boolean {
    const gracePeriod = this.rules.deathGracePeriod || 0;
    
    // Must have energy above minimum (with grace period)
    if (this.rules.deathFromLowEnergy) {
      const energyThreshold = this.rules.minEnergyToLive - gracePeriod;
      if (agent.energy <= energyThreshold) {
        return false;
      }
    }
    
    // Must have health above minimum (with grace period)
    if (this.rules.deathFromLowHealth) {
      const healthThreshold = this.rules.minHealthToLive - gracePeriod;
      if (agent.health <= healthThreshold) {
        return false;
      }
    }
    
    // Can die from starvation (extreme hunger or prolonged starvation)
    if (this.rules.deathFromStarvation) {
      if (agent.hunger >= this.rules.maxHunger) {
        return false;
      }
      
      // Check hunger tolerance (prolonged starvation)
      if (agent.hunger >= this.rules.hungerFromStarvation && agent.id) {
        const starvationTime = this.starvationTimers.get(agent.id) || 0;
        const tolerance = this.rules.hungerTolerance || Infinity;
        if (starvationTime >= tolerance) {
          return false;
        }
      }
    }
    
    return true;
  }

  /**
   * Update starvation timer for an agent
   */
  public updateStarvationTimer(agentId: string, hunger: number, deltaTime: number): void {
    if (hunger >= this.rules.hungerFromStarvation) {
      const currentTime = this.starvationTimers.get(agentId) || 0;
      this.starvationTimers.set(agentId, currentTime + deltaTime);
    } else {
      // Reset timer if not starving
      this.starvationTimers.delete(agentId);
    }
  }

  /**
   * Reset starvation timer (when agent dies or is removed)
   */
  public resetStarvationTimer(agentId: string): void {
    this.starvationTimers.delete(agentId);
  }

  /**
   * Determine survival priority for agent
   * Returns what the agent should focus on most urgently
   * Uses weighted priority system for more nuanced decisions
   */
  public getSurvivalPriority(agent: { 
    energy: number; 
    health: number; 
    hunger: number;
  }): 'food' | 'health' | 'energy' | 'rest' | 'explore' {
    const weights = this.rules.priorityWeighting || { food: 1.0, health: 0.8, energy: 0.6 };
    
    // Calculate priority scores
    const hungerScore = agent.hunger >= this.rules.criticalHungerThreshold 
      ? (agent.hunger / this.rules.maxHunger) * weights.food 
      : 0;
    
    const healthScore = agent.health <= this.rules.criticalHealthThreshold
      ? (1 - agent.health / this.rules.maxHealth) * weights.health
      : 0;
    
    const energyScore = agent.energy <= this.rules.criticalEnergyThreshold
      ? (1 - agent.energy / this.rules.maxEnergy) * weights.energy
      : 0;
    
    // Priority 1: Critical hunger (starving) - highest priority
    if (hungerScore > 0.6) {
      return 'food';
    }
    
    // Priority 2: Critical health (dying)
    if (healthScore > 0.5) {
      return 'health';
    }
    
    // Priority 3: Critical energy (exhausted)
    if (energyScore > 0.4) {
      return 'energy';
    }
    
    // Priority 4: Rest if well-fed but low energy
    if (agent.hunger < this.rules.restHungerThreshold && agent.energy < 50) {
      return 'rest';
    }
    
    // Priority 5: Explore (not in immediate danger)
    return 'explore';
  }

  /**
   * Calculate hunger increase rate (may vary based on activity)
   */
  public calculateHungerIncrease(isActive: boolean = true): number {
    let rate = this.rules.hungerIncreaseRate;
    
    // Increase hunger faster when active
    if (isActive && this.rules.hungerIncreaseMultiplier) {
      rate *= this.rules.hungerIncreaseMultiplier;
    }
    
    return rate;
  }

  /**
   * Calculate effective hunger reduction from food
   */
  public calculateHungerReduction(foodValue: number): number {
    let reduction = this.rules.hungerReductionPerFood;
    
    // Apply efficiency if enabled
    if (this.rules.hungerReductionEfficiency) {
      reduction *= this.rules.hungerReductionEfficiency;
    }
    
    // Scale with food value
    const baseFoodValue = 25; // Default food value
    reduction *= (foodValue / baseFoodValue);
    
    return Math.max(0, reduction);
  }

  /**
   * Check if agent should automatically eat when on food
   */
  public shouldAutoEat(agent: { hunger: number; energy: number }): boolean {
    if (!this.rules.autoEatWhenNearFood) return false;
    
    // Auto-eat if hungry or low energy
    return agent.hunger > 30 || agent.energy < 80;
  }

  /**
   * Check if agent should automatically flee from danger
   */
  public shouldAutoFlee(agent: { fear: number; health: number }): boolean {
    if (!this.rules.autoFleeFromDanger) return false;
    
    // Auto-flee if high fear or low health
    return agent.fear > 0.4 || agent.health < 50;
  }

  /**
   * Check if agent should automatically heal when safe
   */
  public shouldAutoHeal(agent: { hunger: number; health: number; energy: number }): boolean {
    if (!this.rules.autoHealWhenSafe) return false;
    
    // Auto-heal if well-fed, safe, and health is not max
    return agent.hunger < this.rules.restHungerThreshold && 
           agent.health < this.rules.maxHealth &&
           agent.energy > 30;
  }

  /**
   * Check if agent should automatically conserve energy
   */
  public shouldConserveEnergy(agent: { energy: number }): boolean {
    if (!this.rules.autoConserveEnergy) return false;
    
    // Conserve energy if below critical threshold
    return agent.energy <= this.rules.criticalEnergyThreshold;
  }

  /**
   * Check if agent can rest effectively
   */
  public canRest(agent: { hunger: number; energy: number }): boolean {
    // Can rest if not too hungry and not at max energy
    return agent.hunger < this.rules.restHungerThreshold && agent.energy < this.rules.maxEnergy;
  }

  /**
   * Calculate action energy cost
   */
  public getActionEnergyCost(): number {
    return this.rules.actionEnergyCost || 0;
  }

  /**
   * Calculate action health cost
   */
  public getActionHealthCost(): number {
    return this.rules.actionHealthCost || 0;
  }

  /**
   * Calculate energy recovery from resting (with efficiency multipliers)
   */
  public getRestEnergyRecovery(agent?: { health: number; energy: number }): number {
    let recovery = this.rules.restEnergyRecovery;
    
    // Apply efficiency multiplier if well-rested
    if (agent && this.rules.restEfficiencyMultiplier && agent.health > 70) {
      recovery *= this.rules.restEfficiencyMultiplier;
    }
    
    // Apply recovery boost if well-fed
    if (agent && this.rules.recoveryBoost && agent.energy > 50) {
      recovery *= this.rules.recoveryBoost;
    }
    
    // Apply stress penalty if multiple critical needs
    if (agent && this.isStressed(agent) && this.rules.stressPenalty) {
      recovery *= (1 - this.rules.stressPenalty);
    }
    
    return Math.max(0, recovery);
  }

  /**
   * Calculate health recovery from resting (if well-fed)
   */
  public getRestHealthRecovery(agent: { hunger: number; health?: number; energy?: number }): number {
    if (agent.hunger >= this.rules.restHungerThreshold) {
      return 0;
    }
    
    let recovery = this.rules.restHealthRecovery;
    
    // Apply recovery boost if well-fed
    if (agent.energy !== undefined && this.rules.recoveryBoost && agent.energy > 50) {
      recovery *= this.rules.recoveryBoost;
    }
    
    // Health recovery is slower when already low health
    if (agent.health !== undefined && agent.health < 30) {
      recovery *= 0.5; // 50% slower when critically injured
    }
    
    return Math.max(0, recovery);
  }

  /**
   * Check if agent is stressed (multiple critical needs)
   */
  public isStressed(agent: { energy: number; health: number; hunger: number }): boolean {
    let criticalCount = 0;
    
    if (agent.hunger >= this.rules.criticalHungerThreshold) criticalCount++;
    if (agent.health <= this.rules.criticalHealthThreshold) criticalCount++;
    if (agent.energy <= this.rules.criticalEnergyThreshold) criticalCount++;
    
    return criticalCount >= 2; // Stressed if 2+ critical needs
  }

  /**
   * Calculate effective energy (with efficiency multiplier)
   */
  public calculateEffectiveEnergy(energy: number): number {
    if (!this.rules.energyEfficiency) return energy;
    return energy * this.rules.energyEfficiency;
  }

  /**
   * Calculate effective health (with resilience)
   */
  public calculateEffectiveHealth(health: number): number {
    if (!this.rules.healthResilience) return health;
    // Resilience doesn't change health, but reduces damage taken
    return health;
  }

  /**
   * Calculate damage reduction from health resilience
   */
  public calculateDamageReduction(damage: number): number {
    if (!this.rules.healthResilience) return damage;
    return damage * (1 - this.rules.healthResilience);
  }

  /**
   * Get vision range for agent (may decrease when low energy)
   */
  public getVisionRange(agent?: { energy: number }): number {
    let range = this.rules.visionRange;
    
    // Apply sensing decay when low energy
    if (agent && this.rules.sensingDecay && agent.energy < this.rules.criticalEnergyThreshold) {
      const energyFactor = agent.energy / this.rules.criticalEnergyThreshold;
      range *= (1 - this.rules.sensingDecay * (1 - energyFactor));
    }
    
    return Math.max(1, range); // Minimum 1 tile vision
  }

  /**
   * Get detection range for food/danger (may decrease when low energy)
   */
  public getDetectionRange(agent?: { energy: number }): number {
    let range = this.rules.detectionRange;
    
    // Apply sensing decay when low energy
    if (agent && this.rules.sensingDecay && agent.energy < this.rules.criticalEnergyThreshold) {
      const energyFactor = agent.energy / this.rules.criticalEnergyThreshold;
      range *= (1 - this.rules.sensingDecay * (1 - energyFactor));
    }
    
    return Math.max(1, range); // Minimum 1 tile detection
  }

  /**
   * Get awareness range for other agents (may decrease when low energy)
   */
  public getAwarenessRange(agent?: { energy: number }): number {
    let range = this.rules.awarenessRange;
    
    // Apply sensing decay when low energy
    if (agent && this.rules.sensingDecay && agent.energy < this.rules.criticalEnergyThreshold) {
      const energyFactor = agent.energy / this.rules.criticalEnergyThreshold;
      range *= (1 - this.rules.sensingDecay * (1 - energyFactor));
    }
    
    return Math.max(1, range); // Minimum 1 tile awareness
  }

  /**
   * Check if sensing is accurate (may have false positives/negatives)
   */
  public isSensingAccurate(): boolean {
    if (!this.rules.sensingAccuracy) return true;
    return Math.random() < this.rules.sensingAccuracy;
  }

  /**
   * Check if agent is in critical state
   */
  public isCritical(agent: { energy: number; health: number; hunger: number }): boolean {
    return agent.hunger >= this.rules.criticalHungerThreshold ||
           agent.health <= this.rules.criticalHealthThreshold ||
           agent.energy <= this.rules.criticalEnergyThreshold;
  }

  /**
   * Get critical level (0 = not critical, 1 = one critical need, 2 = two, 3 = all three)
   */
  public getCriticalLevel(agent: { energy: number; health: number; hunger: number }): number {
    let level = 0;
    if (agent.hunger >= this.rules.criticalHungerThreshold) level++;
    if (agent.health <= this.rules.criticalHealthThreshold) level++;
    if (agent.energy <= this.rules.criticalEnergyThreshold) level++;
    return level;
  }

  /**
   * Check if agent is thriving (can reproduce)
   */
  public isThriving(agent: { energy: number; health: number; hunger: number; age: number }, minAge: number = 8): boolean {
    return agent.energy > 75 &&
           agent.health > 60 &&
           agent.hunger < 40 &&
           agent.age >= minAge;
  }

  /**
   * Get survival status description
   */
  public getSurvivalStatus(agent: { energy: number; health: number; hunger: number }): string {
    if (!this.isAlive(agent)) {
      return 'DEAD';
    }
    
    const criticalLevel = this.getCriticalLevel(agent);
    if (criticalLevel >= 3) {
      return 'CRITICAL';
    }
    
    if (this.isStressed(agent)) {
      return 'STRESSED';
    }
    
    const priority = this.getSurvivalPriority(agent);
    switch (priority) {
      case 'food':
        return 'STARVING';
      case 'health':
        return 'INJURED';
      case 'energy':
        return 'EXHAUSTED';
      case 'rest':
        return 'RESTING';
      default:
        return 'HEALTHY';
    }
  }

  /**
   * Get survival score (0-100, higher is better)
   */
  public getSurvivalScore(agent: { energy: number; health: number; hunger: number }): number {
    const energyScore = (agent.energy / this.rules.maxEnergy) * 33.33;
    const healthScore = (agent.health / this.rules.maxHealth) * 33.33;
    const hungerScore = (1 - agent.hunger / this.rules.maxHunger) * 33.33;
    
    let score = energyScore + healthScore + hungerScore;
    
    // Penalty for stress
    if (this.isStressed(agent) && this.rules.stressPenalty) {
      score *= (1 - this.rules.stressPenalty);
    }
    
    return Math.max(0, Math.min(100, score));
  }

  /**
   * Get all current rules
   */
  public getRules(): AgentSurvivalRules {
    return { ...this.rules }; // Return copy to prevent external mutation
  }

  /**
   * Update rules (with validation)
   */
  public updateRules(updates: Partial<AgentSurvivalRules>): void {
    this.rules = { ...this.rules, ...updates };
    this.validateRules();
  }

  /**
   * Get starvation timer for an agent
   */
  public getStarvationTimer(agentId: string): number {
    return this.starvationTimers.get(agentId) || 0;
  }
}

/**
 * Basic survival actions that agents can perform
 * 
 * These actions are the fundamental behaviors agents use to survive.
 * All actions respect survival rules and world rules.
 */
export class AgentSurvivalActions {
  /**
   * Agent rests (recovers energy/health)
   * Uses improved recovery calculations with efficiency multipliers
   */
  public static rest(agent: Agent, deltaTime: number, survivalEngine: AgentSurvivalEngine): void {
    if (!survivalEngine.canRest(agent)) {
      return;
    }
    
    const energyRecovery = survivalEngine.getRestEnergyRecovery(agent);
    const healthRecovery = survivalEngine.getRestHealthRecovery(agent);
    
    agent.energy = Math.min(
      survivalEngine.getRules().maxEnergy,
      agent.energy + energyRecovery * deltaTime
    );
    
    agent.health = Math.min(
      survivalEngine.getRules().maxHealth,
      agent.health + healthRecovery * deltaTime
    );
  }

  /**
   * Agent eats food
   * Uses improved hunger reduction calculations
   */
  public static eat(agent: Agent, foodValue: number, survivalEngine: AgentSurvivalEngine): void {
    const rules = survivalEngine.getRules();
    
    // Increase energy (with efficiency)
    const effectiveEnergy = survivalEngine.calculateEffectiveEnergy(foodValue);
    agent.energy = Math.min(rules.maxEnergy, agent.energy + effectiveEnergy);
    
    // Decrease hunger (with efficiency)
    const hungerReduction = survivalEngine.calculateHungerReduction(foodValue);
    agent.hunger = Math.max(0, agent.hunger - hungerReduction);
  }

  /**
   * Agent takes damage
   * Applies health resilience for damage reduction
   */
  public static takeDamage(agent: Agent, damage: number, survivalEngine: AgentSurvivalEngine): void {
    const reducedDamage = survivalEngine.calculateDamageReduction(damage);
    agent.health = Math.max(0, agent.health - reducedDamage);
  }

  /**
   * Agent heals
   */
  public static heal(agent: Agent, amount: number, survivalEngine: AgentSurvivalEngine): void {
    const rules = survivalEngine.getRules();
    
    // Apply recovery boost if well-fed
    let effectiveAmount = amount;
    if (agent.hunger < rules.restHungerThreshold && rules.recoveryBoost) {
      effectiveAmount *= rules.recoveryBoost;
    }
    
    agent.health = Math.min(rules.maxHealth, agent.health + effectiveAmount);
  }

  /**
   * Agent performs an action (costs energy/health)
   */
  public static performAction(agent: Agent, survivalEngine: AgentSurvivalEngine): boolean {
    const energyCost = survivalEngine.getActionEnergyCost();
    const healthCost = survivalEngine.getActionHealthCost();
    
    if (agent.energy < energyCost || agent.health < healthCost) {
      return false; // Cannot perform action
    }
    
    agent.energy -= energyCost;
    agent.health -= healthCost;
    return true;
  }

  /**
   * Agent conserves energy (reduces activity)
   */
  public static conserveEnergy(agent: Agent, deltaTime: number, survivalEngine: AgentSurvivalEngine): void {
    if (!survivalEngine.shouldConserveEnergy(agent)) {
      return;
    }
    
    // Reduce movement speed, action frequency, etc.
    // This is handled by the agent's decision-making, not here
    // But we can track that the agent is conserving
  }
}
