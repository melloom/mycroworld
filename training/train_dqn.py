from stable_baselines3 import DQN
from stable_baselines3.common.env_util import make_vec_env

from env_microverse import MicroverseEnv

def main():
    env = make_vec_env(lambda: MicroverseEnv(w=12, h=12, max_steps=250), n_envs=4)

    model = DQN(
        "MlpPolicy",
        env,
        learning_rate=1e-3,
        buffer_size=50_000,
        learning_starts=2_000,
        batch_size=64,
        gamma=0.99,
        train_freq=4,
        target_update_interval=1000,
        exploration_fraction=0.15,
        exploration_final_eps=0.05,
        verbose=1,
    )

    model.learn(total_timesteps=200_000)

    model.save("microverse_dqn_v1")
    print("✅ saved microverse_dqn_v1.zip")

if __name__ == "__main__":
    main()
