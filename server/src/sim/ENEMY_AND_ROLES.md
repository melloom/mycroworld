# Enemy System & Emergent Societal Roles

## Overview
Agents can now become enemies, killers, and develop emergent roles like police and helpers. These roles are not hardcoded - they emerge naturally from agent behavior and reputation.

## Reputation System

### Reputation Score
- Range: -100 to +100
- **Negative**: Bad actions (killing, attacking)
- **Positive**: Good actions (helping, protecting)

### How Reputation Changes

**Negative Actions:**
- Kill an agent: -20 reputation
- Attack an agent: -5 reputation
- Multiple kills → Becomes "killer"

**Positive Actions:**
- Help an agent: +5 reputation
- Protect an agent: +10 reputation
- Multiple helps → Becomes "helper"

## Emergent Roles

### 1. Killer
- **Requirements**: 2+ kills OR reputation < -30
- **Behavior**: Attacks nearby agents (not family)
- **DNA**: High aggression (>0.7)
- **Impact**: Creates danger in the world

### 2. Police
- **Requirements**: 3+ protected, 2+ defended, reputation > 20
- **Behavior**: Hunts known killers, protects community
- **DNA**: High loyalty (>0.6) + aggression (>0.4)
- **Impact**: Emerges to counter killers

### 3. Helper
- **Requirements**: 5+ helped, reputation > 15
- **Behavior**: Helps agents in need (food, healing)
- **DNA**: High socialness (>0.7) + loyalty (>0.5)
- **Impact**: Supports community survival

### 4. Defender
- **Requirements**: 2+ defended, reputation > 10
- **Behavior**: Defends but less active than police
- **Impact**: Community protection

### 5. Citizen
- **Default role**: Normal agents
- **Behavior**: Standard survival behaviors
- **Impact**: Base population

## How Roles Emerge

### Natural Selection
1. **Killers emerge** from high-aggression agents who attack others
2. **Police emerge** from agents who protect others from killers
3. **Helpers emerge** from agents who consistently help others
4. **Roles are not assigned** - they develop from behavior

### Reputation Spread
- Witnesses see kills and spread reputation
- Community learns about threats and helpers
- Reputation spreads through social networks

## Enemy System

### Known Threats
- Agents track known dangerous agents
- Learned from:
  - Being attacked
  - Witnessing kills
  - Reputation system

### Known Helpers
- Agents track known helpful agents
- Learned from:
  - Receiving help
  - Reputation system
  - Community signals

## Behavioral Patterns

### Killer Behavior
- Attacks nearby non-family agents
- High aggression required
- Needs energy to attack
- Creates fear in community

### Police Behavior
- Hunts known killers
- Moves towards threats
- Protects community
- Earns positive reputation

### Helper Behavior
- Finds agents in need (low health, high hunger, low energy)
- Moves towards them
- Shares food or healing
- Earns positive reputation

## Community Response

### To Killers
- Agents learn to avoid known killers
- Police emerge to hunt them
- Community forms defensive groups
- Reputation spreads warnings

### To Helpers
- Agents learn to seek known helpers
- Helpers gain positive reputation
- Community benefits from cooperation
- More helpers may emerge

## Emergent Society

### Self-Organizing
- No hardcoded roles
- Agents figure out solutions
- Society adapts to threats
- Roles emerge from need

### Examples
- **Killer appears** → Police emerge to counter
- **Many agents in need** → Helpers emerge
- **Threats increase** → More defenders appear
- **Community grows** → Roles specialize

## Future Enhancements

- **Firefighters**: Agents that help with environmental dangers
- **Builders**: Agents that construct protective structures
- **Leaders**: Agents that coordinate groups
- **Traders**: Agents that exchange resources
- **Healers**: Specialized medical agents

All roles emerge naturally from agent behavior and community needs.
