/**
 * MICROCODE INTERPRETER
 * 
 * Agents have "microcode programs" - simple instruction sets that determine their behavior.
 * These programs mutate and evolve, allowing agents to "write their own code."
 * 
 * 🔥 EVOLVING INSTRUCTIONS: Agents can discover NEW instructions over time!
 * When a creature discovers a useful pattern (like "BUILD_HOME"), future generations
 * can inherit and use it. The language expands like tech evolution.
 * 
 * Instruction Format:
 * - Each instruction is a string like "IF_HUNGER_GT_60 THEN MOVE_TOWARD_FOOD"
 * - Simple condition -> action pattern
 * - Programs are evaluated in order, first matching condition executes
 */

/**
 * Clean Microcode Format (easy JSON, evolves clean)
 * Each rule: { when, value, action, weight }
 */
export interface MicrocodeInstruction {
  when: string;    // Condition type: "ENERGY_LT", "POISON_NEAR", "FOOD_MEMORY", "TRUE", etc.
  value: number;   // Threshold/parameter: 55 for energy, 2 for distance, etc.
  action: string;   // What to do: "SEEK_FOOD", "AVOID_POISON", "EXPLORE", etc.
  weight: number;  // How important (0-10, higher = more important)
}

// Legacy support for backward compatibility
export interface LegacyMicrocodeInstruction {
  condition: string;
  action: string;
  priority: number;
  parameters?: {
    threshold?: number;
    distance?: number;
    direction?: number;
    multiplier?: number;
  };
}

/**
 * 🔥 Microcode v4: Function Definition
 * Agents can define reusable routines
 */
export interface MicrocodeFunction {
  name: string;                    // Function name: "FIND_FOOD", "ESCAPE", etc.
  instructions: MicrocodeInstruction[];  // Function body
  parameters?: string[];          // Future: function parameters
}

/**
 * 🔥 Microcode v2: Loop Block
 * Agents can repeat actions safely
 */
export interface MicrocodeLoop {
  maxIterations: number;          // Maximum iterations (safety limit: 1-10)
  instructions: MicrocodeInstruction[];  // Loop body
  condition?: string;             // Optional: continue while condition is true
}

export interface MicrocodeProgram {
  instructions: MicrocodeInstruction[];
  functions?: MicrocodeFunction[];  // 🔥 v4: Defined functions/macros
  loops?: MicrocodeLoop[];          // 🔥 v2: Defined loops
  fitness: number;    // How well this program performs
  generation: number; // When it was created
  parentId?: string;  // Which agent created it
  discoveredInstructions?: string[];  // 🔥 v5: Instructions this agent discovered
}

export interface SensorData {
  // Directional sensors (0-360 degrees, -1 if not found)
  foodDirection: number;      // Direction to nearest food (-1 if none)
  foodDistance: number;      // Distance to nearest food (Infinity if none)
  poisonDirection: number;    // Direction to nearest poison (-1 if none)
  poisonDistance: number;      // Distance to nearest poison (Infinity if none)
  enemyDirection: number;     // Direction to nearest enemy (-1 if none)
  enemyDistance: number;       // Distance to nearest enemy (Infinity if none)
  wallDirection: number;       // Direction to nearest wall (-1 if none)
  wallDistance: number;       // Distance to nearest wall (Infinity if none)
  
  // Proximity sensors (boolean-like but with distance)
  foodNear: boolean;           // Food within 2 tiles
  poisonNear: boolean;         // Poison within 2 tiles
  enemyNear: boolean;          // Enemy within 2 tiles
  wallNear: boolean;           // Wall within 1 tile
  
  // State sensors
  energyLevel: number;        // 0-100 energy
  healthLevel: number;        // 0-100 health
  hungerLevel: number;        // 0-100 hunger
  ageLevel: number;           // Age in seconds
}

export class MicrocodeInterpreter {
  // ✅ Safety limits to prevent infinite loops and softlocks
  private static readonly MAX_INSTRUCTIONS_PER_TICK = 20;
  private static readonly MAX_LOOP_COUNT = 5;
  private static readonly MAX_PROGRAM_LENGTH = 50;

  /**
   * Execute microcode program with SCORING SYSTEM
   * Each rule gives a score, highest score wins (not just first match)
   * 
   * 🔥 v5: Now tracks instruction discoveries!
   */
  public static execute(
    program: MicrocodeProgram,
    context: {
      hunger: number;
      health: number;
      energy: number;
      age: number;
      x: number;
      y: number;
      nearbyFood?: { x: number; y: number; distance: number } | null;
      nearbyDanger?: { x: number; y: number; distance: number } | null;
      nearbyAgents: Array<{ id: string; x: number; y: number; distance: number; health?: number; hunger?: number; role?: string }>;
      inventory: { wood: number; stone: number; food: number; iron?: number };
      hasSafeZone: boolean;
      dna: { aggression: number; curiosity: number; fear: number; socialness: number; loyalty: number };
      mode?: 'SURVIVE' | 'HUNT' | 'BUILD'; // 🔥 Goal mode
      memory?: {
        lastFoodLocation?: { x: number; y: number; tick: number };
        lastDamageLocation?: { x: number; y: number; tick: number };
        homeLocation?: { x: number; y: number };
      };
      currentTick?: number;
      agentId?: string;  // 🔥 v5: For discovery tracking
      generation?: number;  // 🔥 v5: For discovery tracking
    }
  ): { action: string; targetX?: number; targetY?: number; targetId?: string; memoryUpdate?: { [key: string]: any } } | null {
    // Reset call stack and instruction counter for new execution
    this.callStack = [];
    this.instructionCounter = 0;
    this.loopCounter = new Map<string, number>();
    this.loopIterationCount.clear();
    
    // ✅ Enforce max program length - truncate if too long
    const normalizedInstructions = this.normalizeInstructions(program.instructions);
    const instructions = normalizedInstructions.slice(0, this.MAX_PROGRAM_LENGTH);
    
    // Build sensor data from context
    const sensors = this.buildSensors(context);
    
    // 🔥 v4: Process function definitions first (extract them from instructions)
    const { mainInstructions, functions } = this.extractFunctions(instructions, program.functions || []);
    
    // 🔥 v2: Extract loop definitions from instructions
    const { finalInstructions, loops } = this.extractLoops(mainInstructions, program.loops || []);
    
    // ✅ Enforce max program length on final instructions too
    const limitedInstructions = finalInstructions.slice(0, this.MAX_PROGRAM_LENGTH);
    
    // Score each instruction using new format
    const scoredActions: Array<{ action: string; score: number; targetX?: number; targetY?: number; targetId?: string; memoryUpdate?: { [key: string]: any } }> = [];
    
    for (const rule of limitedInstructions) {
      // ✅ Check instruction limit
      if (this.instructionCounter >= this.MAX_INSTRUCTIONS_PER_TICK) {
        break;
      }
      
      // ✅ Check loop limit for this action pattern
      const actionKey = `${rule.when}_${rule.action}`;
      const loopCount = this.loopCounter.get(actionKey) || 0;
      if (loopCount >= this.MAX_LOOP_COUNT) {
        continue; // Skip this instruction if it's been executed too many times
      }
      
      this.instructionCounter++;
      this.loopCounter.set(actionKey, loopCount + 1);
      
      const score = this.scoreRuleNew(rule, sensors, context);
      if (score > 0) {
        // 🔥 v2: Check if action is a loop call
        if (rule.action.startsWith('LOOP_') || rule.action.startsWith('LOOP ')) {
          const loopName = rule.action.replace(/^LOOP_?/, '').trim();
          const loopResult = this.executeLoop(loopName, loops, context, sensors, program, functions);
          if (loopResult) {
            scoredActions.push({
              ...loopResult,
              score: score * rule.weight
            });
          }
        }
        // 🔥 v4: Check if action is a function call
        else if (rule.action.startsWith('CALL_') || rule.action.startsWith('CALL ')) {
          const functionName = rule.action.replace(/^CALL_?/, '').trim();
          const functionResult = this.callFunction(functionName, functions, context, sensors, program);
          if (functionResult) {
            scoredActions.push({
              ...functionResult,
              score: score * rule.weight
            });
          }
        } else {
          const actionResult = this.executeActionNew(rule.action, context, sensors, rule);
          if (actionResult) {
            scoredActions.push({
              ...actionResult,
              score: score * rule.weight // Weight by rule weight
            });
          }
        }
      }
    }
    
    // Return highest scoring action (makes them "think" not just obey)
    if (scoredActions.length > 0) {
      scoredActions.sort((a, b) => b.score - a.score);
      const bestAction = scoredActions[0];
      
      // 🔥 v5: Check for instruction discovery opportunities
      if (context.agentId && context.currentTick !== undefined && context.generation !== undefined) {
        this.checkForDiscovery(
          bestAction.action,
          context.agentId,
          context.generation,
          context.currentTick,
          program,
          context
        );
      }
      
      return bestAction;
    }

    // Default: random exploration
    return { action: 'RANDOM_MOVE' };
  }

