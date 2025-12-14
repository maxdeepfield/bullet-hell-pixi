// Difficulty progression system

export interface Difficulty {
  spawnRate: number;
  phaseSpread: number;
  spiralIntensity: number;
  speedVariance: number;
  brightness: number;
  pulseSync: number;
}

export function getDifficulty(gameTime: number, kills: number): Difficulty {
  const t = gameTime / 60;
  const k = kills / 100;
  const progress = Math.min(t * 0.4 + k * 0.6, 1);
  
  return {
    spawnRate: 10 + progress * 50,
    phaseSpread: 0.5 + progress * 2.5,
    spiralIntensity: 0.3 + progress * 0.8,
    speedVariance: 0.1 + progress * 0.4,
    brightness: 0.4 + progress * 0.6,
    pulseSync: 1 - progress * 0.7,
  };
}

export function getProgress(gameTime: number, kills: number): number {
  return Math.min((gameTime / 60) * 0.4 + (kills / 100) * 0.6, 1);
}
