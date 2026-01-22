# Phase 4: RL Brain - Complete Explanation

## 🎯 What Phase 4 Does

Phase 4 adds **Reinforcement Learning (RL)** to make your agents move intelligently. Instead of random movement or simple heuristics, agents learn optimal movement strategies through trial and error.

## 🧠 The Big Picture

### Current System (Before Phase 4)
- Agents use **microcode** for high-level decisions (SEEK_FOOD, AVOID_POISON)
- Movement is often random or simple direction-following
- Agents don't "learn" from experience

### With Phase 4
- Agents still use **microcode** for strategy
- But now they use a **trained RL brain** for tactical movement
- The brain learned in a training arena how to efficiently navigate toward food and away from poison

## 📚 Key Concepts Explained

### 1. **Training Arena vs. Live World**

**Why separate?**
- Training needs **controlled conditions** to learn effectively
- Live world is too chaotic (many agents, changing environment)
- Think of it like: practice in a gym (training) vs. playing in a game (live)

**Training Arena:**
- Small 12x12 grid
- 1 agent
- Food + poison spawns
- Agent learns: "move toward food, avoid poison, survive"

**Live World:**
- Your full Microverse
- Many agents
- Complex interactions
- Uses the **trained brain** for movement

### 2. **DQN (Deep Q-Network)**

**What is it?**
- A type of Reinforcement Learning algorithm
- Learns by trial and error
- Builds a "value map" of what actions are good in what situations

**Why DQN?**
- Perfect for discrete actions (up/down/left/right)
- Works well with grid worlds
- Fast to train
- Easy to use (Stable-Baselines3 library)

**How it learns:**
1. Agent tries random actions
2. Gets rewards (food = +1, poison = -1.2, survival = +0.01)
3. Learns: "when I see food to my left, moving left is good"
4. After 200,000 steps, it has a "brain" that knows good moves

### 3. **Observation Vector**

The brain needs to "see" the world. It gets 7 numbers:

```
[energy_norm,           # How much energy I have (-1 to 1)
 food_dx_norm,          # Food is this far left/right (-1 to 1)
 food_dy_norm,          # Food is this far up/down (-1 to 1)
 food_dist_norm,        # How far is food (-1 to 1)
 poison_dx_norm,        # Poison is this far left/right (-1 to 1)
 poison_dy_norm,        # Poison is this far up/down (-1 to 1)
 poison_dist_norm]      # How far is poison (-1 to 1)
```

All values are **normalized** to [-1, 1] so the brain can learn patterns.

### 4. **Action Space**

The brain outputs one of 4 actions:
- `0` = Move Up
- `1` = Move Down  
- `2` = Move Left
- `3` = Move Right

### 5. **Reward System**

The training environment gives rewards:
- **+1.0** for eating food
- **-1.2** for touching poison
- **+0.01** for staying alive each step
- **-2.0** for dying
- **-0.002** for wandering (encourages efficiency)

The brain learns to maximize total reward = survive longer + eat more + avoid poison.

## 🔄 The Training Process

### Step 1: Create Environment
`env_microverse.py` creates a Gymnasium environment (standard RL format):
- Grid world
- Agent spawns randomly
- Food/poison spawn randomly
- Agent moves, gets rewards, learns

### Step 2: Train Model
`train_dqn.py`:
- Creates 4 parallel environments (faster training)
- Trains DQN for 200,000 steps
- Saves model as `microverse_dqn_v1.zip`

### Step 3: Export & Use
- Model file contains the "brain weights"
- Brain API loads it and provides predictions
- Your Node server calls Brain API for actions

## 🏗️ Architecture

```
┌─────────────────────────────────────────┐
│         TRAINING PHASE                  │
│  (Offline, in Docker or locally)       │
│                                         │
│  training/env_microverse.py             │
│  training/train_dqn.py                  │
│  ────────────────────────►              │
│  microverse_dqn_v1.zip (trained model)  │
└─────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────┐
│         INFERENCE PHASE                 │
│  (Live, during simulation)              │
│                                         │
│  Node.js Server                         │
│  ──► Computes observation              │
│  ──► Calls Brain API                   │
│  ──► Gets action (0-3)                 │
│  ──► Moves agent                       │
│                                         │
│  Brain API (FastAPI)                    │
│  ──► Loads model                       │
│  ──► Predicts action                   │
│  ──► Returns action                    │
└─────────────────────────────────────────┘
```

