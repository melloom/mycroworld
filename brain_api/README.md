# Microverse Brain API

FastAPI service that loads the trained RL model and provides action predictions for agents.

## What This Does

This service acts as a "brain" for your agents:
- Loads the trained DQN model
- Accepts observation vectors from your Node.js server
- Returns the best action (0-3: up/down/left/right)

## Setup

```bash
cd brain_api
pip install -r requirements.txt
```

## Running the Service

```bash
# Default (model at ../training/microverse_dqn_v1.zip)
python app.py

# Or with custom model path
MODEL_PATH=/path/to/model.zip python app.py

# Or with uvicorn directly
uvicorn app:app --host 0.0.0.0 --port 8000
```

The service will start on `http://localhost:8000`

## API Endpoints

### `GET /`
Health check and model status

### `GET /health`
Health check

### `POST /predict`
Get action for a single observation

**Request:**
```json
{
  "energy_norm": 0.5,
  "food_dx_norm": -0.3,
  "food_dy_norm": 0.2,
  "food_dist_norm": 0.1,
  "poison_dx_norm": 0.8,
  "poison_dy_norm": -0.4,
  "poison_dist_norm": -0.2
}
```

**Response:**
```json
{
  "action": 2,
  "confidence": 1.0
}
```

### `POST /predict-batch`
Get actions for multiple observations at once (faster for many agents)

**Request:**
```json
[
  { "energy_norm": 0.5, "food_dx_norm": -0.3, ... },
  { "energy_norm": 0.3, "food_dx_norm": 0.1, ... }
]
```

**Response:**
```json
{
  "actions": [2, 0],
  "count": 2
}
```

## Integration with Node.js Server

In your Node.js server, you'll compute the observation vector and call this API:

```typescript
// Compute observation (same format as training)
const obs = {
  energy_norm: normalizeEnergy(agent.energy),
  food_dx_norm: normalizeDx(nearestFood?.dx),
  food_dy_norm: normalizeDy(nearestFood?.dy),
  food_dist_norm: normalizeDist(nearestFood?.dist),
  poison_dx_norm: normalizeDx(nearestPoison?.dx),
  poison_dy_norm: normalizeDy(nearestPoison?.dy),
  poison_dist_norm: normalizeDist(nearestPoison?.dist),
};

// Call brain API
const response = await fetch('http://localhost:8000/predict', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(obs)
});

const { action } = await response.json();
// action is 0-3: up/down/left/right
```

## Docker (Optional)

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
```