  /**
   * 🔥 v5: Check if an action pattern should be discovered as a new instruction
   * Called when agents successfully use novel patterns
   */
  private static checkForDiscovery(
    action: string,
    agentId: string,
    generation: number,
    tick: number,
    program: MicrocodeProgram,
    context: any
  ): void {
    // TODO: InstructionRegistry not yet implemented
    // const registry = InstructionRegistry.getInstance();
    
    // Skip if it's already a known instruction
    // if (registry.hasInstruction(action)) {
    //   return;
    // }
    
    // Check for discovery opportunities based on action patterns
    // Example: "BUILD_HOME" when safe AND has materials
    const discoveryPatterns = [
      {
        pattern: /BUILD_HOME|BUILD_HOUSE/i,
        condition: 'safe AND materials',
        check: () => {
          const safe = context.health > 50 && context.energy > 50 && !context.nearbyDanger;
          const hasMaterials = (context.inventory.wood >= 2 && context.inventory.stone >= 1);
          return safe && hasMaterials;
        }
      },
      {
        pattern: /FARM|PLANT_FOOD|GROW_FOOD/i,
        condition: 'has seeds AND safe',
        check: () => {
          const hasSeeds = context.inventory.berries > 0 || context.inventory.food > 0;
          const safe = context.health > 40;
          return hasSeeds && safe;
        }
      },
      {
        pattern: /DEFEND|PROTECT_HOME/i,
        condition: 'has home AND enemy near',
        check: () => {
          const hasHome = context.memory?.homeLocation !== undefined;
          const enemyNear = context.nearbyAgents.some((a: any) => a.role === 'killer' || (a.health || 100) < 30);
          return hasHome && enemyNear;
        }
      },
      {
        pattern: /TRADE|EXCHANGE/i,
        condition: 'has resources AND nearby agents',
        check: () => {
          const hasResources = context.inventory.food > 0 || context.inventory.wood > 0;
          const nearby = context.nearbyAgents.length > 0;
          return hasResources && nearby;
        }
      },
      {
        pattern: /CRAFT|MAKE_TOOL/i,
        condition: 'has materials AND energy',
        check: () => {
          const hasMaterials = context.inventory.wood > 0 && context.inventory.stone > 0;
          const hasEnergy = context.energy > 60;
          return hasMaterials && hasEnergy;
        }
      }
    ];
    
    // Check if action matches a discovery pattern
    for (const discovery of discoveryPatterns) {
      if (discovery.pattern.test(action) && discovery.check()) {
        // TODO: InstructionRegistry not yet implemented
        // Discover the instruction!
        // const instruction = registry.discoverInstruction(
        //   action,
        //   agentId,
        //   generation,
        //   tick,
        //   discovery.condition
        // );
        
        // Track in program (even without registry)
        if (!program.discoveredInstructions) {
          program.discoveredInstructions = [];
        }
        if (!program.discoveredInstructions.includes(action)) {
          program.discoveredInstructions.push(action);
        }
        break;
      }
    }
    
    // Also check for novel condition+action combinations
    // Example: "IF safe AND wood > 3 THEN BUILD_HOME"
    const rule = program.instructions.find(r => r.action === action);
    if (rule) {
      const novelCombination = this.isNovelCombination(rule.when, action);
      if (novelCombination && Math.random() < 0.1) { // 10% chance to discover
        // TODO: InstructionRegistry not yet implemented
        // const registry = InstructionRegistry.getInstance();
        // registry.discoverInstruction(
        //   action,
        //   agentId,
        //   generation,
        //   tick,
        //   rule.when
        // );
        
        // Track in program (even without registry)
        if (!(program as any).discoveredInstructions) {
          (program as any).discoveredInstructions = [];
        }
        if (!(program as any).discoveredInstructions.includes(action)) {
          (program as any).discoveredInstructions.push(action);
        }
      }
    }
  }
  
  /**
   * Check if a condition+action combination is novel (not commonly used)
   */
  private static isNovelCombination(when: string, action: string): boolean {
    // Simple heuristic: check if it's a rare combination
    // In a real system, you'd track usage statistics
    const commonCombinations = [
      { when: 'HUNGER_GT', action: 'MOVE_TOWARD_FOOD' },
      { when: 'POISON_NEAR', action: 'FLEE' },
      { when: 'ENERGY_LT', action: 'REST' }
    ];
    
    const isCommon = commonCombinations.some(c => 
      c.when === when && c.action === action
    );
    
    return !isCommon;
  }

  // 🔥 v4: Call stack to prevent infinite recursion
  private static callStack: string[] = [];
  private static maxCallDepth = 5;
  
  // ✅ Safety counters for loop and instruction limits
  private static instructionCounter: number = 0;
  private static loopCounter: Map<string, number> = new Map();
  
  // 🔥 v2: Loop execution state (prevents infinite loops)
  private static loopIterationCount: Map<string, number> = new Map();
  private static maxLoopIterations = 10; // Hard safety limit per loop

  /**
   * 🔥 v4: Extract function definitions from instructions
   * Functions are defined as: DEF FUNCTION_NAME: ... END
   */
  private static extractFunctions(
    instructions: MicrocodeInstruction[],
    existingFunctions: MicrocodeFunction[]
  ): { mainInstructions: MicrocodeInstruction[]; functions: MicrocodeFunction[] } {
    const mainInstructions: MicrocodeInstruction[] = [];
    const functions: MicrocodeFunction[] = [...existingFunctions];
    let inFunction = false;
    let currentFunction: MicrocodeFunction | null = null;
    let functionInstructions: MicrocodeInstruction[] = [];

    for (const inst of instructions) {
      const action = inst.action.toUpperCase().trim();
      
      // Check for function definition start
      if (action.startsWith('DEF ') || action.startsWith('DEF_')) {
        const functionName = action.replace(/^DEF_?/, '').replace(/:/, '').trim();
        inFunction = true;
        currentFunction = {
          name: functionName,
          instructions: []
        };
        continue;
      }

      // Check for function definition end
      if (action === 'END' || action === 'RETURN' || action === 'END_FUNCTION') {
        if (inFunction && currentFunction) {
          currentFunction.instructions = functionInstructions;
          functions.push(currentFunction);
          inFunction = false;
          currentFunction = null;
          functionInstructions = [];
        }
        continue;
      }

      // If inside function, add to function body
      if (inFunction && currentFunction) {
        functionInstructions.push(inst);
      } else {
        // Otherwise, add to main instructions
        mainInstructions.push(inst);
      }
    }

    // Handle function that wasn't closed
    if (inFunction && currentFunction) {
      currentFunction.instructions = functionInstructions;
      functions.push(currentFunction);
    }

    return { mainInstructions, functions };
  }

