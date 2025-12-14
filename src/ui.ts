import { Graphics, Container, Application } from 'pixi.js';
import { MAX_HP } from './config';

export class GameUI {
  private hpBarBg: Graphics;
  private hpBar: Graphics;
  private xpBarBg: Graphics;
  private xpBar: Graphics;
  private stats: HTMLDivElement;
  private popup: HTMLDivElement;
  private popupTimer = 0;
  private popupText = '';
  
  readonly BAR_WIDTH = 400;
  readonly BAR_HEIGHT = 24;
  readonly XP_HEIGHT = 12;

  constructor(container: Container, private app: Application) {
    this.hpBarBg = new Graphics();
    container.addChild(this.hpBarBg);
    
    this.hpBar = new Graphics();
    container.addChild(this.hpBar);
    
    this.xpBarBg = new Graphics();
    container.addChild(this.xpBarBg);
    
    this.xpBar = new Graphics();
    container.addChild(this.xpBar);
    
    this.stats = document.createElement('div');
    this.stats.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);color:#fff;font:20px monospace;z-index:100;text-align:center';
    document.body.appendChild(this.stats);
    
    this.popup = document.createElement('div');
    this.popup.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);color:#ffff44;font:24px monospace;z-index:100;opacity:0;transition:opacity 0.3s;text-align:center';
    document.body.appendChild(this.popup);
    
    this.updatePositions();
  }

  updatePositions(): void {
    const cx = this.app.screen.width / 2;
    const cy = this.app.screen.height * 0.75;
    
    this.hpBarBg.clear().rect(cx - this.BAR_WIDTH / 2, cy, this.BAR_WIDTH, this.BAR_HEIGHT).fill(0x333333);
    this.xpBarBg.clear().rect(cx - this.BAR_WIDTH / 2, cy + this.BAR_HEIGHT + 8, this.BAR_WIDTH, this.XP_HEIGHT).fill(0x222244);
    
    this.stats.style.top = `${cy + this.BAR_HEIGHT + this.XP_HEIGHT + 24}px`;
    this.popup.style.top = `${cy - 40}px`;
  }

  showPopup(text: string): void {
    this.popupText = text;
    this.popupTimer = 3;
  }

  update(dt: number, hp: number, xp: number, xpThreshold: number, level: number, waveName: string, score: number, fps: number, dead: boolean): void {
    const cx = this.app.screen.width / 2;
    const cy = this.app.screen.height * 0.75;
    
    // HP bar
    this.hpBar.clear();
    const hpWidth = (hp / MAX_HP) * (this.BAR_WIDTH - 8);
    const hpColor = hp > 60 ? 0x44ff44 : hp > 30 ? 0xffff44 : 0xff4444;
    this.hpBar.rect(cx - this.BAR_WIDTH / 2 + 4, cy + 4, hpWidth, this.BAR_HEIGHT - 8).fill(hpColor);
    
    // XP bar
    this.xpBar.clear();
    const xpRatio = xp / xpThreshold;
    this.xpBar.rect(cx - this.BAR_WIDTH / 2 + 4, cy + this.BAR_HEIGHT + 8 + 4, xpRatio * (this.BAR_WIDTH - 8), this.XP_HEIGHT - 8).fill(0x8888ff);
    
    // Popup
    if (this.popupTimer > 0) {
      this.popupTimer -= dt;
      this.popup.textContent = this.popupText;
      this.popup.style.opacity = this.popupTimer > 0.3 ? '1' : String(this.popupTimer / 0.3);
    }
    
    // Stats
    this.stats.textContent = `Lv.${level} | ${waveName} | Score: ${score} | FPS: ${Math.round(fps)}${dead ? ' | DEAD - refresh' : ''}`;
  }
}
