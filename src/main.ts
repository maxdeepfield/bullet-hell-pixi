import { Application, Container, Ticker } from 'pixi.js';
import { POOL_SIZE, BULLET_SPEED, ENEMY_POOL_SIZE } from './config';
import { getDifficulty, getProgress } from './difficulty';
import { BulletPool } from './bullets';
import { EnemyPool } from './enemies';
import { Player } from './player';
import { WaveDirector } from './waves';
import { GameUI } from './ui';

async function main() {
  const app = new Application();
  await app.init({
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: 0x111122,
    antialias: false,
    resolution: 1,
  });
  document.body.appendChild(app.canvas);

  // Containers
  const enemyContainer = new Container();
  const bulletContainer = new Container();
  const uiContainer = new Container();
  app.stage.addChild(enemyContainer);
  app.stage.addChild(bulletContainer);
  app.stage.addChild(uiContainer);

  // Systems
  const bullets = new BulletPool(bulletContainer, POOL_SIZE);
  const enemies = new EnemyPool(enemyContainer, ENEMY_POOL_SIZE);
  const waveDirector = new WaveDirector();
  const player = new Player();
  const ui = new GameUI(uiContainer, app);

  // Setup player
  player.sprite.x = app.screen.width / 2;
  player.sprite.y = app.screen.height / 2;
  app.stage.addChild(player.sprite);

  // Input
  const keys: Record<string, boolean> = {};
  window.addEventListener('keydown', (e) => { keys[e.code] = true; });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  // Game state
  let spawnTimer = 0;
  let ringAngle = 0;
  let score = 0;
  let gameTime = 0;
  let totalKills = 0;

  // Game loop
  app.ticker.add((ticker: Ticker) => {
    const dt = ticker.deltaMS / 1000;

    // Player input
    let dx = 0, dy = 0;
    if (keys['KeyW'] || keys['ArrowUp']) dy -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) dy += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) dx -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) dx += 1;
    
    const slowFactor = enemies.getFieldEffect(player.sprite.x, player.sprite.y);
    player.move(dx, dy, dt, slowFactor, app.screen.width, app.screen.height);

    // Spawn bullets
    spawnTimer += dt;
    while (spawnTimer >= player.fireRate) {
      spawnTimer -= player.fireRate;
      
      for (let i = 0; i < player.bulletsPerRing; i++) {
        const angle = ringAngle + (i / player.bulletsPerRing) * Math.PI * 2;
        const vx = Math.cos(angle) * BULLET_SPEED;
        const vy = Math.sin(angle) * BULLET_SPEED;
        bullets.spawn(player.sprite.x, player.sprite.y, vx, vy);
      }
      
      ringAngle += player.rotationSpeed;
    }

    // Update game time and difficulty
    if (!player.dead) gameTime += dt;
    const diff = getDifficulty(gameTime, totalKills);
    const progress = getProgress(gameTime, totalKills);
    
    // Wave director
    waveDirector.update(dt, enemies, app.screen.width, app.screen.height, progress);

    // Update systems
    enemies.setTarget(player.sprite.x, player.sprite.y);
    enemies.setDifficulty(diff, gameTime);
    enemies.update(dt, app.screen.width, app.screen.height);
    bullets.update(dt, app.screen.width, app.screen.height);
    player.update(dt, enemies);

    // Collisions & scoring
    const kills = enemies.killWithBullets(bullets);
    score += kills;
    totalKills += kills;
    player.addKills(kills);

    // UI
    ui.update(
      dt,
      player.displayHp,
      player.xp,
      player.getXpThreshold(),
      player.level,
      waveDirector.getCurrentWaveName(),
      score,
      ticker.FPS,
      player.dead
    );
  });

  // Resize
  window.addEventListener('resize', () => {
    app.renderer.resize(window.innerWidth, window.innerHeight);
    ui.updatePositions();
  });
}

main();