  /**
   * 🔥 v4: Call a function by name
   */
  private static callFunction(
    functionName: string,
    functions: MicrocodeFunction[],
    context: typeof MicrocodeInterpreter.execute extends (p: any, c: infer C) => any ? C : never,
    sensors: SensorData,
    program: MicrocodeProgram
  ): { action: string; targetX?: number; targetY?: number; targetId?: string; memoryUpdate?: { [key: string]: any } } | null {
    // ✅ Prevent infinite recursion
    if (this.callStack.length >= this.maxCallDepth) {
      return null;
    }

    // ✅ Check instruction limit
    if (this.instructionCounter >= this.MAX_INSTRUCTIONS_PER_TICK) {
      return null;
    }

    // Check if function exists
    const func = functions.find(f => f.name.toUpperCase() === functionName.toUpperCase());
    if (!func) {
      return null;
    }

    // Prevent recursive calls to same function
    if (this.callStack.includes(functionName)) {
      return null;
    }

    // Add to call stack
    this.callStack.push(functionName);

    // ✅ Enforce max program length on function instructions
    const limitedInstructions = func.instructions.slice(0, this.MAX_PROGRAM_LENGTH);

    // Execute function instructions
    const sensorsNew = this.buildSensors(context);
    const scoredActions: Array<{ action: string; score: number; targetX?: number; targetY?: number; targetId?: string; memoryUpdate?: { [key: string]: any } }> = [];

    for (const rule of limitedInstructions) {
      // ✅ Check instruction limit
      if (this.instructionCounter >= this.MAX_INSTRUCTIONS_PER_TICK) {
        break;
      }
      
      // ✅ Check loop limit for this action pattern
      const actionKey = `${functionName}_${rule.when}_${rule.action}`;
      const loopCount = this.loopCounter.get(actionKey) || 0;
      if (loopCount >= this.MAX_LOOP_COUNT) {
        continue; // Skip this instruction if it's been executed too many times
      }
      
      this.instructionCounter++;
      this.loopCounter.set(actionKey, loopCount + 1);
      
      const score = this.scoreRuleNew(rule, sensorsNew, context);
      if (score > 0) {
        // Handle nested function calls
        if (rule.action.startsWith('CALL_') || rule.action.startsWith('CALL ')) {
          const nestedFunctionName = rule.action.replace(/^CALL_?/, '').trim();
          const nestedResult = this.callFunction(nestedFunctionName, functions, context, sensorsNew, program);
          if (nestedResult) {
            scoredActions.push({
              ...nestedResult,
              score: score * rule.weight
            });
          }
        } else if (rule.action === 'RETURN') {
          // Return from function
          break;
        } else {
          const actionResult = this.executeActionNew(rule.action, context, sensorsNew, rule);
          if (actionResult) {
            scoredActions.push({
              ...actionResult,
              score: score * rule.weight
            });
          }
        }
      }
    }

    // Remove from call stack
    this.callStack.pop();

    // Return highest scoring action from function
    if (scoredActions.length > 0) {
      scoredActions.sort((a, b) => b.score - a.score);
      return scoredActions[0];
    }

    return null;
  }

  /**
   * 🔥 v2: Extract loop definitions from instructions
   * Loops are defined as: LOOP NAME COUNT: ... END_LOOP
   */
  private static extractLoops(
    instructions: MicrocodeInstruction[],
    existingLoops: MicrocodeLoop[]
  ): { finalInstructions: MicrocodeInstruction[]; loops: MicrocodeLoop[] } {
    const finalInstructions: MicrocodeInstruction[] = [];
    const loops: MicrocodeLoop[] = [...existingLoops];
    let inLoop = false;
    let currentLoop: MicrocodeLoop | null = null;
    let loopInstructions: MicrocodeInstruction[] = [];
    let loopName = '';

    for (const inst of instructions) {
      const action = inst.action.toUpperCase().trim();
      
      // Check for loop definition start: LOOP NAME COUNT or LOOP_NAME COUNT
      if (action.startsWith('LOOP ') || action.startsWith('LOOP_')) {
        const loopDef = action.replace(/^LOOP_?/, '').trim();
        // Parse: "NAME COUNT" or just "NAME" (default count = 3)
        const parts = loopDef.split(/\s+/);
        loopName = parts[0] || 'LOOP';
        const count = parts.length > 1 ? parseInt(parts[1]) || 3 : 3;
        const maxIterations = Math.min(Math.max(1, count), this.maxLoopIterations); // Clamp 1-10
        
        inLoop = true;
        currentLoop = {
          maxIterations: maxIterations,
          instructions: []
        };
        continue;
      }

      // Check for loop definition end
      if (action === 'END_LOOP' || action === 'ENDLOOP' || action === 'LOOP_END') {
        if (inLoop && currentLoop) {
          currentLoop.instructions = loopInstructions;
          // Use loop name or generate one
          if (loopName && !loops.find(l => (l as any).name === loopName)) {
            (currentLoop as any).name = loopName;
          }
          loops.push(currentLoop);
          inLoop = false;
          currentLoop = null;
          loopInstructions = [];
          loopName = '';
        }
        continue;
      }

      // If inside loop, add to loop body
      if (inLoop && currentLoop) {
        loopInstructions.push(inst);
      } else {
        // Otherwise, add to main instructions
        finalInstructions.push(inst);
      }
    }

    // Handle loop that wasn't closed
    if (inLoop && currentLoop) {
      currentLoop.instructions = loopInstructions;
      if (loopName) {
        (currentLoop as any).name = loopName;
      }
      loops.push(currentLoop);
    }

    return { finalInstructions, loops };
  }

  /**
   * 🔥 v2: Execute a loop by name
   */
  private static executeLoop(
    loopName: string,
    loops: MicrocodeLoop[],
    context: typeof MicrocodeInterpreter.execute extends (p: any, c: infer C) => any ? C : never,
    sensors: SensorData,
    program: MicrocodeProgram,
    functions: MicrocodeFunction[]
  ): { action: string; targetX?: number; targetY?: number; targetId?: string; memoryUpdate?: { [key: string]: any } } | null {
    // Find loop by name or index
    let loop: MicrocodeLoop | undefined;
    const loopIndex = parseInt(loopName);
    if (!isNaN(loopIndex) && loopIndex >= 0 && loopIndex < loops.length) {
      loop = loops[loopIndex];
    } else {
      loop = loops.find(l => (l as any).name?.toUpperCase() === loopName.toUpperCase());
    }

    if (!loop) {
      return null;
    }

    // Check loop execution limit
    const loopKey = `loop_${loopName}`;
    const currentIterations = this.loopIterationCount.get(loopKey) || 0;
    if (currentIterations >= loop.maxIterations) {
      return null; // Loop exhausted
    }

    // Check global loop execution limit
    if (currentIterations >= this.maxLoopIterations) {
      return null;
    }

    // Increment iteration counter
    this.loopIterationCount.set(loopKey, currentIterations + 1);

    // Execute loop body
    const scoredActions: Array<{ action: string; score: number; targetX?: number; targetY?: number; targetId?: string; memoryUpdate?: { [key: string]: any } }> = [];
    
    for (const rule of loop.instructions) {
      // Check instruction limit
      if (this.instructionCounter >= this.MAX_INSTRUCTIONS_PER_TICK) {
        break;
      }

      this.instructionCounter++;
      
      const score = this.scoreRuleNew(rule, sensors, context);
      if (score > 0) {
        // Handle nested function calls
        if (rule.action.startsWith('CALL_') || rule.action.startsWith('CALL ')) {
          const functionName = rule.action.replace(/^CALL_?/, '').trim();
          const functionResult = this.callFunction(functionName, functions, context, sensors, program);
          if (functionResult) {
            scoredActions.push({
              ...functionResult,
              score: score * rule.weight
            });
          }
        }
        // Handle nested loops
        else if (rule.action.startsWith('LOOP_') || rule.action.startsWith('LOOP ')) {
          const nestedLoopName = rule.action.replace(/^LOOP_?/, '').trim();
          const nestedLoopResult = this.executeLoop(nestedLoopName, loops, context, sensors, program, functions);
          if (nestedLoopResult) {
            scoredActions.push({
              ...nestedLoopResult,
              score: score * rule.weight
            });
          }
        } else {
          const actionResult = this.executeActionNew(rule.action, context, sensors, rule);
          if (actionResult) {
            scoredActions.push({
              ...actionResult,
              score: score * rule.weight
            });
          }
        }
      }
    }

    // Return highest scoring action from loop
    if (scoredActions.length > 0) {
      scoredActions.sort((a, b) => b.score - a.score);
      return scoredActions[0];
    }

    return null;
  }

