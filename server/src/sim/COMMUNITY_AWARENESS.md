# Community Awareness System

## Overview
Agents now have awareness of their community, including death awareness, social signals, and cooperative behaviors. This creates a sense of community where agents work together for survival.

## Key Features

### 1. Death Awareness
When an agent dies, nearby agents (within 5 tiles) witness the death and remember it:

- **Death Records**: Agents store information about witnessed deaths:
  - Location of death
  - Cause (starvation, poison, low health, low energy)
  - When it occurred (tick number)
  
- **Death Avoidance**: Agents with high fear (>0.4) avoid areas where deaths occurred
- **Memory Decay**: Death memories fade after 50 ticks (agents forget old deaths)
- **Social Impact**: If a friend dies, they're removed from the friends list

### 2. Nearby Agent Awareness
Agents are aware of other agents within 5 tiles:

- **Real-time Detection**: Agents continuously update their awareness of nearby agents
- **Distance Tracking**: Agents know how far away other agents are
- **Community Building**: Social agents (socialness > 0.6) move towards nearby agents when safe

### 3. Community Signals
Agents can send and receive signals to share information:

**Signal Types:**
- **Food**: Share location of food sources
- **Danger**: Warn about poison or threats
- **Help**: Request assistance (future use)
- **Gather**: Call for community gathering (future use)

**Signal Mechanics:**
- Social agents (socialness > 0.5) share food locations when they find food
- Agents share danger warnings when they detect threats
- Signals expire after 10-20 ticks
- Only agents with socialness > 0.3 receive and act on signals

### 4. Cooperative Behaviors

**Food Sharing:**
- When an agent finds food and has low hunger, they share the location
- Other social agents follow these signals to find food
- Creates cooperative food-finding behavior

**Danger Warnings:**
- Agents warn others about poison and threats
- Nearby agents react by avoiding dangerous areas
- High-fear agents are more likely to react to danger signals

**Community Gathering:**
- Social agents (socialness > 0.6) move towards nearby agents when:
  - They're not hungry (hunger < 50)
  - They're healthy (health > 50)
  - They're safe (no immediate threats)
- Creates natural grouping and community formation

**Death Avoidance:**
- Agents remember where deaths occurred
- High-fear agents avoid these areas
- Prevents agents from repeating fatal mistakes

## Decision Priority System

Agents make decisions in this priority order:

1. **Avoid Immediate Danger** (poison, death areas, danger signals)
2. **Find Food** (nearby food or food signals from community)
3. **Community Gathering** (move towards other agents if social and safe)
4. **Exploration** (random movement, avoiding death areas)

## Social DNA Impact

- **High Socialness (>0.6)**: 
  - Actively share information
  - Move towards other agents
  - Form communities
  
- **Medium Socialness (0.3-0.6)**:
  - Receive and act on signals
  - Moderate community interaction
  
- **Low Socialness (<0.3)**:
  - Less likely to share or receive signals
  - More independent behavior

- **High Fear (>0.4)**:
  - Strongly avoid death areas
  - React quickly to danger signals
  - More cautious behavior

## Community Memory

Agents maintain several types of community memory:

1. **Witnessed Deaths**: Up to 10 recent deaths (fades after 50 ticks)
2. **Nearby Agents**: Real-time list of agents within 5 tiles
3. **Community Signals**: Up to 5 recent signals (expire after 10-20 ticks)
4. **Friends/Enemies**: Long-term social relationships

## Impact on Survival

The community awareness system creates:

- **Cooperative Food Finding**: Agents help each other find food
- **Collective Danger Avoidance**: Agents warn each other about threats
- **Natural Grouping**: Social agents form communities
- **Learning from Deaths**: Agents avoid areas where others died
- **Information Sharing**: Knowledge spreads through the community

This creates emergent community behaviors where agents work together for survival, while still maintaining individual free will and goals.
