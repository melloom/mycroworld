# Microverse RL Training

This folder contains the reinforcement learning training setup for the Microverse simulation.

## What This Does

Trains a DQN (Deep Q-Network) model in a controlled 12x12 arena where an agent learns to:
- Find and eat food
- Avoid poison
- Survive as long as possible

The trained model is then used for **inference** in the main Microverse server to make agents move intelligently.

## Quick Start

### Option 1: Local Training (No Docker)

```bash
cd training
pip install -r requirements.txt
python train_dqn.py
```

This will create `microverse_dqn_v1.zip` in the training folder.

### Option 2: Docker Training (Recommended)

```bash
# Build the image
docker build -t microverse-training .

# Run training (saves model to current directory)
docker run --rm -it -v "%cd%:/app" microverse-training
```

On Linux/Mac, use:
```bash
docker run --rm -it -v "$(pwd):/app" microverse-training
```

## Training Details

- **Environment**: 12x12 grid with food and poison
- **Algorithm**: DQN (Deep Q-Network)
- **Training Steps**: 200,000 timesteps
- **Observation Space**: 7 values (energy, food position/distance, poison position/distance)
- **Action Space**: 4 discrete actions (up, down, left, right)

## Output

After training completes, you'll have:
- `microverse_dqn_v1.zip` - The trained model file

This model is then loaded by the Brain API service for inference.

## Next Steps

1. Train the model (this folder)
2. Start the Brain API service (`../brain_api/`)
3. Integrate Brain API into your Node.js server

See `../brain_api/README.md` for how to use the trained model.