  /**
   * Normalize instructions - convert legacy format to new format
   */
  private static normalizeInstructions(instructions: MicrocodeInstruction[]): MicrocodeInstruction[] {
    return instructions.map(inst => {
      // Check if already in new format
      if ('when' in inst && 'value' in inst && 'weight' in inst) {
        return inst as MicrocodeInstruction;
      }
      
      // Convert legacy format
      const legacy = inst as any as LegacyMicrocodeInstruction;
      const when = legacy.condition || 'TRUE';
      const value = legacy.parameters?.threshold || legacy.parameters?.distance || 0;
      const action = legacy.action || 'EXPLORE';
      const weight = (legacy.priority || 50) / 10; // Convert 0-100 priority to 0-10 weight
      
      return { when, value, action, weight };
    });
  }

  /**
   * Build sensor data from context
   * Uses simple 4-directional radar (up/down/left/right)
   */
  private static buildSensors(context: {
    x: number;
    y: number;
    energy: number;
    health: number;
    hunger: number;
    age: number;
    nearbyFood?: { x: number; y: number; distance: number; direction?: string } | null;
    nearbyDanger?: { x: number; y: number; distance: number; direction?: string } | null;
    nearbyAgents: Array<{ id: string; x: number; y: number; distance: number; health?: number; hunger?: number; role?: string }>;
    hasSafeZone: boolean;
  }): SensorData {
    // Simple 4-directional radar: convert direction string to angle
    let foodDirection = -1;
    let foodDistance = Infinity;
    if (context.nearbyFood && context.nearbyFood.direction) {
      foodDistance = context.nearbyFood.distance;
      // Convert direction string to angle (for compatibility)
      const dirMap: { [key: string]: number } = {
        'up': 270,    // -90 degrees
        'down': 90,   // +90 degrees
        'left': 180,  // 180 degrees
        'right': 0    // 0 degrees
      };
      foodDirection = dirMap[context.nearbyFood.direction] || -1;
    }

    let poisonDirection = -1;
    let poisonDistance = Infinity;
    if (context.nearbyDanger && context.nearbyDanger.direction) {
      poisonDistance = context.nearbyDanger.distance;
      // Convert direction string to angle (for compatibility)
      const dirMap: { [key: string]: number } = {
        'up': 270,
        'down': 90,
        'left': 180,
        'right': 0
      };
      poisonDirection = dirMap[context.nearbyDanger.direction] || -1;
    }

    // Find nearest enemy (agent with low health or killer role)
    let enemyDirection = -1;
    let enemyDistance = Infinity;
    const enemies = context.nearbyAgents.filter(a => 
      a.role === 'killer' || (a.health !== undefined && a.health < 30)
    );
    if (enemies.length > 0) {
      const nearest = enemies.reduce((prev, curr) => 
        curr.distance < prev.distance ? curr : prev
      );
      const dx = nearest.x - context.x;
      const dy = nearest.y - context.y;
      enemyDistance = nearest.distance;
      enemyDirection = Math.atan2(dy, dx) * (180 / Math.PI);
      if (enemyDirection < 0) enemyDirection += 360;
    }

    // Wall detection - check nearby tiles for walls
    let wallDirection = -1;
    let wallDistance = Infinity;
    // Check in 8 directions for walls (simplified - would need world context for full detection)
    // For now, this is a placeholder - can be enhanced with world.getTile() calls

    return {
      foodDirection,
      foodDistance,
      poisonDirection,
      poisonDistance,
      enemyDirection,
      enemyDistance,
      wallDirection,
      wallDistance,
      foodNear: foodDistance <= 2,
      poisonNear: poisonDistance <= 2,
      enemyNear: enemyDistance <= 2,
      wallNear: wallDistance <= 1,
      energyLevel: context.energy,
      healthLevel: context.health,
      hungerLevel: context.hunger,
      ageLevel: context.age
    };
  }

  /**
   * Score a rule using new format (when, value, action, weight)
   */
  private static scoreRuleNew(
    rule: MicrocodeInstruction,
    sensors: SensorData,
    context: typeof MicrocodeInterpreter.execute extends (p: any, c: infer C) => any ? C : never
  ): number {
    const when = rule.when.toUpperCase().trim();
    const value = rule.value;
    let score = 0;

    // Memory-based conditions
    if (when === 'FOOD_MEMORY' && context.memory?.lastFoodLocation) {
      const mem = context.memory.lastFoodLocation;
      const age = (context.currentTick || 0) - mem.tick;
      if (age < value) { // value = memory age threshold
        const dx = mem.x - context.x;
        const dy = mem.y - context.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        score = 100 - (dist * 10) - (age * 2); // Closer and fresher = higher score
        score = Math.max(0, Math.min(100, score));
      }
    }

    if (when === 'DAMAGE_MEMORY' && context.memory?.lastDamageLocation) {
      const mem = context.memory.lastDamageLocation;
      const age = (context.currentTick || 0) - mem.tick;
      if (age < value) { // value = memory age threshold
        const dx = mem.x - context.x;
        const dy = mem.y - context.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        // Avoid damage locations - closer = higher score (to avoid)
        score = dist < 3 ? (100 - dist * 20) : 0;
        score = Math.max(0, Math.min(100, score));
      }
    }

    if (when === 'HOME_MEMORY' && context.memory?.homeLocation) {
      const home = context.memory.homeLocation;
      const dx = home.x - context.x;
      const dy = home.y - context.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > value) { // value = distance threshold to return home
        score = dist * 5; // Further = higher score (want to return)
        score = Math.max(0, Math.min(100, score));
      }
    }

    // Energy conditions
    if (when === 'ENERGY_LT') {
      score = Math.max(0, value - sensors.energyLevel) * 2; // Lower energy = higher score
    } else if (when === 'ENERGY_GT') {
      score = Math.max(0, sensors.energyLevel - value) * 1;
    }

    // Hunger conditions
    if (when === 'HUNGER_GT' || when === 'STARVING') {
      score = Math.max(0, sensors.hungerLevel - value) * 2;
    } else if (when === 'HUNGER_LT') {
      score = Math.max(0, value - sensors.hungerLevel) * 2;
    }

    // Health conditions
    if (when === 'HEALTH_LT' || when === 'INJURED') {
      score = Math.max(0, value - sensors.healthLevel) * 3; // Urgent!
    } else if (when === 'HEALTH_GT') {
      score = Math.max(0, sensors.healthLevel - value) * 1;
    }

    // Distance-based sensors
    if (when === 'FOOD_DISTANCE' || when === 'FOOD_NEAR' || when === 'FOOD_SEEN') {
      if (sensors.foodDistance <= value) {
        score = 100 - (sensors.foodDistance * (20 / value));
        score = Math.max(0, Math.min(100, score));
      }
    }

    if (when === 'POISON_DISTANCE' || when === 'POISON_NEAR' || when === 'AVOID_POISON') {
      if (sensors.poisonDistance <= value) {
        score = 100 - (sensors.poisonDistance * (30 / value)); // Urgent!
        score = Math.max(0, Math.min(100, score));
      }
    }

