# Building & Materials System

## Overview
Agents can now collect materials (wood, stone) from the environment and build structures (walls, homes). This creates an editable world where agents build their own society.

## Environment Resources

### Trees (Wood Source)
- **Visual**: Brown trunk with green leaves
- **Spawn**: 5% of world tiles
- **Yield**: 3-5 wood per tree
- **Depletion**: Tree disappears when harvested completely
- **Color**: Dark green ground, brown trunk, green leaves

### Rocks (Stone Source)
- **Visual**: Gray stone with highlight
- **Spawn**: 3% of world tiles
- **Yield**: 2-4 stone per rock
- **Depletion**: Rock disappears when harvested completely
- **Color**: Dark gray base, lighter gray stone

## Material Collection

### Harvesting
- Agents can harvest materials by standing on resource tiles
- **Wood**: From trees (1 wood per harvest)
- **Stone**: From rocks (1 stone per harvest)
- Resources deplete and disappear when empty

### Finding Materials
- Agents automatically search for nearby materials when:
  - Not in immediate danger (hunger < 60, health > 40, energy > 30)
  - Have inventory space
- Prefer wood if low on wood (< 2)
- Prefer stone if low on stone (< 1)
- Otherwise balance collection

## Building System

### Structures

#### Wall
- **Cost**: 1 wood
- **Purpose**: Defense, territory marking
- **Visual**: Gray block with border pattern
- **Behavior**: Agents with high loyalty build walls near safe zones

#### Home
- **Cost**: 2 wood + 1 stone
- **Purpose**: Safe zone, shelter
- **Visual**: Yellow base with red triangle roof and brown door
- **Behavior**: Agents build homes when they have materials and no safe zone
- **Effect**: Sets agent's safe zone memory

### Building Requirements
- Must have required materials in inventory
- Must be on empty tile
- Consumes materials when built

### Building Behavior
1. **Home Building**: 
   - Agent has 2+ wood, 1+ stone
   - No existing safe zone
   - Hunger < 50, Health > 50, Energy > 40
   - Builds at current location

2. **Wall Building**:
   - Agent has 1+ wood
   - Has safe zone (home)
   - High loyalty (>0.5)
   - Builds walls near safe zone for protection

## Visual System

### Environment Tiles
- **Food**: Green tile with green circle icon
- **Poison**: Red tile with red X mark
- **Tree**: Dark green with brown trunk and green leaves
- **Rock**: Dark gray with gray stone shape and highlight
- **Wall**: Gray block with border pattern
- **Home**: Yellow tile with red roof and brown door
- **Empty**: Subtle grid pattern

### Material Indicators
- Trees and rocks are clearly visible
- Structures show ownership (can be extended)
- Visual feedback for all environment elements

## Agent Milestones

### Material Collection
- **Harvester**: First time harvesting wood
- **Miner**: First time mining stone

### Building
- **Builder**: First time building any structure
- **Homeowner**: First time building a home

## Impact on Society

### Emergent Behaviors
- Agents become **Builders** (collect materials, build structures)
- Agents create **Settlements** (homes + walls)
- Agents form **Territories** (safe zones with defenses)
- Agents develop **Specialization** (some focus on building)

### Community Building
- Homes create safe zones
- Walls create defensive perimeters
- Materials create resource competition
- Building creates permanent world changes

## Future Enhancements

- **Farming**: Plant food (PLANT_FOOD action)
- **Crafting**: Create tools (CRAFT action)
- **Territory Markers**: DROP_MARKER action
- **Resource Regrowth**: Trees/rocks respawn over time
- **Building Upgrades**: Improve structures
- **Storage**: Store materials in homes

## How It Works

1. **World Spawns Resources**: Trees and rocks spawn at initialization
2. **Agents Find Materials**: Search for nearby resources when safe
3. **Agents Harvest**: Collect materials by standing on resources
4. **Agents Build**: Use materials to build structures
5. **World Changes**: Structures persist, resources deplete
6. **Society Emerges**: Agents create settlements and territories

This creates a living, editable world where agents build their own society!
