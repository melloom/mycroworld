"""
Brain API Service
Loads trained RL model and provides action predictions for agents.
"""
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import numpy as np
from stable_baselines3 import DQN
import os

app = FastAPI(title="Microverse Brain API")

# Global model (loaded once at startup)
model = None
MODEL_PATH = os.getenv("MODEL_PATH", "../training/microverse_dqn_v1.zip")

class ObservationRequest(BaseModel):
    """Observation vector matching training environment format"""
    energy_norm: float  # Normalized energy [-1, 1]
    food_dx_norm: float  # Normalized food delta-x [-1, 1]
    food_dy_norm: float  # Normalized food delta-y [-1, 1]
    food_dist_norm: float  # Normalized food distance [-1, 1]
    poison_dx_norm: float  # Normalized poison delta-x [-1, 1]
    poison_dy_norm: float  # Normalized poison delta-y [-1, 1]
    poison_dist_norm: float  # Normalized poison distance [-1, 1]

class ActionResponse(BaseModel):
    action: int  # 0=up, 1=down, 2=left, 3=right
    confidence: float  # Q-value confidence (optional)

@app.on_event("startup")
async def load_model():
    """Load the trained DQN model at startup"""
    global model
    try:
        if os.path.exists(MODEL_PATH):
            model = DQN.load(MODEL_PATH)
            print(f"✅ Loaded model from {MODEL_PATH}")
        else:
            print(f"⚠️  Model not found at {MODEL_PATH}")
            print("   Training a model first, or set MODEL_PATH environment variable")
    except Exception as e:
        print(f"❌ Error loading model: {e}")
        model = None

@app.get("/")
async def root():
    return {
        "status": "ok",
        "model_loaded": model is not None,
        "model_path": MODEL_PATH
    }

@app.get("/health")
async def health():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "model_loaded": model is not None
    }

@app.post("/predict", response_model=ActionResponse)
async def predict_action(obs: ObservationRequest):
    """
    Predict action from observation.
    
    Observation format matches training environment:
    [energy_norm, food_dx_norm, food_dy_norm, food_dist_norm,
     poison_dx_norm, poison_dy_norm, poison_dist_norm]
    """
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    # Convert request to numpy array
    obs_array = np.array([
        obs.energy_norm,
        obs.food_dx_norm,
        obs.food_dy_norm,
        obs.food_dist_norm,
        obs.poison_dx_norm,
        obs.poison_dy_norm,
        obs.poison_dist_norm
    ], dtype=np.float32)
    
    # Get action from model
    action, _states = model.predict(obs_array, deterministic=True)
    
    return ActionResponse(
        action=int(action),
        confidence=1.0  # Could compute Q-value if needed
    )

@app.post("/predict-batch")
async def predict_batch(observations: list[ObservationRequest]):
    """
    Predict actions for multiple observations at once (faster).
    """
    if model is None:
        raise HTTPException(status_code=503, detail="Model not loaded")
    
    # Convert to numpy array
    obs_batch = np.array([
        [
            obs.energy_norm,
            obs.food_dx_norm,
            obs.food_dy_norm,
            obs.food_dist_norm,
            obs.poison_dx_norm,
            obs.poison_dy_norm,
            obs.poison_dist_norm
        ]
        for obs in observations
    ], dtype=np.float32)
    
    # Predict batch
    actions, _states = model.predict(obs_batch, deterministic=True)
    
    return {
        "actions": [int(a) for a in actions],
        "count": len(actions)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