    if (when === 'ENEMY_DISTANCE' || when === 'ENEMY_NEAR') {
      if (sensors.enemyDistance <= value) {
        score = 100 - (sensors.enemyDistance * (25 / value)); // Urgent!
        score = Math.max(0, Math.min(100, score));
      }
    }

    if (when === 'WALL_NEAR') {
      if (sensors.wallDistance <= value) {
        score = 50; // Moderate score
      }
    }

    // Resource conditions
    if (when === 'HAS_FOOD') {
      score = context.inventory.food > 0 ? 50 : 0;
    } else if (when === 'HAS_WOOD') {
      score = context.inventory.wood > 0 ? 30 : 0;
    } else if (when === 'HAS_STONE') {
      score = context.inventory.stone > 0 ? 30 : 0;
    } else if (when === 'HAS_MATERIALS') {
      score = (context.inventory.wood > 0 || context.inventory.stone > 0) ? 40 : 0;
    } else if (when === 'HAS_IRON') {
      score = (context.inventory.iron || 0) > 0 ? 60 : 0;
    }

    // Social conditions
    if (when === 'NEARBY_AGENTS') {
      score = context.nearbyAgents.length > 0 ? 25 : 0;
    } else if (when === 'ALONE') {
      score = context.nearbyAgents.length === 0 ? 15 : 0;
    }

    // DNA-based conditions
    if (when === 'AGGRESSIVE') {
      score = context.dna.aggression * 50;
    } else if (when === 'CURIOUS') {
      score = context.dna.curiosity * 40;
    } else if (when === 'FEARFUL') {
      score = context.dna.fear * 60;
    } else if (when === 'SOCIAL') {
      score = context.dna.socialness * 35;
    } else if (when === 'LOYAL') {
      score = context.dna.loyalty * 35;
    }

    // 🔥 v2: Planning variable conditions
    if (when === 'HAS_TARGET') {
      const mem = context.memory as any;
      score = (mem?.targetX !== null && mem?.targetX !== undefined &&
               mem?.targetY !== null && mem?.targetY !== undefined) ? 40 : 0;
    }

    if (when === 'NO_TARGET') {
      const mem = context.memory as any;
      score = (mem?.targetX === null || mem?.targetX === undefined ||
               mem?.targetY === null || mem?.targetY === undefined) ? 30 : 0;
    }

    // 🔥 Goal mode conditions
    if (when === 'MODE_SURVIVE') score = context.mode === 'SURVIVE' ? 50 : 0;
    if (when === 'MODE_HUNT') score = context.mode === 'HUNT' ? 50 : 0;
    if (when === 'MODE_BUILD') score = context.mode === 'BUILD' ? 50 : 0;

    // Always/never
    if (when === 'ALWAYS' || when === 'TRUE') {
      score = 10; // Low base score, but always applies
    } else if (when === 'NEVER' || when === 'FALSE') {
      score = 0;
    }

