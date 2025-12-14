import { Graphics } from 'pixi.js';
import { PLAYER_RADIUS, PLAYER_SPEED, MAX_HP, IFRAMES_DURATION, XP_PER_KILL, XP_BASE_THRESHOLD } from './config';
import { EnemyPool } from './enemies';

export class Player {
  sprite: Graphics;
  hp = MAX_HP;
  displayHp = MAX_HP;
  iframes = 0;
  xp = 0;
  level = 1;
  dead = false;
  
  // Upgradeable stats
  bulletsPerRing = 4;
  fireRate = 0.2;
  rotationSpeed = 0.05;

  constructor() {
    this.sprite = new Graphics();
    this.sprite.circle(0, 0, PLAYER_RADIUS).fill(0x44ff44);
  }

  move(dx: number, dy: number, dt: number, slowFactor: number, screenW: number, screenH: number): void {
    if (dx !== 0 || dy !== 0) {
      const len = Math.sqrt(dx * dx + dy * dy);
      dx /= len;
      dy /= len;
      this.sprite.x += dx * PLAYER_SPEED * slowFactor * dt;
      this.sprite.y += dy * PLAYER_SPEED * slowFactor * dt;
    }
    
    this.sprite.x = Math.max(PLAYER_RADIUS, Math.min(screenW - PLAYER_RADIUS, this.sprite.x));
    this.sprite.y = Math.max(PLAYER_RADIUS, Math.min(screenH - PLAYER_RADIUS, this.sprite.y));
  }

  update(dt: number, enemies: EnemyPool): void {
    // Iframes
    if (this.iframes > 0) {
      this.iframes -= dt;
      this.sprite.alpha = Math.sin(this.iframes * 20) > 0 ? 1 : 0.3;
    } else {
      this.sprite.alpha = 1;
    }
    
    // Damage check
    if (!this.dead && this.iframes <= 0 && enemies.checkPlayerCollision(this.sprite.x, this.sprite.y, PLAYER_RADIUS)) {
      this.hp -= 20;
      this.iframes = IFRAMES_DURATION;
      if (this.hp <= 0) {
        this.hp = 0;
        this.dead = true;
        this.sprite.clear().circle(0, 0, PLAYER_RADIUS).fill(0xff0000);
      }
    }
    
    // Smooth HP display
    this.displayHp += (this.hp - this.displayHp) * 5 * dt;
  }

  addKills(kills: number): void {
    this.xp += kills * XP_PER_KILL;
    
    while (this.xp >= this.getXpThreshold()) {
      this.xp -= this.getXpThreshold();
      this.level++;
      this.applyUpgrade();
    }
  }

  getXpThreshold(): number {
    return Math.floor(XP_BASE_THRESHOLD * Math.pow(1.5, this.level - 1));
  }

  private applyUpgrade(): void {
    const choice = Math.random();
    if (choice < 0.33 && this.bulletsPerRing < 48) {
      this.bulletsPerRing += 4;
    } else if (choice < 0.66 && this.fireRate > 0.02) {
      this.fireRate = Math.max(0.02, this.fireRate - 0.005);
    } else {
      this.rotationSpeed += 0.03;
    }
  }

  getUpgradeText(): string {
    return `× ${this.bulletsPerRing} | ${this.fireRate.toFixed(3)}s | spin ${this.rotationSpeed.toFixed(2)}`;
  }
}
