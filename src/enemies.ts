import { Graphics, Container } from 'pixi.js';
import { ENEMY_RADIUS } from './config';
import { Difficulty, getDifficulty } from './difficulty';
import { BulletPool } from './bullets';

export enum EnemyType {
  Swarm = 0,
  Delayed = 1,
  Field = 2,
  Pattern = 3,
  Breaker = 4,
}

const TYPE_COLORS: Record<EnemyType, number> = {
  [EnemyType.Swarm]: 0xff4444,
  [EnemyType.Delayed]: 0x4488ff,
  [EnemyType.Field]: 0xffff44,
  [EnemyType.Pattern]: 0xaa44ff,
  [EnemyType.Breaker]: 0xffffff,
};

interface Enemy {
  sprite: Graphics;
  aura: Graphics;
  type: EnemyType;
  phase: number;
  age: number;
  active: boolean;
  lastX: number;
  lastY: number;
  triggered: boolean;
}

export class EnemyPool {
  private pool: Enemy[] = [];
  private activeCount = 0;
  private centerX = 0;
  private centerY = 0;
  private diff: Difficulty = getDifficulty(0, 0);
  private globalTime = 0;

  constructor(container: Container, size: number) {
    for (let i = 0; i < size; i++) {
      const aura = new Graphics();
      aura.visible = false;
      container.addChild(aura);
      
      const sprite = new Graphics();
      sprite.visible = false;
      container.addChild(sprite);
      
      this.pool.push({ 
        sprite, aura, type: EnemyType.Swarm, phase: 0,
        age: 0, active: false, lastX: 0, lastY: 0, triggered: false
      });
    }
  }

  setTarget(x: number, y: number): void {
    this.centerX = x;
    this.centerY = y;
  }

  setDifficulty(d: Difficulty, time: number): void {
    this.diff = d;
    this.globalTime = time;
  }

  spawn(screenW: number, screenH: number, type: EnemyType): void {
    for (const enemy of this.pool) {
      if (!enemy.active) {
        enemy.type = type;
        
        if (type === EnemyType.Breaker) {
          const corner = Math.floor(Math.random() * 4);
          enemy.sprite.x = corner % 2 === 0 ? -20 : screenW + 20;
          enemy.sprite.y = corner < 2 ? -20 : screenH + 20;
        } else {
          const side = Math.floor(Math.random() * 4);
          if (side === 0) { enemy.sprite.x = -20; enemy.sprite.y = Math.random() * screenH; }
          else if (side === 1) { enemy.sprite.x = screenW + 20; enemy.sprite.y = Math.random() * screenH; }
          else if (side === 2) { enemy.sprite.x = Math.random() * screenW; enemy.sprite.y = -20; }
          else { enemy.sprite.x = Math.random() * screenW; enemy.sprite.y = screenH + 20; }
        }
        
        enemy.phase = Math.random() * Math.PI * 2;
        enemy.age = 0;
        enemy.active = true;
        enemy.triggered = false;
        enemy.lastX = enemy.sprite.x;
        enemy.lastY = enemy.sprite.y;
        
        const color = TYPE_COLORS[type];
        enemy.sprite.clear();
        
        if (type === EnemyType.Swarm) {
          enemy.sprite.circle(0, 0, ENEMY_RADIUS).fill(color);
        } else if (type === EnemyType.Delayed) {
          enemy.sprite.circle(0, 0, ENEMY_RADIUS + 2).fill(color);
        } else if (type === EnemyType.Field) {
          enemy.sprite.circle(0, 0, ENEMY_RADIUS).fill(color);
        } else if (type === EnemyType.Pattern) {
          enemy.sprite.rect(-ENEMY_RADIUS, -ENEMY_RADIUS, ENEMY_RADIUS * 2, ENEMY_RADIUS * 2).fill(color);
        } else if (type === EnemyType.Breaker) {
          enemy.sprite.moveTo(0, -ENEMY_RADIUS * 1.5)
            .lineTo(ENEMY_RADIUS, ENEMY_RADIUS)
            .lineTo(-ENEMY_RADIUS, ENEMY_RADIUS)
            .closePath().fill(color);
        }
        
        enemy.sprite.visible = true;
        enemy.aura.visible = type === EnemyType.Field;
        this.activeCount++;
        return;
      }
    }
  }