    return Math.max(0, Math.min(100, score));
  }

  /**
   * 🔥 v2/v4: Execute action with memory operations support
   * Wraps executeAction and adds SET, CLEAR, MOVE_TO support
   */
  private static executeActionNew(
    action: string,
    context: typeof MicrocodeInterpreter.execute extends (p: any, c: infer C) => any ? C : never,
    sensors: SensorData,
    rule: MicrocodeInstruction
  ): { action: string; targetX?: number; targetY?: number; targetId?: string; memoryUpdate?: { [key: string]: any } } | null {
    const act = action.toUpperCase().trim();

    // 🔥 Microcode v2: Memory Operations (SET, CLEAR, MOVE_TO)
    if (act === 'SET' || act.startsWith('SET(')) {
      // SET(targetX, targetY = food_pos) or SET(targetX = foodX, targetY = foodY)
      if (sensors.foodDistance < Infinity && sensors.foodDirection >= 0) {
        // Calculate food position from direction
        const angle = sensors.foodDirection * (Math.PI / 180);
        const foodX = context.x + Math.cos(angle) * sensors.foodDistance;
        const foodY = context.y + Math.sin(angle) * sensors.foodDistance;
        return {
          action: 'SET_MEMORY',
          memoryUpdate: { targetX: foodX, targetY: foodY }
        };
      } else if (context.memory?.lastFoodLocation) {
        return {
          action: 'SET_MEMORY',
          memoryUpdate: { 
            targetX: context.memory.lastFoodLocation.x, 
            targetY: context.memory.lastFoodLocation.y 
          }
        };
      }
      return null;
    }

    if (act === 'CLEAR' || act.startsWith('CLEAR(')) {
      // CLEAR(targetX, targetY) - clear target memory
      return {
        action: 'CLEAR_MEMORY',
        memoryUpdate: { targetX: null, targetY: null }
      };
    }

    if (act === 'MOVE_TO' || act === 'MOVE_TO_TARGET') {
      // MOVE_TO(targetX, targetY) - move to stored target
      const mem = context.memory as any;
      if (mem?.targetX !== null && mem?.targetX !== undefined &&
          mem?.targetY !== null && mem?.targetY !== undefined) {
        return {
          action: 'MOVE',
          targetX: mem.targetX,
          targetY: mem.targetY
        };
      }
      // No target set, fallback to random
      return { action: 'RANDOM_MOVE' };
    }

    // Use existing executeAction for other actions
    const result = this.executeAction(action, context, sensors);
    if (result) {
      return { ...result, memoryUpdate: undefined } as { action: string; targetX?: number; targetY?: number; targetId?: string; memoryUpdate?: { [key: string]: any } };
    }
    return null;
  }

  /**
   * Evaluate a condition
   */
  private static evaluateCondition(
    condition: string,
    context: typeof MicrocodeInterpreter.execute extends (p: any, c: infer C) => any ? C : never
  ): boolean {
    const cond = condition.toUpperCase().trim();

    // Hunger conditions
    if (cond === 'HUNGER_GT_60' || cond === 'STARVING') return context.hunger > 60;
    if (cond === 'HUNGER_GT_40') return context.hunger > 40;
    if (cond === 'HUNGER_LT_20') return context.hunger < 20;
    if (cond === 'NOT_HUNGRY') return context.hunger < 30;

    // Health conditions
    if (cond === 'HEALTH_LT_30' || cond === 'INJURED') return context.health < 30;
    if (cond === 'HEALTH_LT_50') return context.health < 50;
    if (cond === 'HEALTH_GT_80') return context.health > 80;
    if (cond === 'FULL_HEALTH') return context.health >= 95;

    // Energy conditions
    if (cond === 'ENERGY_LT_20' || cond === 'EXHAUSTED') return context.energy < 20;
    if (cond === 'ENERGY_LT_50') return context.energy < 50;
    if (cond === 'ENERGY_GT_80') return context.energy > 80;

    // Age conditions
    if (cond === 'YOUNG') return context.age < 10;
    if (cond === 'OLD') return context.age > 50;

    // Resource conditions
    if (cond === 'NEARBY_FOOD') return context.nearbyFood !== null && context.nearbyFood !== undefined;
    if (cond === 'NEARBY_DANGER') return context.nearbyDanger !== null && context.nearbyDanger !== undefined;
    if (cond === 'HAS_FOOD') return context.inventory.food > 0;
    if (cond === 'HAS_WOOD') return context.inventory.wood > 0;
    if (cond === 'HAS_STONE') return context.inventory.stone > 0;
    if (cond === 'HAS_MATERIALS') return context.inventory.wood > 0 || context.inventory.stone > 0;
    if (cond === 'HAS_IRON') return (context.inventory.iron || 0) > 0;
    if (cond === 'HAS_SAFE_ZONE') return context.hasSafeZone;

    // Social conditions
    if (cond === 'NEARBY_AGENTS') return context.nearbyAgents.length > 0;
    if (cond === 'ALONE') return context.nearbyAgents.length === 0;
    if (cond === 'NEARBY_FRIEND') {
      // Check if nearby agent is friend (would need friend list in context)
      return context.nearbyAgents.length > 0;
    }
    if (cond === 'NEARBY_ENEMY') {
      // Check if nearby agent is enemy (would need enemy list in context)
      return context.nearbyAgents.length > 0;
    }

    // DNA-based conditions
    if (cond === 'AGGRESSIVE') return context.dna.aggression > 0.6;
    if (cond === 'CURIOUS') return context.dna.curiosity > 0.6;
    if (cond === 'FEARFUL') return context.dna.fear > 0.6;
    if (cond === 'SOCIAL') return context.dna.socialness > 0.6;
    if (cond === 'LOYAL') return context.dna.loyalty > 0.6;

    // Combined conditions
    if (cond === 'SAFE_AND_HEALTHY') return context.health > 70 && context.hunger < 40 && context.energy > 50;
    if (cond === 'CAN_REPRODUCE') return context.health > 60 && context.energy > 50 && context.hunger < 50;
    if (cond === 'CAN_BUILD') return context.inventory.wood > 0 || context.inventory.stone > 0;

    // Always true/false
    if (cond === 'ALWAYS' || cond === 'TRUE') return true;
    if (cond === 'NEVER' || cond === 'FALSE') return false;

    return false;
  }

  /**
   * Execute an action and return movement/action decision
   */
  private static executeAction(
    action: string,
    context: typeof MicrocodeInterpreter.execute extends (p: any, c: infer C) => any ? C : never,
    sensors: SensorData
  ): { action: string; targetX?: number; targetY?: number; targetId?: string } | null {
    const act = action.toUpperCase().trim();

    // Movement actions - use sensors for directional movement
    if (act === 'MOVE_TOWARD_FOOD') {
      if (sensors.foodDirection >= 0) {
        // Calculate target position from direction
        const angle = sensors.foodDirection * (Math.PI / 180);
        const targetX = context.x + Math.cos(angle) * 2;
        const targetY = context.y + Math.sin(angle) * 2;
        return {
          action: 'MOVE',
          targetX,
          targetY
        };
      } else if (context.nearbyFood) {
        return {
          action: 'MOVE',
          targetX: context.nearbyFood.x,
          targetY: context.nearbyFood.y
        };
      }
    }

    if (act === 'FLEE' || act === 'FLEE_FROM_DANGER') {
      if (sensors.poisonDirection >= 0) {
        // Move away from poison (opposite direction)
        const angle = (sensors.poisonDirection + 180) * (Math.PI / 180);
        const targetX = context.x + Math.cos(angle) * 2;
        const targetY = context.y + Math.sin(angle) * 2;
        return {
          action: 'FLEE',
          targetX,
          targetY
        };
      } else if (context.nearbyDanger) {
        // Move away from danger
        return {
          action: 'FLEE',
          targetX: context.nearbyDanger.x,
          targetY: context.nearbyDanger.y
        };
      }
      return { action: 'RANDOM_MOVE' };
    }

    if (act === 'FLEE_FROM_ENEMY') {
      if (sensors.enemyDirection >= 0) {
        // Move away from enemy (opposite direction)
        const angle = (sensors.enemyDirection + 180) * (Math.PI / 180);
        const targetX = context.x + Math.cos(angle) * 2;
        const targetY = context.y + Math.sin(angle) * 2;
        return {
          action: 'FLEE',
          targetX,
          targetY
        };
      }
    }

    if (act === 'MOVE_TOWARD_AGENT' && context.nearbyAgents.length > 0) {
      const nearest = context.nearbyAgents[0];
      return {
        action: 'MOVE',
        targetX: nearest.x,
        targetY: nearest.y,
        targetId: nearest.id
      };
    }

    if (act === 'MOVE_AWAY_FROM_AGENT' && context.nearbyAgents.length > 0) {
      const nearest = context.nearbyAgents[0];
      return {
        action: 'FLEE',
        targetX: nearest.x,
        targetY: nearest.y,
        targetId: nearest.id
      };
    }

    if (act === 'RANDOM_MOVE' || act === 'EXPLORE' || act === 'WANDER') {
      return { action: 'RANDOM_MOVE' };
    }

    // 🔥 Tier 1: Survival Actions
    if (act === 'MOVE') {
      // MOVE(dir) - directional movement
      // Can be called with direction parameter, defaults to random
      return { action: 'MOVE' };
    }

    if (act === 'EAT' || act === 'CONSUME_FOOD') {
      return { action: 'EAT' };
    }

    if (act === 'REST' || act === 'RESTORE_ENERGY') {
      return { action: 'REST' };
    }

    // 🔥 Tier 2: World Change Actions
    if (act === 'PICKUP' || act.startsWith('PICKUP(')) {
      // PICKUP(resource) - pick up resource from ground
      const resource = act.includes('(') ? act.match(/PICKUP\((\w+)\)/)?.[1] : 'any';
      return { action: 'PICKUP', targetId: resource };
    }

    if (act === 'DROP' || act.startsWith('DROP(')) {
      // DROP(resource) - drop resource on ground
      const resource = act.includes('(') ? act.match(/DROP\((\w+)\)/)?.[1] : 'any';
      return { action: 'DROP', targetId: resource };
    }

    if (act === 'BUILD_WALL') {
      return { action: 'BUILD_WALL' };
    }

    if (act === 'BUILD_HOME' || act === 'BUILD') {
      return { action: 'BUILD_HOME' };
    }

    // 🔥 Tier 3: Society Actions
    if (act === 'STORE' || act.startsWith('STORE(')) {
      // STORE(food) - store resource in storage
      const resource = act.includes('(') ? act.match(/STORE\((\w+)\)/)?.[1] : 'food';
      return { action: 'STORE', targetId: resource };
    }

    if (act === 'STEAL' || act.startsWith('STEAL(')) {
      // STEAL(from other) - steal from another agent
      if (context.nearbyAgents.length > 0) {
        const target = context.nearbyAgents[0];
        return {
          action: 'STEAL',
          targetId: target.id
        };
      }
    }

    if (act === 'SIGNAL' || act.startsWith('SIGNAL(')) {
      // SIGNAL(value) - send signal to nearby agents
      const signalType = act.includes('(') ? act.match(/SIGNAL\((\w+)\)/)?.[1] : 'food';
      return { action: 'SIGNAL', targetId: signalType };
    }

    if (act === 'FOLLOW' || act.startsWith('FOLLOW(')) {
      // FOLLOW(signal) - follow a signal from other agents
      const signalType = act.includes('(') ? act.match(/FOLLOW\((\w+)\)/)?.[1] : 'food';
      return { action: 'FOLLOW', targetId: signalType };
    }

    // 🔥 Tier 4: Civilization Actions
    if (act === 'PLANT' || act.startsWith('PLANT(')) {
      // PLANT(seed) - plant a seed/food
      const seedType = act.includes('(') ? act.match(/PLANT\((\w+)\)/)?.[1] : 'berry';
      return { action: 'PLANT', targetId: seedType };
    }

    if (act === 'HARVEST' || act === 'COLLECT_MATERIALS') {
      return { action: 'HARVEST' };
    }

    if (act === 'CRAFT' || act.startsWith('CRAFT(')) {
      // CRAFT(tool) - craft a tool from materials
      const toolType = act.includes('(') ? act.match(/CRAFT\((\w+)\)/)?.[1] : 'tool';
      return { action: 'CRAFT', targetId: toolType };
    }

    if (act === 'TRADE' || act.startsWith('TRADE(')) {
      // TRADE(resource) - trade with another agent
      if (context.nearbyAgents.length > 0) {
        const resource = act.includes('(') ? act.match(/TRADE\((\w+)\)/)?.[1] : 'food';
        const target = context.nearbyAgents[0];
        return {
          action: 'TRADE',
          targetId: target.id,
          memoryUpdate: { tradeResource: resource }
        } as { action: string; targetX?: number; targetY?: number; targetId?: string; memoryUpdate?: { [key: string]: any } };
      }
    }

    // Legacy actions (still supported)
    if (act === 'ATTACK' && context.nearbyAgents.length > 0) {
      const target = context.nearbyAgents[0];
      return {
        action: 'ATTACK',
        targetId: target.id
      };
    }

    if (act === 'HELP' && context.nearbyAgents.length > 0) {
      const target = context.nearbyAgents.find(a => (a.health || 100) < 50 || (a.hunger || 0) > 60);
      if (target) {
        return {
          action: 'HELP',
          targetId: target.id
        };
      }
    }

    if (act === 'REPRODUCE') {
      return { action: 'REPRODUCE' };
    }

    // Default
    return { action: 'RANDOM_MOVE' };
  }

  /**
   * Generate a random microcode program
   * Clean format: { when, value, action, weight }
   * ✅ Enforces max program length of 50 lines
   */
  public static generateRandomProgram(): MicrocodeProgram {
    const instructions: MicrocodeInstruction[] = [
      // Clean format - easy to read and mutate
      { when: 'ENERGY_LT', value: 55, action: 'SEEK_FOOD', weight: 3.0 },
      { when: 'POISON_NEAR', value: 2, action: 'AVOID_POISON', weight: 4.0 },
      { when: 'HEALTH_LT', value: 30, action: 'FLEE', weight: 4.5 },
      { when: 'FOOD_DISTANCE', value: 3, action: 'SEEK_FOOD', weight: 2.5 },
      { when: 'ENEMY_DISTANCE', value: 2, action: 'FLEE', weight: 3.5 },
      { when: 'HUNGER_GT', value: 40, action: 'SEEK_FOOD', weight: 2.0 },
      { when: 'FOOD_MEMORY', value: 20, action: 'SEEK_FOOD', weight: 1.5 }, // Remember food for 20 ticks
      { when: 'DAMAGE_MEMORY', value: 15, action: 'AVOID', weight: 2.0 }, // Avoid damage location for 15 ticks
      { when: 'HOME_MEMORY', value: 5, action: 'RETURN_HOME', weight: 1.0 }, // Return home if >5 tiles away
      { when: 'NEARBY_AGENTS', value: 0, action: 'MOVE_TOWARD_AGENT', weight: 1.5 },
      { when: 'TRUE', value: 0, action: 'EXPLORE', weight: 1.0 }
    ];

    // ✅ Enforce max program length
    const limitedInstructions = instructions.slice(0, this.MAX_PROGRAM_LENGTH);

    // 🔥 v4: Generate some basic functions (optional - can evolve later)
    const functions: MicrocodeFunction[] = [];

    // Example: FIND_FOOD function
    if (Math.random() < 0.3) {
      const findFoodInstructions = [
        { when: 'FOOD_SEEN', value: 0, action: 'MOVE_TOWARD_FOOD', weight: 3.0 },
        { when: 'FOOD_MEMORY', value: 20, action: 'SEEK_FOOD', weight: 2.0 },
        { when: 'TRUE', value: 0, action: 'RANDOM_MOVE', weight: 1.0 },
        { when: 'TRUE', value: 0, action: 'RETURN', weight: 0.1 }
      ];
      functions.push({
        name: 'FIND_FOOD',
        instructions: findFoodInstructions.slice(0, this.MAX_PROGRAM_LENGTH)
      });
    }

    // Example: ESCAPE function
    if (Math.random() < 0.3) {
      const escapeInstructions = [
        { when: 'POISON_NEAR', value: 2, action: 'FLEE', weight: 4.0 },
        { when: 'ENEMY_NEAR', value: 2, action: 'FLEE', weight: 3.5 },
        { when: 'TRUE', value: 0, action: 'RANDOM_MOVE', weight: 1.0 },
        { when: 'TRUE', value: 0, action: 'RETURN', weight: 0.1 }
      ];
      functions.push({
        name: 'ESCAPE',
        instructions: escapeInstructions.slice(0, this.MAX_PROGRAM_LENGTH)
      });
    }

    return {
      instructions: limitedInstructions,
      functions: functions.length > 0 ? functions : undefined,
      fitness: 0,
      generation: 0
    };
  }

  /**
   * Mutate a microcode program
   * Mutates: when, value, action, weight, order
   */
  public static mutateProgram(
    program: MicrocodeProgram,
    mutationRate: number = 0.1
  ): MicrocodeProgram {
    const normalized = this.normalizeInstructions(program.instructions);
    
    const newInstructions = normalized.map(rule => {
      const mutated: MicrocodeInstruction = { ...rule };

      // Mutate value (threshold/distance) - KEY FEATURE!
      if (Math.random() < mutationRate) {
        if (rule.when.includes('LT') || rule.when.includes('GT')) {
          // Threshold mutation: ±10% or ±5
          const change = Math.min(rule.value * 0.1, 5) * (Math.random() - 0.5) * 2;
          mutated.value = Math.max(0, Math.min(100, rule.value + change));
        } else if (rule.when.includes('DISTANCE') || rule.when.includes('MEMORY')) {
          // Distance/memory age mutation: ±1 or ±20%
          const change = Math.min(rule.value * 0.2, 1) * (Math.random() - 0.5) * 2;
          mutated.value = Math.max(0.5, Math.min(50, rule.value + change));
        }
      }

      // Mutate weight (importance)
      if (Math.random() < mutationRate) {
        const change = (Math.random() - 0.5) * 0.5; // ±0.25
        mutated.weight = Math.max(0.1, Math.min(10, rule.weight + change));
      }

      // Mutate action
      if (Math.random() < mutationRate) {
        mutated.action = this.mutateAction(rule.action, mutationRate, program);
      }

      // Mutate condition (when)
      if (Math.random() < mutationRate) {
        mutated.when = this.mutateCondition(rule.when, mutationRate);
      }

      return mutated;
    });

    // Sometimes add a new instruction with parameters
    // ✅ Enforce max program length
    if (Math.random() < mutationRate * 2 && newInstructions.length < this.MAX_PROGRAM_LENGTH) {
      const conditions = [
        'HUNGER_GT', 'HUNGER_LT', 'HEALTH_LT', 'HEALTH_GT',
        'ENERGY_LT', 'ENERGY_GT',
        'FOOD_DISTANCE', 'POISON_DISTANCE', 'ENEMY_DISTANCE',
        'FOOD_DIRECTION', 'POISON_DIRECTION', 'ENEMY_DIRECTION',
        'HAS_MATERIALS', 'ALWAYS'
      ];
      const actions = ['MOVE_TOWARD_FOOD', 'FLEE', 'REST', 'EXPLORE', 'MOVE_TOWARD_AGENT', 'BUILD_HOME'];
      
      const newCondition = conditions[Math.floor(Math.random() * conditions.length)];
      const newInstruction: MicrocodeInstruction = {
        when: newCondition,
        value: newCondition.includes('GT') || newCondition.includes('LT') ? 30 + Math.random() * 40 : 
              newCondition.includes('DISTANCE') ? 1 + Math.random() * 3 : 0,
        action: actions[Math.floor(Math.random() * actions.length)],
        weight: 1.0 + Math.random() * 2.0
      };

      newInstructions.push(newInstruction);
    }
    
    // ✅ Enforce max program length - truncate if too long
    const finalInstructions = newInstructions.slice(0, this.MAX_PROGRAM_LENGTH);

    // Sometimes remove an instruction
    if (Math.random() < mutationRate && newInstructions.length > 3) {
      newInstructions.splice(Math.floor(Math.random() * newInstructions.length), 1);
    }

    // 🔥 v4: Mutate functions
    let newFunctions = program.functions ? [...program.functions] : [];
    
    // Mutate existing functions
    newFunctions = newFunctions.map(func => {
      if (Math.random() < mutationRate) {
        // Mutate function instructions
        const mutatedInstructions = func.instructions.map(inst => {
          const mutated: MicrocodeInstruction = { ...inst };
          if (Math.random() < mutationRate) {
            mutated.action = this.mutateAction(inst.action, mutationRate, program);
          }
          if (Math.random() < mutationRate) {
            mutated.when = this.mutateCondition(inst.when, mutationRate);
          }
          if (Math.random() < mutationRate) {
            mutated.weight = Math.max(0.1, Math.min(10, inst.weight + (Math.random() - 0.5) * 0.5));
          }
          return mutated;
        });
        
        return { ...func, instructions: mutatedInstructions };
      }
      return func;
    });

    // Sometimes add a new function (5% chance)
    if (Math.random() < mutationRate * 0.5 && newFunctions.length < 5) {
      const functionNames = ['FIND_FOOD', 'ESCAPE', 'GUARD', 'FARM', 'BUILD', 'HUNT', 'REST'];
      const newFunctionName = functionNames[Math.floor(Math.random() * functionNames.length)];
      
      // Don't duplicate function names
      if (!newFunctions.find(f => f.name === newFunctionName)) {
        newFunctions.push({
          name: newFunctionName,
          instructions: [
            { when: 'TRUE', value: 0, action: 'RANDOM_MOVE', weight: 1.0 },
            { when: 'TRUE', value: 0, action: 'RETURN', weight: 0.1 }
          ]
        });
      }
    }

    // Sometimes remove a function (3% chance)
    if (Math.random() < mutationRate * 0.3 && newFunctions.length > 0) {
      newFunctions.splice(Math.floor(Math.random() * newFunctions.length), 1);
    }

    // ✅ Enforce max program length on function instructions too
    const limitedFunctions = newFunctions.map(func => ({
      ...func,
      instructions: func.instructions.slice(0, this.MAX_PROGRAM_LENGTH)
    }));

    // 🔥 v5: Inherit discovered instructions from parent
    // TODO: InstructionRegistry not yet implemented
    // const registry = InstructionRegistry.getInstance();
    let inheritedInstructions: string[] = [];
    
    if (program.parentId && (program as any).discoveredInstructions) {
      // Get inheritable instructions (standard + lineage)
      // TODO: InstructionRegistry not yet implemented
      // const inheritable = registry.getInheritableInstructions(
      //   program.parentId,
      //   undefined, // Could pass lineageId if available
      //   true // Include standard instructions
      // );
      
      // Inherit some discovered instructions (cultural inheritance)
      // TODO: Re-enable when InstructionRegistry is implemented
      // for (const instruction of inheritable) {
      //   if (Math.random() < 0.3) { // 30% chance to inherit each
      //     inheritedInstructions.push(instruction.action);
      //   }
      // }
    }
    
    // Also inherit from program's own discoveries
    if (program.discoveredInstructions) {
      inheritedInstructions = [...inheritedInstructions, ...program.discoveredInstructions];
    }
    
    // Remove duplicates
    inheritedInstructions = [...new Set(inheritedInstructions)];

    return {
      instructions: finalInstructions,
      functions: limitedFunctions.length > 0 ? limitedFunctions : undefined,
      fitness: 0, // Reset fitness for new generation
      generation: program.generation + 1,
      parentId: program.parentId,
      discoveredInstructions: inheritedInstructions.length > 0 ? inheritedInstructions : undefined
    };
  }

  private static mutateCondition(when: string, mutationRate: number): string {
    if (Math.random() < mutationRate) {
      const whens = [
        // Tunable conditions
        'ENERGY_LT', 'ENERGY_GT', 'HUNGER_GT', 'HUNGER_LT',
        'HEALTH_LT', 'HEALTH_GT',
        'FOOD_DISTANCE', 'POISON_DISTANCE', 'ENEMY_DISTANCE',
        // Memory conditions
        'FOOD_MEMORY', 'DAMAGE_MEMORY', 'HOME_MEMORY',
        // Resources
        'HAS_FOOD', 'HAS_WOOD', 'HAS_STONE', 'HAS_MATERIALS',
        // Social
        'NEARBY_AGENTS', 'ALONE',
        // DNA
        'AGGRESSIVE', 'CURIOUS', 'SOCIAL',
        // Always
        'TRUE'
      ];
      return whens[Math.floor(Math.random() * whens.length)];
    }
    return when;
  }

  private static mutateAction(action: string, mutationRate: number, program?: MicrocodeProgram): string {
    if (Math.random() < mutationRate) {
      // Get all available actions (base + discovered)
      const baseActions = [
        // 🔥 Tier 1: Survival
        'MOVE', 'EAT', 'REST', 'MOVE_TOWARD_FOOD', 'FLEE', 'EXPLORE', 'WANDER',
        // 🔥 Tier 2: World Change
        'PICKUP(wood)', 'PICKUP(stone)', 'PICKUP(food)', 'DROP(food)', 'BUILD_WALL', 'BUILD_HOME',
        // 🔥 Tier 3: Society (Upgrade 4: Enhanced evolution support)
        'STORE(food)', 'STORE(wood)', 'STORE(stone)', 'STEAL', 'SIGNAL(food)', 'SIGNAL(danger)', 'SIGNAL(help)', 'FOLLOW(food)', 'FOLLOW(danger)',
        // 🔥 Tier 4: Civilization (Upgrade 4: Enhanced evolution support)
        'PLANT(berry)', 'PLANT(food)', 'BUILD(farm)', 'BUILD(storage)', 'HARVEST', 'CRAFT(tool)', 'TRADE(food)', 'TRADE(wood)',
        // Legacy actions
        'MOVE_TOWARD_AGENT', 'MOVE_AWAY_FROM_AGENT', 'ATTACK', 'HELP', 'REPRODUCE',
        // 🔥 Microcode v2: Planning operations
        'SET', 'CLEAR', 'MOVE_TO', 'MOVE_TO_TARGET',
        // 🔥 v2: Loop calls
        'LOOP SEARCH', 'LOOP PATROL', 'LOOP GATHER',
        // 🔥 v4: Function calls
        'CALL FIND_FOOD', 'CALL ESCAPE', 'CALL GUARD', 'CALL FARM', 'CALL BUILD', 'CALL HUNT'
      ];
      
      // 🔥 v5: Include discovered instructions (the evolving language!)
      // TODO: InstructionRegistry not yet implemented - will add discovered instructions support later
      const allActions = [...baseActions];
      
      // If program has discovered instructions, prefer those (cultural inheritance)
      if (program && (program as any).discoveredInstructions && (program as any).discoveredInstructions.length > 0) {
        // 30% chance to use a discovered instruction from parent
        if (Math.random() < 0.3) {
          const discovered = (program as any).discoveredInstructions[
            Math.floor(Math.random() * (program as any).discoveredInstructions.length)
          ];
          return discovered;
        }
      }
      
      return allActions[Math.floor(Math.random() * allActions.length)];
    }
    return action;
  }

  /**
   * Crossover two programs (genetic algorithm)
   */
  public static crossover(
    program1: MicrocodeProgram,
    program2: MicrocodeProgram
  ): MicrocodeProgram {
    // Take instructions from both parents
    const allInstructions = [
      ...program1.instructions.map(i => ({ ...i, source: 1 })),
      ...program2.instructions.map(i => ({ ...i, source: 2 }))
    ];

    // Select best instructions (by weight) up to max
    const selected = allInstructions
      .sort((a, b) => (b as any).weight - (a as any).weight)
      .slice(0, Math.max(program1.instructions.length, program2.instructions.length));

    return {
      instructions: selected.map(({ source, ...inst }) => inst),
      fitness: 0,
      generation: Math.max(program1.generation, program2.generation) + 1
    };
  }
}
