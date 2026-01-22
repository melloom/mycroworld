# Family System & Individual Life Stories

## Overview
Every agent now has their own unique life story and family relationships. Each agent is an individual with their own history, milestones, and family connections.

## Family System

### Family Relationships

Each agent has:

- **Parent ID**: Direct parent who created them
- **Children IDs**: List of all direct children
- **Siblings IDs**: List of siblings (agents with the same parent)
- **Lineage ID**: Unique family lineage identifier (passed down through generations)
- **Family Name**: Generated family name based on DNA traits

### Family Features

1. **Lineage Tracking**
   - Each agent belongs to a lineage
   - Lineage ID is passed from parent to child
   - Creates family trees that span generations

2. **Sibling Recognition**
   - Agents automatically recognize siblings
   - Siblings share the same parent
   - Sibling relationships are bidirectional

3. **Family Size**
   - Agents can check their family size
   - Includes: self + children + siblings
   - Creates sense of family community

4. **Family Checking**
   - Agents can check if another agent is family
   - Useful for cooperative behaviors
   - Can prioritize family members

## Individual Life Stories

### Life Events

Each agent records important life events:

- **Born**: Birth event with location
- **First Food**: First time finding and eating food
- **First Danger**: First encounter with poison or attack
- **First Friend**: First social connection made
- **Reproduced**: Each time giving birth
- **Witnessed Death**: Seeing another agent die
- **Built**: Future - building structures
- **Milestone**: Personal achievements

### Life Milestones

Agents earn milestones for important achievements:

- **First Meal**: Found and ate first food
- **Survived Danger**: Encountered and survived first danger
- **First Friend**: Made first social connection
- **Parent**: Successfully reproduced

### Life Tracking

Each agent tracks:

- **Birth Tick**: When they were born
- **First Food Tick**: When they first ate
- **First Danger Tick**: When they first encountered danger
- **First Friend Tick**: When they made their first friend
- **Life Events**: Last 20 life events (rotating)
- **Milestones**: All earned milestones

### Life Summary

Each agent has a life summary:
```
Age: 45.2s | Events: 12 | Milestones: 3 | Children: 2 | Generation: 5
```

## How It Works

### Birth
When an agent is born:
1. Records birth event with location
2. Gets unique lineage ID (or inherits from parent)
3. Gets family name based on DNA traits
4. Links to parent (if applicable)

### Reproduction
When an agent reproduces:
1. Creates child with parent relationship
2. Links child to same lineage
3. Records reproduction event
4. Updates sibling relationships
5. Earns "Parent" milestone

### Sibling Linking
When a new child is born:
1. Finds all existing children of same parent
2. Links new child to all siblings
3. Updates all siblings to include new child
4. Creates full sibling network

### Life Events
Agents record events automatically:
- Eating food → First Food event
- Encountering danger → First Danger event
- Making friends → First Friend event
- Reproducing → Reproduction event

## Family Names

Family names are generated based on DNA traits:
- Swift, Bold, Wise, Brave, Curious, Social, Loyal, Strong
- Names combine two traits (e.g., "SwiftBold", "WiseCurious")
- Creates unique family identity

## UI Display

The Inspector shows:
- **Family Section**: Family name, lineage, parent, children count, siblings count, family size
- **Milestones Section**: All earned milestones with checkmarks
- **Life Story Section**: Life summary and event count

## Impact on Behavior

### Family Recognition
- Agents can identify family members
- Can prioritize family in decisions
- Creates family loyalty behaviors

### Life Story
- Each agent has unique history
- Creates individual identity
- Makes agents feel like real individuals

### Milestones
- Track personal achievements
- Create sense of progression
- Motivate survival and reproduction

## Example Life Story

Agent "SwiftBold_123":
- Born at (50, 50) - Generation 3
- First Meal at age 2.3s
- Survived Danger at age 5.1s (poison)
- First Friend at age 8.7s
- Parent at age 12.4s (child: SwiftBold_456)
- Parent at age 18.9s (child: SwiftBold_789)
- Age: 25.3s | Events: 8 | Milestones: 4 | Children: 2

## Future Enhancements

- Family-based cooperation
- Inheritance of traits/items
- Family territories
- Generational memory
- Family traditions/behaviors