## 🎮 How It Works in Practice

### Example Scenario

**Agent sees:**
- Energy: 50% (normalized: 0.0)
- Food: 3 tiles left, 1 tile up (normalized: -0.25, -0.08)
- Poison: 5 tiles right, 2 tiles down (normalized: 0.42, 0.17)

**Observation vector:**
```
[0.0, -0.25, -0.08, 0.2, 0.42, 0.17, 0.3]
```

**Brain API receives this, model predicts:**
- Action: `2` (move left - toward food!)

**Agent moves left, gets closer to food, survives longer!**

## 🔀 Hybrid System (Best Approach)

**Microcode** = Strategic thinking
- "I should seek food"
- "I should avoid danger"
- "I should rest"

**RL Brain** = Tactical execution
- "Food is left, so move left"
- "Poison is right, so avoid right"
- "Efficient path to goal"

**Together:**
```
Microcode: "SEEK_FOOD"
  └─► RL Brain: "Food is 3 left, 1 up → move left"
      └─► Agent moves left intelligently
```

This gives you:
- ✅ Strategic behavior (microcode)
- ✅ Smart movement (RL)
- ✅ Consistent personality (microcode)
- ✅ Efficient navigation (RL)

## 📊 Training Parameters Explained

```python
DQN(
    learning_rate=1e-3,        # How fast it learns (0.001)
    buffer_size=50_000,        # Memory of past experiences
    learning_starts=2_000,      # Start learning after 2000 steps
    batch_size=64,             # Learn from 64 experiences at once
    gamma=0.99,                # How much it values future rewards
    train_freq=4,              # Train every 4 steps
    target_update_interval=1000,# Update target network every 1000 steps
    exploration_fraction=0.15, # Explore randomly for 15% of training
    exploration_final_eps=0.05 # End with 5% random exploration
)
```

**What to tweak:**
- `learning_rate`: Higher = learns faster but less stable
- `total_timesteps`: More = better but slower
- `exploration_fraction`: More = tries more random things

## 🚀 Quick Start Workflow

1. **Train the model:**
   ```bash
   cd training
   pip install -r requirements.txt
   python train_dqn.py
   ```
   Wait ~10-30 minutes (depends on your CPU/GPU)

2. **Start Brain API:**
   ```bash
   cd brain_api
   pip install -r requirements.txt
   python app.py
   ```
   Service runs on `http://localhost:8000`

3. **Integrate into Node server:**
   - Add observation computation
   - Call Brain API
   - Use action for movement
   (See `PHASE4_INTEGRATION_GUIDE.md` for code)

4. **Watch agents move smarter!** 🎉

## ❓ Common Questions

**Q: Do I need a GPU?**
A: No! Training works on CPU, just slower. GPU helps but not required.

**Q: How long does training take?**
A: ~10-30 minutes on a modern CPU for 200k steps.

**Q: Can I train longer?**
A: Yes! Change `total_timesteps=200_000` to higher (e.g., 500_000).

**Q: What if Brain API is down?**
A: Always have a fallback to microcode/random movement.

**Q: Can I use this for other decisions?**
A: Yes! You can train models for combat, building placement, etc.

**Q: How do I know if it's working?**
A: Agents should move more directly toward food and avoid poison more consistently.

## 🎓 Learning Resources

- **Gymnasium**: https://gymnasium.farama.org/ (RL environment standard)
- **Stable-Baselines3**: https://stable-baselines3.readthedocs.io/ (RL algorithms)
- **DQN Paper**: "Human-level control through deep reinforcement learning" (Nature, 2015)

## 🔮 Future Enhancements

Once basic RL works:
- Add more observation features (nearby agents, inventory, etc.)
- Train multiple specialized models (combat, building, exploration)
- Combine with evolution (evolve model architectures)
- Multi-agent RL (agents learn together)
- Transfer learning (pre-train on simple tasks, fine-tune on complex)

---

**You now have everything to add RL intelligence to your Microverse!** 🚀
