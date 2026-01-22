# Phase 4: RL Brain Integration Guide

This guide explains how to integrate the trained RL brain into your Microverse server.

## Overview

**Phase 4 adds intelligent movement** to your agents:
- **Microcode** = High-level strategy (SEEK_FOOD, AVOID_POISON, etc.)
- **RL Brain** = Tactical movement decisions (which direction to move)

This creates a **hybrid system** where agents are both strategic (microcode) and tactically smart (RL).

## Architecture

```
┌─────────────────┐
│  Node.js Server │
│  (Microverse)   │
└────────┬────────┘
         │
         │ HTTP POST /predict
         │ (observation vector)
         ▼
┌─────────────────┐
│   Brain API     │
│   (FastAPI)     │
│   + DQN Model   │
└────────┬────────┘
         │
         │ Returns action (0-3)
         ▼
┌─────────────────┐
│  Agent Moves    │
│  Intelligently  │
└─────────────────┘
```

## Step-by-Step Integration

### Step 1: Train the Model

```bash
cd training
pip install -r requirements.txt
python train_dqn.py
```

This creates `microverse_dqn_v1.zip`

### Step 2: Start Brain API

```bash
cd brain_api
pip install -r requirements.txt
python app.py
```

Service runs on `http://localhost:8000`

### Step 3: Integrate into Node.js Server

You need to:

1. **Compute observation vector** (same format as training)
2. **Call Brain API** to get action
3. **Convert action to movement**

#### Observation Format

The observation vector has 7 values (all normalized to [-1, 1]):

```typescript
interface Observation {
  energy_norm: number;        // (energy / 100) * 2 - 1
  food_dx_norm: number;       // (food_x - agent_x) / world_width
  food_dy_norm: number;       // (food_y - agent_y) / world_height
  food_dist_norm: number;      // normalized distance to nearest food
  poison_dx_norm: number;     // (poison_x - agent_x) / world_width
  poison_dy_norm: number;     // (poison_y - agent_y) / world_height
  poison_dist_norm: number;   // normalized distance to nearest poison
}
```

#### Action Mapping

- `0` = Up (dy: -1)
- `1` = Down (dy: +1)
- `2` = Left (dx: -1)
- `3` = Right (dx: +1)

### Step 4: Modify Your Agent Movement Logic

In your `tick.ts` or wherever you handle agent movement:

```typescript
// Helper function to compute observation
function computeObservation(
  agent: Agent,
  world: World,
  nearestFood: { x: number; y: number; dx: number; dy: number; dist: number } | null,
  nearestPoison: { x: number; y: number; dx: number; dy: number; dist: number } | null
): Observation {
  const maxEnergy = 100;
  const maxDist = world.config.width + world.config.height;
  
  // Normalize energy
  const energy_norm = Math.max(-1, Math.min(1, (agent.energy / maxEnergy) * 2 - 1));
  
  // Food observations
  let food_dx_norm = 0;
  let food_dy_norm = 0;
  let food_dist_norm = 1;
  
  if (nearestFood) {
    food_dx_norm = Math.max(-1, Math.min(1, nearestFood.dx / world.config.width));
    food_dy_norm = Math.max(-1, Math.min(1, nearestFood.dy / world.config.height));
    food_dist_norm = Math.max(-1, Math.min(1, (nearestFood.dist / maxDist) * 2 - 1));
  }
  
  // Poison observations
  let poison_dx_norm = 0;
  let poison_dy_norm = 0;
  let poison_dist_norm = 1;
  
  if (nearestPoison) {
    poison_dx_norm = Math.max(-1, Math.min(1, nearestPoison.dx / world.config.width));
    poison_dy_norm = Math.max(-1, Math.min(1, nearestPoison.dy / world.config.height));
    poison_dist_norm = Math.max(-1, Math.min(1, (nearestPoison.dist / maxDist) * 2 - 1));
  }
  
  return {
    energy_norm,
    food_dx_norm,
    food_dy_norm,
    food_dist_norm,
    poison_dx_norm,
    poison_dy_norm,
    poison_dist_norm
  };
}

// Helper to call Brain API
async function getRLAction(obs: Observation): Promise<number | null> {
  try {
    const response = await fetch('http://localhost:8000/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(obs)
    });
    
    if (!response.ok) {
      console.warn('Brain API error, falling back to random');
      return null;
    }
    
    const data = await response.json();
    return data.action;
  } catch (error) {
    console.warn('Brain API unavailable, falling back to microcode');
    return null;
  }
}

// In your agent update loop:
async function stepAgentWithRL(agent: Agent, world: World, ...) {
  // 1. Get nearest food/poison (you probably already do this)
  const nearestFood = findNearestFood(agent, world);
  const nearestPoison = findNearestPoison(agent, world);
  
  // 2. Compute observation
  const obs = computeObservation(agent, world, nearestFood, nearestPoison);
  
  // 3. Get RL action
  const rlAction = await getRLAction(obs);
  
  // 4. Convert action to movement
  if (rlAction !== null) {
    const actions = [
      { dx: 0, dy: -1 },  // 0: up
      { dx: 0, dy: 1 },   // 1: down
      { dx: -1, dy: 0 },  // 2: left
      { dx: 1, dy: 0 }    // 3: right
    ];
    
    const move = actions[rlAction];
    agent.move(move.dx * agent.speed, move.dy * agent.speed, rulesEngine);
  } else {
    // Fallback to microcode if RL unavailable
    // ... your existing microcode logic
  }
}
```

## Hybrid Approach (Recommended)

The **best approach** is to use **both** microcode and RL:

1. **Microcode decides high-level goal**: "SEEK_FOOD", "AVOID_POISON", "REST"
2. **RL decides tactical movement**: When seeking food, which direction is best?

Example:

```typescript
// Microcode says: "SEEK_FOOD"
const microcodeDecision = executeMicrocode(agent, ...);

if (microcodeDecision.action === 'SEEK_FOOD') {
  // Use RL to decide HOW to seek food
  const obs = computeObservation(agent, world, nearestFood, nearestPoison);
  const rlAction = await getRLAction(obs);
  // Move based on RL action
} else {
  // For other actions, use existing logic
  // ...
}
```

## Performance Considerations

### Batch Predictions

If you have many agents, use the batch endpoint:

```typescript
const observations = agents.map(agent => 
  computeObservation(agent, world, ...)
);

const response = await fetch('http://localhost:8000/predict-batch', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(observations)
});

const { actions } = await response.json();
// actions[i] corresponds to agents[i]
```

### Caching

- Cache the model in the Brain API (already done - loaded at startup)
- Consider caching predictions if agents haven't moved much
- Use async/await properly to avoid blocking

### Fallback

Always have a fallback to microcode/random movement if:
- Brain API is unavailable
- Network error
- Model not loaded

## Testing

1. **Test training**: Run training and verify model is created
2. **Test Brain API**: Start service and test `/predict` endpoint
3. **Test integration**: Add RL to one agent first, verify it moves smarter
4. **Scale up**: Add RL to all agents

## Troubleshooting

**Model not found**: Make sure you trained the model first and it's in the right path

**Brain API not responding**: Check it's running on port 8000, or change the URL

**Actions seem random**: Model might need more training, or observation format is wrong

**Performance issues**: Use batch predictions, or only use RL for some agents

## Next Steps

Once RL is working:
- Train longer for better performance
- Add more features to observation (nearby agents, inventory, etc.)
- Experiment with different RL algorithms
- Combine with evolution (train multiple models, evolve best ones)
