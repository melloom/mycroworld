# World Rules System

## Core Principle
**"If nothing matters, nothing learns"**

The world rules create meaningful pressure that forces agents to adapt and learn. Without these rules, agents have no reason to evolve better strategies.

## Rule Categories

### 1. SCARCITY RULES - Resources are Limited

- **Max Food on Map**: Only 30 food tiles can exist at once
- **Food Regrowth Time**: 8 seconds before an empty tile can regrow food
- **Food Regrowth Chance**: 5% probability per eligible tile per check
- **Food Value**: 25 energy per food consumed

**Impact**: Agents must actively search for food. Food is rare and slow to regenerate, creating competition.

### 2. DANGER RULES - Threats Must Be Avoided

- **Poison Spawn Rate**: 2% chance per second of poison spawning
- **Poison Damage**: 15 health damage (significant)
- **Poison Lifetime**: 10 seconds before despawn
- **Starvation Damage**: 2 health per second when hunger ≥ 70
- **Starvation Threshold**: Hunger level 70 triggers damage

**Impact**: Agents must learn to avoid poison and manage hunger. Starvation is a real threat.

### 3. EXISTENCE COST RULES - Living Has a Price

- **Base Energy Drain**: 0.8 energy per second (metabolism)
- **Movement Energy Cost**: 0.3 energy per unit moved
- **Hunger Energy Multiplier**: 2x energy drain when hungry (>50)
- **Age Energy Penalty**: +0.01 energy drain per age unit

**Impact**: Agents cannot survive by standing still. Movement and age have costs. Starving agents die faster.

### 4. HEALTH RULES - Survival Requires Maintenance

- **Max Health**: 100
- **Health Regen Rate**: 0.15 health per second when well-fed
- **Health Regen Threshold**: Hunger must be < 30 to regenerate
- **Min Health for Reproduction**: 60 health required

**Impact**: Agents must balance food consumption to maintain health. Poor health prevents reproduction.

### 5. REPRODUCTION RULES - Passing Genes Has Requirements

- **Min Energy**: 75 energy required
- **Min Health**: 60 health required
- **Min Age**: 8 seconds old
- **Reproduction Cost**: 30 energy consumed when reproducing

**Impact**: Only successful agents can reproduce. Reproduction is expensive, preventing overpopulation.

### 6. WORLD BOUNDARIES

- **World Size**: 100x100 tiles
- **Boundary Damage**: 5 health when hitting edge

**Impact**: Agents must navigate within boundaries. Hitting edges causes damage.

## How Rules Create Learning Pressure

1. **Scarcity** → Agents must learn efficient food-finding strategies
2. **Danger** → Agents must learn to avoid poison and manage hunger
3. **Existence Cost** → Agents must learn to conserve energy
4. **Health Requirements** → Agents must learn to maintain well-being
5. **Reproduction Requirements** → Only successful strategies survive
6. **Boundaries** → Agents must learn spatial awareness

## Rule Enforcement

All rules are enforced through the `WorldRulesEngine` class, which:
- Calculates energy drain based on agent state
- Applies starvation damage
- Determines health regeneration
- Validates reproduction eligibility
- Calculates movement costs
- Enforces world boundaries

Rules are applied every simulation tick, ensuring consistent pressure on agents to adapt.

## Customization

Rules can be customized by modifying `DEFAULT_WORLD_RULES` in `worldRules.ts` or by creating a custom `WorldRulesEngine` instance with different parameters.
