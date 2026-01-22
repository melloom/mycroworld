# Agent Survival Rules

## Overview
Basic survival rules that every agent must follow to stay alive. These rules define what agents need, what they can sense, and how they must prioritize their actions.

## Core Principle
**"Survival is the foundation of all behavior"**

Agents must manage their basic needs (energy, health, hunger) to survive. These rules create the fundamental constraints that drive all agent behavior.

## Survival Needs

### Energy
- **Min to Live**: 0 (die if energy reaches 0)
- **Max Capacity**: 100
- **Recovery**: 0.2 energy per second when resting (if not too hungry)
- **Drain**: Based on world rules (metabolism, movement, age)

### Health
- **Min to Live**: 0 (die if health reaches 0)
- **Max Capacity**: 100
- **Recovery**: 0.1 health per second when resting (if well-fed, hunger < 40)
- **Damage**: From poison, starvation, boundaries

### Hunger
- **Min**: 0 (not hungry)
- **Max**: 100 (starving to death)
- **Increase Rate**: 0.1 per second (constant hunger growth)
- **Starvation Threshold**: 70 (starts taking health damage)
- **Reduction**: 12.5 per food consumed

## Sensing Capabilities

Agents can sense their environment:

- **Vision Range**: 5 tiles (can see this far)
- **Detection Range**: 5 tiles (detect food/danger)
- **Awareness Range**: 5 tiles (detect other agents)

These ranges define how agents perceive the world and make decisions.

## Survival Priorities

Agents prioritize actions based on their survival status:

### Priority 1: Food (Critical Hunger)
- **Trigger**: Hunger ≥ 60
- **Action**: Urgent food search
- **Status**: "STARVING"

### Priority 2: Health (Critical Health)
- **Trigger**: Health ≤ 30
- **Action**: Urgent healing/avoiding danger
- **Status**: "INJURED"

### Priority 3: Energy (Critical Energy)
- **Trigger**: Energy ≤ 20
- **Action**: Urgent rest/energy conservation
- **Status**: "EXHAUSTED"

### Priority 4: Rest
- **Trigger**: Hunger < 40 AND Energy < 50
- **Action**: Rest to recover energy/health
- **Status**: "RESTING"

### Priority 5: Explore
- **Trigger**: Not in immediate danger
- **Action**: Explore, find resources, build community
- **Status**: "HEALTHY"

## Death Conditions

Agents die when:

1. **Energy ≤ 0** (exhaustion)
2. **Health ≤ 0** (injury/poison/starvation)
3. **Hunger ≥ 100** (extreme starvation)

Any of these conditions result in death.

## Basic Survival Behaviors

### Auto-Eat
- **Enabled**: Yes
- **Condition**: When on food tile AND (hunger > 30 OR energy < 80)
- **Purpose**: Automatically consume food when available and needed

### Auto-Flee
- **Enabled**: Yes
- **Condition**: When near poison AND (fear > 0.4 OR health < 50)
- **Purpose**: Automatically avoid immediate danger

### Rest
- **Enabled**: Manual (agents decide)
- **Condition**: Hunger < 40 AND Energy < 100
- **Effect**: Recover 0.2 energy/sec, 0.1 health/sec (if well-fed)

## Survival Status

Agents have a survival status that reflects their current state:

- **DEAD**: Not alive
- **CRITICAL**: In immediate danger (hunger ≥ 60 OR health ≤ 30 OR energy ≤ 20)
- **STARVING**: Hunger ≥ 60
- **INJURED**: Health ≤ 30
- **EXHAUSTED**: Energy ≤ 20
- **RESTING**: Recovering energy/health
- **HEALTHY**: No immediate threats

## Thriving Condition

An agent is "thriving" (can reproduce) when:

- Energy > 75
- Health > 60
- Hunger < 40
- Age ≥ 8 seconds

Only thriving agents can reproduce and pass on their genes.

## How Survival Rules Drive Behavior

1. **Hunger** → Forces agents to actively search for food
2. **Health** → Forces agents to avoid danger and maintain well-being
3. **Energy** → Forces agents to balance activity with rest
4. **Sensing** → Limits what agents can know, creating uncertainty
5. **Priorities** → Creates clear decision hierarchy
6. **Death** → Creates real consequences for poor decisions

## Integration with World Rules

Agent survival rules work with world rules:

- **World Rules**: Define the environment (scarcity, danger, costs)
- **Agent Rules**: Define how agents respond to the environment
- **Together**: Create the survival pressure that drives evolution

## Example Survival Scenario

1. Agent spawns with 100 energy, 100 health, 0 hunger
2. Hunger increases 0.1/sec → After 600 seconds, hunger = 60 (critical)
3. Agent must find food → Searches within 5 tile range
4. Finds food → Eats → Hunger decreases, energy increases
5. If no food found → Hunger reaches 70 → Health damage starts
6. If health reaches 0 OR energy reaches 0 → Death

This creates constant pressure to find food and avoid danger.

## Customization

Survival rules can be customized by modifying `DEFAULT_AGENT_SURVIVAL_RULES` in `agentRules.ts` or by creating a custom `AgentSurvivalEngine` instance.
