import { Graphics, Container } from 'pixi.js';
import { BULLET_RADIUS } from './config';

interface Bullet {
  sprite: Graphics;
  vx: number;
  vy: number;
  active: boolean;
}

export class BulletPool {
  private pool: Bullet[] = [];
  private activeCount = 0;

  constructor(container: Container, size: number) {
    for (let i = 0; i < size; i++) {
      const sprite = new Graphics();
      sprite.circle(0, 0, BULLET_RADIUS).fill(0xffffff);
      sprite.visible = false;
      container.addChild(sprite);
      this.pool.push({ sprite, vx: 0, vy: 0, active: false });
    }
  }

  spawn(x: number, y: number, vx: number, vy: number): void {
    for (const bullet of this.pool) {
      if (!bullet.active) {
        bullet.sprite.x = x;
        bullet.sprite.y = y;
        bullet.vx = vx;
        bullet.vy = vy;
        bullet.active = true;
        bullet.sprite.visible = true;
        this.activeCount++;
        return;
      }
    }
  }

  update(dt: number, screenW: number, screenH: number): void {
    const margin = 50;
    for (const bullet of this.pool) {
      if (bullet.active) {
        bullet.sprite.x += bullet.vx * dt;
        bullet.sprite.y += bullet.vy * dt;
        
        const x = bullet.sprite.x;
        const y = bullet.sprite.y;
        if (x < -margin || x > screenW + margin || y < -margin || y > screenH + margin) {
          bullet.active = false;
          bullet.sprite.visible = false;
          this.activeCount--;
        }
      }
    }
  }

  getActiveCount(): number {
    return this.activeCount;
  }

  checkHit(x: number, y: number, radius: number): boolean {
    for (const bullet of this.pool) {
      if (bullet.active) {
        const dx = bullet.sprite.x - x;
        const dy = bullet.sprite.y - y;
        if (dx * dx + dy * dy < (BULLET_RADIUS + radius) ** 2) {
          bullet.active = false;
          bullet.sprite.visible = false;
          this.activeCount--;
          return true;
        }
      }
    }
    return false;
  }
}
