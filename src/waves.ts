import { EnemyPool, EnemyType } from './enemies';

interface Wave {
  duration: number;
  primary: EnemyType;
  secondary?: EnemyType;
  spawnRate: number;
  secondaryRate?: number;
}

export class WaveDirector {
  private waves: Wave[] = [
    { duration: 10, primary: EnemyType.Swarm, spawnRate: 15 },
    { duration: 8, primary: EnemyType.Swarm, secondary: EnemyType.Delayed, spawnRate: 20, secondaryRate: 3 },
    { duration: 5, primary: EnemyType.Pattern, spawnRate: 8 },
    { duration: 10, primary: EnemyType.Swarm, secondary: EnemyType.Field, spawnRate: 25, secondaryRate: 2 },
    { duration: 3, primary: EnemyType.Breaker, spawnRate: 5 },
    { duration: 12, primary: EnemyType.Swarm, secondary: EnemyType.Pattern, spawnRate: 30, secondaryRate: 5 },
    { duration: 8, primary: EnemyType.Delayed, secondary: EnemyType.Field, spawnRate: 8, secondaryRate: 3 },
    { duration: 4, primary: EnemyType.Breaker, secondary: EnemyType.Swarm, spawnRate: 8, secondaryRate: 20 },
  ];
  
  private currentWave = 0;
  private waveTime = 0;
  private primaryAcc = 0;
  private secondaryAcc = 0;
  
  update(dt: number, enemies: EnemyPool, screenW: number, screenH: number, difficulty: number): void {
    const wave = this.waves[this.currentWave % this.waves.length];
    const diffMult = 1 + difficulty * 0.5;
    
    this.waveTime += dt;
    
    this.primaryAcc += wave.spawnRate * diffMult * dt;
    while (this.primaryAcc >= 1) {
      this.primaryAcc--;
      enemies.spawn(screenW, screenH, wave.primary);
    }
    
    if (wave.secondary !== undefined && wave.secondaryRate) {
      this.secondaryAcc += wave.secondaryRate * diffMult * dt;
      while (this.secondaryAcc >= 1) {
        this.secondaryAcc--;
        enemies.spawn(screenW, screenH, wave.secondary);
      }
    }
    
    if (this.waveTime >= wave.duration) {
      this.waveTime = 0;
      this.currentWave++;
    }
  }
  
  getCurrentWaveName(): string {
    const wave = this.waves[this.currentWave % this.waves.length];
    const names = ['SWARM', 'DELAY', 'FIELD', 'PATTERN', 'BREAK'];
    return names[wave.primary];
  }
}
