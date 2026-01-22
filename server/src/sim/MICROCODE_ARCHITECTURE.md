# 🧠 Microcode Architecture: How Agents "Code Their Own Brains"

## ✅ What Agents ARE Coding

Agents code their own **behavior programs** (their "brain"). This is **NOT JavaScript** - it's a safe, sandboxed "Microverse code" language.

### Brain Structure

Each agent has a brain made of rules:

```typescript
brain: [
  { when: "ENERGY_LT", value: 55, action: "SEEK_FOOD", weight: 3.0 },
  { when: "POISON_NEAR", value: 2, action: "AVOID_POISON", weight: 4.0 },
  { when: "TRUE", value: 0, action: "WANDER", weight: 1.0 }
]
```

This **IS code** - it's logic, rules, conditionals, priorities, parameters, and optimization. Agents are literally writing their own "AI scripts" inside the universe.

---

## ✅ What Agents CAN Change (Their Brain Code)

### 1. **Rule Order (Priority)**
Agents can reorder rules, completely changing behavior:
- `avoid poison first` vs `seek food first`
- Implemented: `mutateBrain()` swaps rule positions (25% chance)

### 2. **Rule Thresholds**
Agents can mutate thresholds:
- `"Seek food if energy < 55"` → `"Seek food if energy < 35"`
- Creates risky vs cautious strategies
- Implemented: `mutateProgram()` mutates `value` field (±10% or ±5)

### 3. **Rule Weights**
Agents can change how "strong" a rule is:
- Big weight = that behavior dominates
- Implemented: `mutateProgram()` mutates `weight` field (±0.25)

### 4. **Actions**
Agents can swap actions:
- `SEEK_FOOD` → `REST`
- `WANDER` → `AVOID_POISON`
- Implemented: `mutateAction()` randomly changes action

### 5. **Add/Remove Rules**
Agents can grow/shrink brains over generations:
- Add new instincts
- Remove useless ones
- Implemented: `mutateBrain()` adds (18% chance) or removes (12% chance) rules

### 6. **Conditions (When)**
Agents can change what triggers rules:
- `ENERGY_LT` → `HUNGER_GT`
- `FOOD_SEEN` → `POISON_NEAR`
- Implemented: `mutateCondition()` randomly changes condition type

---

## ❌ What Agents CANNOT Change (Laws of Nature)

Agents **cannot** change the simulation source code:

- ❌ `server/index.ts` - Server code
- ❌ `server/src/sim/tick.ts` - Simulation loop
- ❌ `server/src/sim/worldRules.ts` - World physics
- ❌ Socket server
- ❌ Tick rate
- ❌ Energy system
- ❌ Reward system
- ❌ Stop button
- ❌ World boundaries
- ❌ Movement costs
- ❌ Reproduction costs

These are the **"laws of nature"** - immutable rules that define the universe. Agents only change their own brain programs.

---

## 🔥 Current Implementation Status

### ✅ Implemented (Microcode v1 + v2)

1. **Basic Rules** - IF/THEN logic with scoring
2. **Memory Variables** - `targetX`, `targetY`, `homeX`, `homeY`, `lastHurtX`, `lastHurtY`
3. **Memory Operations** - `SET`, `CLEAR`, `MOVE_TO`
4. **Goal Modes** - `SURVIVE`, `HUNT`, `BUILD`
5. **Mutation System** - All 5 mutation types working
6. **Evolution** - Brains mutate on reproduction

### 📍 Location in Code

- **Brain Structure**: `server/src/sim/microcode.ts` - `MicrocodeInstruction` interface
- **Mutation**: `server/src/sim/tick.ts` - `mutateBrain()` function
- **Execution**: `server/src/sim/microcode.ts` - `MicrocodeInterpreter.execute()`
- **Memory**: `server/src/sim/agent.ts` - `AgentMemory` interface

---

## 🚀 Future Upgrade Path

### Upgrade 1: Variables (Memory Slots) ✅ DONE
- Agents can write to memory: `SET target = foodLocation`
- Status: **Implemented in Microcode v2**

### Upgrade 2: Loops (Limited)
- Agents can repeat actions: `"try 3 times to reach food"`
- Hard limits to prevent infinite loops
- Status: **Not yet implemented**

### Upgrade 3: Functions/Macros
- Agents can invent reusable code chunks:
  ```
  DEF FARM_ROUTINE:
    IF has_seeds THEN PLANT
    IF has_water THEN WATER
  ```
- Status: **Not yet implemented**

### Upgrade 4: Evolving New Instructions
- Agents can evolve new "words" in their language:
  - `PLANT`, `BUILD`, `STORE`, `SIGNAL`
- Brains evolve into "society code"
- Status: **Not yet implemented**

---

## 🧪 How It Works

### Reproduction → Mutation

1. Agent reproduces
2. `mutateBrain()` is called on parent's brain
3. Child inherits mutated brain
4. Child's behavior is different from parent
5. Successful strategies survive, unsuccessful ones die

### Example Evolution

**Generation 1:**
```javascript
[
  { when: "ENERGY_LT", value: 55, action: "SEEK_FOOD", weight: 3.0 },
  { when: "POISON_NEAR", value: 2, action: "AVOID_POISON", weight: 4.0 }
]
```

**Generation 10 (after mutations):**
```javascript
[
  { when: "ENERGY_LT", value: 48, action: "SEEK_FOOD", weight: 3.2 },  // Threshold tweaked
  { when: "FOOD_SEEN", value: 0, action: "SET", weight: 2.5 },      // New rule added
  { when: "HUNGER_GT", value: 50, action: "MOVE_TO", weight: 3.0 },  // Planning added
  { when: "POISON_NEAR", value: 2, action: "CLEAR", weight: 3.5 }   // Action changed
]
```

---

## 🎯 Why This Counts as "Real Coding"

Because their brain is literally:
- ✅ **Logic** - IF/THEN conditions
- ✅ **Rules** - Behavioral patterns
- ✅ **Conditionals** - Decision trees
- ✅ **Priorities** - Rule ordering
- ✅ **Parameters** - Tunable thresholds
- ✅ **Optimization** - Evolution selects best strategies

It's programming - just in a safe, sandboxed language that can't break the simulation.

---

## 🔒 Safety Guarantees

1. **Sandboxed** - Brain code runs in interpreter, not raw JavaScript
2. **Limited** - Can only access agent's own state and sensors
3. **Validated** - Actions are checked before execution
4. **Bounded** - Memory limits, no infinite loops (yet)
5. **Immutable Laws** - World rules cannot be changed

---

## 📊 Current Capabilities

- **Rule Types**: 20+ conditions (ENERGY_LT, POISON_NEAR, FOOD_MEMORY, etc.)
- **Actions**: 15+ actions (SEEK_FOOD, AVOID_POISON, SET, CLEAR, MOVE_TO, etc.)
- **Memory Slots**: 6 variables (targetX, targetY, homeX, homeY, lastHurtX, lastHurtY)
- **Goal Modes**: 3 modes (SURVIVE, HUNT, BUILD)
- **Mutation Rate**: Configurable (default 0.1 = 10% chance per rule)

---

**Status**: ✅ Microcode v2 Complete - Ready for v3 (Loops) and v4 (Functions)
