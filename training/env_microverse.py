import numpy as np
import gymnasium as gym
from gymnasium import spaces

# 0 empty, 1 food, 2 poison
EMPTY = 0
FOOD = 1
POISON = 2

ACTIONS = {
    0: (0, -1),  # up
    1: (0, 1),   # down
    2: (-1, 0),  # left
    3: (1, 0),   # right
}

class MicroverseEnv(gym.Env):
    """
    A tiny microverse arena for RL:
    - 1 agent
    - food + poison
    - learns to survive + eat + avoid poison
    """

    metadata = {"render_modes": []}

    def __init__(self, w=12, h=12, max_steps=250):
        super().__init__()
        self.w = w
        self.h = h
        self.max_steps = max_steps

        # Observation:
        # [energy_norm,
        #  food_dx_norm, food_dy_norm, food_dist_norm,
        #  poison_dx_norm, poison_dy_norm, poison_dist_norm]
        self.observation_space = spaces.Box(
            low=-1.0, high=1.0, shape=(7,), dtype=np.float32
        )

        # Actions: move in 4 dirs
        self.action_space = spaces.Discrete(4)

        self.grid = np.zeros((self.h, self.w), dtype=np.int8)
        self.agent_x = 0
        self.agent_y = 0
        self.energy = 100.0
        self.steps = 0

    def reset(self, seed=None, options=None):
        super().reset(seed=seed)
        self.steps = 0
        self.energy = 100.0

        self.grid[:] = EMPTY

        # spawn some food + poison
        self._spawn_random(FOOD, count=12)
        self._spawn_random(POISON, count=6)

        # spawn agent somewhere empty
        while True:
            x = self.np_random.integers(0, self.w)
            y = self.np_random.integers(0, self.h)
            if self.grid[y, x] == EMPTY:
                self.agent_x = x
                self.agent_y = y
                break

        return self._get_obs(), {}

    def step(self, action):
        self.steps += 1
        reward = 0.0
        terminated = False
        truncated = False

        # living costs energy
        self.energy -= 1.0
        reward += 0.01  # tiny reward for staying alive

        dx, dy = ACTIONS[int(action)]
        nx = int(np.clip(self.agent_x + dx, 0, self.w - 1))
        ny = int(np.clip(self.agent_y + dy, 0, self.h - 1))

        # move
        self.agent_x, self.agent_y = nx, ny

        cell = self.grid[ny, nx]

        if cell == FOOD:
            self.energy += 25.0
            reward += 1.0
            self.grid[ny, nx] = EMPTY
            # respawn food slowly
            if self.np_random.random() < 0.6:
                self._spawn_random(FOOD, count=1)

        elif cell == POISON:
            self.energy -= 35.0
            reward -= 1.2
            self.grid[ny, nx] = EMPTY
            # respawn poison sometimes
            if self.np_random.random() < 0.3:
                self._spawn_random(POISON, count=1)

        # too much wandering penalty (helps learning)
        reward -= 0.002

        # death
        if self.energy <= 0:
            terminated = True
            reward -= 2.0

        if self.steps >= self.max_steps:
            truncated = True

        obs = self._get_obs()
        return obs, reward, terminated, truncated, {}

    def _spawn_random(self, tile, count=1):
        for _ in range(count):
            for _tries in range(50):
                x = self.np_random.integers(0, self.w)
                y = self.np_random.integers(0, self.h)
                if self.grid[y, x] == EMPTY and not (x == self.agent_x and y == self.agent_y):
                    self.grid[y, x] = tile
                    break

    def _find_nearest(self, tile):
        best = None
        best_dist = 999

        ax, ay = self.agent_x, self.agent_y

        ys, xs = np.where(self.grid == tile)
        for y, x in zip(ys, xs):
            dist = abs(int(x) - ax) + abs(int(y) - ay)
            if dist < best_dist:
                best_dist = dist
                best = (int(x), int(y), dist)

        return best  # (x, y, dist) or None

    def _get_obs(self):
        # normalize energy to [-1, 1]
        energy_norm = np.clip((self.energy / 100.0) * 2 - 1, -1, 1)

        food = self._find_nearest(FOOD)
        poison = self._find_nearest(POISON)

        food_dx, food_dy, food_dist = (0, 0, self.w + self.h)
        poison_dx, poison_dy, poison_dist = (0, 0, self.w + self.h)

        if food:
            fx, fy, fd = food
            food_dx = fx - self.agent_x
            food_dy = fy - self.agent_y
            food_dist = fd

        if poison:
            px, py, pd = poison
            poison_dx = px - self.agent_x
            poison_dy = py - self.agent_y
            poison_dist = pd

        # normalize to [-1,1]
        maxd = float(self.w + self.h)

        obs = np.array([
            energy_norm,
            np.clip(food_dx / self.w, -1, 1),
            np.clip(food_dy / self.h, -1, 1),
            np.clip((food_dist / maxd) * 2 - 1, -1, 1),
            np.clip(poison_dx / self.w, -1, 1),
            np.clip(poison_dy / self.h, -1, 1),
            np.clip((poison_dist / maxd) * 2 - 1, -1, 1),
        ], dtype=np.float32)

        return obs