  update(dt: number, screenW: number, screenH: number): void {
    for (const enemy of this.pool) {
      if (!enemy.active) continue;
      
      enemy.age += dt;
      enemy.lastX = enemy.sprite.x;
      enemy.lastY = enemy.sprite.y;
      
      const dx = this.centerX - enemy.sprite.x;
      const dy = this.centerY - enemy.sprite.y;
      const toPlayerAngle = Math.atan2(dy, dx);
      
      switch (enemy.type) {
        case EnemyType.Swarm: {
          const speed = 70 + this.diff.speedVariance * 30;
          const spiral = Math.sin(enemy.age * 2 + enemy.phase) * 0.3;
          enemy.sprite.x += Math.cos(toPlayerAngle + spiral) * speed * dt;
          enemy.sprite.y += Math.sin(toPlayerAngle + spiral) * speed * dt;
          enemy.sprite.alpha = this.diff.brightness;
          break;
        }
        
        case EnemyType.Delayed: {
          const triggerTime = 2.0;
          if (enemy.age < triggerTime) {
            const countdown = 1 - enemy.age / triggerTime;
            enemy.sprite.scale.set(0.5 + countdown * 0.5 + Math.sin(enemy.age * 10) * 0.2);
            enemy.sprite.alpha = 0.5 + countdown * 0.5;
          } else {
            if (!enemy.triggered) {
              enemy.triggered = true;
              enemy.phase = toPlayerAngle;
            }
            const speed = 250;
            enemy.sprite.x += Math.cos(enemy.phase) * speed * dt;
            enemy.sprite.y += Math.sin(enemy.phase) * speed * dt;
            enemy.sprite.scale.set(1.2);
            enemy.sprite.alpha = 1;
          }
          break;
        }
        
        case EnemyType.Field: {
          const speed = 40;
          enemy.sprite.x += Math.cos(toPlayerAngle) * speed * dt;
          enemy.sprite.y += Math.sin(toPlayerAngle) * speed * dt;
          
          const auraRadius = 60 + Math.sin(enemy.age * 2) * 10;
          enemy.aura.clear();
          enemy.aura.circle(enemy.sprite.x, enemy.sprite.y, auraRadius)
            .fill({ color: 0xffff44, alpha: 0.15 });
          enemy.sprite.alpha = 0.9;
          break;
        }
        
        case EnemyType.Pattern: {
          const patternTime = this.globalTime * 0.8;
          const orbitRadius = 150 + Math.sin(patternTime) * 50;
          const orbitAngle = patternTime + enemy.phase;
          
          const orbitCenterX = this.centerX + Math.cos(enemy.phase * 3) * 100;
          const orbitCenterY = this.centerY + Math.sin(enemy.phase * 3) * 100;
          
          enemy.sprite.x += (orbitCenterX + Math.cos(orbitAngle) * orbitRadius - enemy.sprite.x) * 1 * dt;
          enemy.sprite.y += (orbitCenterY + Math.sin(orbitAngle) * orbitRadius - enemy.sprite.y) * 1 * dt;
          
          enemy.sprite.rotation = patternTime;
          enemy.sprite.alpha = 0.8;
          break;
        }
        
        case EnemyType.Breaker: {
          const speed = 400;
          const angle = toPlayerAngle + (enemy.phase > Math.PI ? 0.3 : -0.3);
          enemy.sprite.x += Math.cos(angle) * speed * dt;
          enemy.sprite.y += Math.sin(angle) * speed * dt;
          enemy.sprite.rotation = angle + Math.PI / 2;
          enemy.sprite.alpha = 1;
          
          if (enemy.age > 3) {
            enemy.active = false;
            enemy.sprite.visible = false;
            enemy.aura.visible = false;
            this.activeCount--;
          }
          break;
        }
      }
      
      const margin = 100;
      if (enemy.type !== EnemyType.Breaker && 
          (enemy.sprite.x < -margin || enemy.sprite.x > screenW + margin ||
           enemy.sprite.y < -margin || enemy.sprite.y > screenH + margin)) {
        enemy.active = false;
        enemy.sprite.visible = false;
        enemy.aura.visible = false;
        this.activeCount--;
      }
      
      if (enemy.age > 20) {
        enemy.active = false;
        enemy.sprite.visible = false;
        enemy.aura.visible = false;
        this.activeCount--;
      }
    }
  }

  checkPlayerCollision(px: number, py: number, pr: number): boolean {
    for (const enemy of this.pool) {
      if (enemy.active) {
        if (enemy.type === EnemyType.Delayed && !enemy.triggered) continue;
        if (enemy.type === EnemyType.Field) continue;
        
        const dx = enemy.sprite.x - px;
        const dy = enemy.sprite.y - py;
        if (dx * dx + dy * dy < (ENEMY_RADIUS + pr) ** 2) {
          return true;
        }
      }
    }
    return false;
  }

  getFieldEffect(px: number, py: number): number {
    let slowFactor = 1;
    for (const enemy of this.pool) {
      if (enemy.active && enemy.type === EnemyType.Field) {
        const dx = enemy.sprite.x - px;
        const dy = enemy.sprite.y - py;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 70) {
          slowFactor *= 0.5;
        }
      }
    }
    return slowFactor;
  }

  killWithBullets(bulletPool: BulletPool): number {
    let kills = 0;
    for (const enemy of this.pool) {
      if (enemy.active) {
        if (bulletPool.checkHit(enemy.sprite.x, enemy.sprite.y, ENEMY_RADIUS)) {
          enemy.active = false;
          enemy.sprite.visible = false;
          enemy.aura.visible = false;
          this.activeCount--;
          kills++;
        }
      }
    }
    return kills;
  }

  getActiveCount(): number {
    return this.activeCount;
  }
}
