import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { VoxelWorld, BLOCK } from './world.js';
import { PlayerPhysics } from './physics.js';
import { sounds } from './audio.js';
import { ParticleSystem } from './particles.js';
import { ProjectileSystem } from './projectiles.js';
import { PlayerHand } from './hand.js';
import { DayNightCycle } from './sky.js';
import { AirdropSystem } from './airdrop.js';
import { DimensionManager } from './dimensions.js';
import { MobSystem } from './mobs.js';
import { QuestSystem } from './quests.js';
import { SkillSystem } from './skills.js';
import { PlayerModel, SKINS_CATALOG } from './playerModel.js';
import { QualityManager } from './quality.js';
import { WeaponSystem } from './weapons.js';

// ============================================================
//  MOTOR VOXEL SANDBOX 3D — VERSIÓN ESTABLE
//  Camera far=2000, frustumCulled=false, niebla armónica
// ============================================================

// 1. Elementos del DOM
const canvas            = document.getElementById('game-canvas');
const blocker           = document.getElementById('blocker');
const instructions      = document.getElementById('instructions');
const playBtn           = document.getElementById('play-btn');
const openControlsBtn   = document.getElementById('open-controls-btn');
const openSkillsStartBtn = document.getElementById('open-skills-start-btn');
const controlsModal     = document.getElementById('controls-modal');
const closeControlsBtn  = document.getElementById('close-controls-btn');

const fpsDisplay        = document.getElementById('fps-display');
const timeDisplay       = document.getElementById('time-display');
const posDisplay        = document.getElementById('pos-display');
const gravityDisplay    = document.getElementById('gravity-display');
const dimensionBadge    = document.getElementById('dimension-badge');
const targetDisplay     = document.getElementById('target-display');
const hotbarSlots       = document.querySelectorAll('.hotbar-slot');
const crosshair         = document.getElementById('crosshair');
const fullscreenBtn     = document.getElementById('fullscreen-btn');
const airdropBtn        = document.getElementById('airdrop-request-btn');
const skillsBtn         = document.getElementById('skills-btn');
const viewModeBtn       = document.getElementById('view-mode-btn');
const viewModeText      = document.getElementById('view-mode-text');
const skinsBtn          = document.getElementById('skins-btn');
const skinModal         = document.getElementById('skin-modal');
const closeSkinsModalBtn = document.getElementById('close-skins-modal-btn');
const skinGrid          = document.getElementById('skin-grid');
const skinPreviewCanvas = document.getElementById('skin-preview-canvas');
const skinPreviewName   = document.getElementById('skin-preview-name');
const skinPrevBtn       = document.getElementById('skin-prev-btn');
const skinNextBtn       = document.getElementById('skin-next-btn');
const inventoryModal    = document.getElementById('inventory-modal');
const closeInvBtn       = document.getElementById('close-inv-btn');
const invItems          = document.querySelectorAll('.inv-item');
const skillsModal       = document.getElementById('skills-modal');
const closeSkillsBtn    = document.getElementById('close-skills-btn');
const toastNotification = document.getElementById('toast-notification');
const hudEl             = document.getElementById('hud');
const heartsContainer   = document.getElementById('hearts-container');
const hungerContainer   = document.getElementById('hunger-container');
const xpBarFill         = document.getElementById('xp-bar-fill');
const levelDisplay      = document.getElementById('level-display');
const damageOverlay     = document.getElementById('damage-overlay');
const hitmarkerEl       = document.getElementById('hitmarker');
const sniperScopeEl     = document.getElementById('sniper-scope');
const weaponModeBadge   = document.getElementById('weapon-mode-badge');
const weaponNameDisplay = document.getElementById('weapon-name-display');
const weaponAmmoDisplay = document.getElementById('weapon-ammo-display');

// Elementos de Jefe, Muerte y Fin del Juego
const bossBarContainer  = document.getElementById('boss-bar-container');
const bossNameEl        = document.getElementById('boss-name');
const bossBarFill       = document.getElementById('boss-bar-fill');
const bossVictoryBanner = document.getElementById('boss-victory-banner');
const bossSummonBtn     = document.getElementById('boss-summon-btn');

const deathScreen       = document.getElementById('death-screen');
const respawnBtn        = document.getElementById('respawn-btn');
const deathMenuBtn      = document.getElementById('death-menu-btn');
const deathScoreVal     = document.getElementById('death-score-val');
const deathKillsVal     = document.getElementById('death-kills-val');
const deathMinedVal     = document.getElementById('death-mined-val');
const deathPlacedVal    = document.getElementById('death-placed-val');
const deathLevelVal     = document.getElementById('death-level-val');
const deathBossesVal    = document.getElementById('death-bosses-val');

const theEndScreen      = document.getElementById('the-end-screen');
const theEndContinueBtn = document.getElementById('the-end-continue-btn');
const theEndMenuBtn     = document.getElementById('the-end-menu-btn');
const endKillsVal       = document.getElementById('end-kills-val');
const endMinedVal       = document.getElementById('end-mined-val');
const endPlacedVal      = document.getElementById('end-placed-val');
const endLevelVal       = document.getElementById('end-level-val');

const questHeaderBtn    = document.getElementById('quest-header-btn');
const questHudToggle    = document.getElementById('quest-hud-toggle');
const questListEl       = document.getElementById('quest-list');

// Estadísticas de la partida para puntuación
const gameStats = {
  kills: 0,
  mined: 0,
  placed: 0,
  bossesKilled: 0
};

// 2. Escena 3D y Niebla Armónica
const scene = new THREE.Scene();
const initialSkyColor = new THREE.Color(0x7ec0ee);
scene.background = initialSkyColor;
scene.fog = new THREE.Fog(initialSkyColor, 85, 280);

// 3. Cámara con Far Plane extendido (sin corte de bloques lejanos)
const camera = new THREE.PerspectiveCamera(
  75,
  window.innerWidth / window.innerHeight,
  0.1,
  2000
);
scene.add(camera);

// 4. Renderizador WebGL de Alto Rendimiento
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

// 5. Iluminación + Ciclo Día/Noche
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x446820, 0.65);
hemiLight.position.set(0, 80, 0);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfffaed, 1.25);
dirLight.position.set(50, 90, 40);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width  = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far  = 400;
const d = 60;
dirLight.shadow.camera.left   = -d;
dirLight.shadow.camera.right  =  d;
dirLight.shadow.camera.top    =  d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const skyCycle = new DayNightCycle(scene, dirLight, hemiLight);
const quality  = new QualityManager(renderer, scene, dirLight, function(level) {
  showToast('⚙️ Calidad gráfica ajustada a: ' + level);
});

// 6. Mundo Voxel
const world = new VoxelWorld(scene);
world.generate();

// Desactivar frustum culling en todos los InstancedMesh del mundo
function disableFrustumCulling() {
  world.instancedMeshes.forEach(function(mesh) {
    mesh.frustumCulled = false;
  });
}
disableFrustumCulling();

// 7. Sistemas auxiliares
const particles = new ParticleSystem(scene);
const hand      = new PlayerHand(camera);
const playerModel = new PlayerModel(scene);
playerModel.applySkin(playerModel.currentSkinId, hand);

// Sistema de Armas (Modo Construcción vs Modo Armas con tecla Q)
let currentCombatMode = 'BUILD'; // 'BUILD' o 'WEAPONS'
let hitmarkerTimer = null;

function updateWeaponHUD(state) {
  if (!state) return;
  if (weaponModeBadge) {
    if (currentCombatMode === 'WEAPONS') {
      weaponModeBadge.textContent = '🔫 MODO ARMAS [Q]';
      weaponModeBadge.classList.add('weapons');
    } else {
      weaponModeBadge.textContent = '🧱 MODO CONSTRUCCIÓN [Q]';
      weaponModeBadge.classList.remove('weapons');
    }
  }
  if (weaponNameDisplay) {
    weaponNameDisplay.textContent = state.icon + ' ' + state.name;
  }
  if (weaponAmmoDisplay) {
    weaponAmmoDisplay.textContent = state.isReloading
      ? '⏳ RECARGANDO...'
      : 'Munición: ' + state.ammoInMag + ' / ' + state.reserve;
  }
}

function showHitmarker(isHeadshot) {
  if (!hitmarkerEl) return;
  hitmarkerEl.classList.remove('show', 'headshot');
  void hitmarkerEl.offsetWidth;
  hitmarkerEl.classList.add('show');
  if (isHeadshot) hitmarkerEl.classList.add('headshot');
  if (hitmarkerTimer) clearTimeout(hitmarkerTimer);
  hitmarkerTimer = setTimeout(function() {
    hitmarkerEl.classList.remove('show', 'headshot');
  }, 150);
}

let baseCameraFov = 75;
let baseMouseSensitivity = 1.0;

function handleSniperZoom(isZoomed) {
  if (sniperScopeEl) {
    sniperScopeEl.classList.toggle('active', isZoomed);
  }
  if (crosshair) {
    crosshair.style.opacity = isZoomed ? '0' : '1';
  }
  camera.fov = isZoomed ? 24 : baseCameraFov;
  camera.updateProjectionMatrix();
  controls.pointerSpeed = isZoomed ? baseMouseSensitivity * 0.35 : baseMouseSensitivity;
}

const weapons = new WeaponSystem(camera, scene, updateWeaponHUD, handleSniperZoom);
weapons.notifyState();

function toggleCombatMode() {
  currentCombatMode = currentCombatMode === 'BUILD' ? 'WEAPONS' : 'BUILD';
  sounds.playSwitchSound();
  weapons.notifyState();
  showToast(currentCombatMode === 'WEAPONS' ? '🔫 Modo Armas activado (Clic Izq: Disparar | R: Recargar)' : '🧱 Modo Construcción activado');
}

// Modos de Cámara (1ª Persona y 3ª Persona)
const CAMERA_MODE = {
  FIRST_PERSON: 0,
  THIRD_PERSON_BACK: 1,
  THIRD_PERSON_FRONT: 2
};
let currentCameraMode = CAMERA_MODE.FIRST_PERSON;

// 8. Toast de notificaciones
let toastTimer = null;
function showToast(message) {
  toastNotification.textContent = message;
  toastNotification.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(function() {
    toastNotification.classList.remove('show');
  }, 4000);
}

// 9. Controles en Primera Persona y Físicas
const controls = new PointerLockControls(camera, document.body);
scene.add(controls.getObject());

const spawnX      = 0;
const spawnZ      = 0;
const spawnHeight = world.getSurfaceY(spawnX, spawnZ, 35);
controls.getObject().position.set(spawnX + 0.5, spawnHeight + 2.5, spawnZ + 0.5);

const physics = new PlayerPhysics(world, controls.getObject());

// 10. Salud y Hambre del Jugador (Iconos Pixel Art estilo Minecraft)
const HEART_FULL_SVG = '<svg class="mc-icon" viewBox="0 0 9 9"><path fill="#000" d="M1 1h3v1H1zM5 1h3v1H5zM0 2h9v3H0zM1 5h7v1H1zM2 6h5v1H2zM3 7h3v1H3zM4 8h1v1H4z"/><path fill="#e11d48" d="M1 2h3v3H1zM5 2h3v3H5zM2 5h5v1H2zM3 6h3v1H3zM4 7h1v1H4z"/><path fill="#fff" d="M2 2h1v1H2z"/></svg>';
const HEART_HALF_SVG = '<svg class="mc-icon" viewBox="0 0 9 9"><path fill="#000" d="M1 1h3v1H1zM5 1h3v1H5zM0 2h9v3H0zM1 5h7v1H1zM2 6h5v1H2zM3 7h3v1H3zM4 8h1v1H4z"/><path fill="#2b2d31" d="M5 2h3v3H5zM5 5h2v1H5zM4 6h1v1H4z"/><path fill="#e11d48" d="M1 2h3v3H1zM2 5h2v1H2zM3 6h1v1H3zM4 7h1v1H4z"/><path fill="#fff" d="M2 2h1v1H2z"/></svg>';
const HEART_EMPTY_SVG = '<svg class="mc-icon" viewBox="0 0 9 9"><path fill="#000" d="M1 1h3v1H1zM5 1h3v1H5zM0 2h9v3H0zM1 5h7v1H1zM2 6h5v1H2zM3 7h3v1H3zM4 8h1v1H4z"/><path fill="#2b2d31" d="M1 2h3v3H1zM5 2h3v3H5zM2 5h5v1H2zM3 6h3v1H3zM4 7h1v1H4z"/></svg>';

const HUNGER_FULL_SVG = '<svg class="mc-icon" viewBox="0 0 9 9"><path fill="#000" d="M3 1h3v1H3zM2 2h5v1H2zM1 3h7v3H1zM2 6h5v1H2zM3 7h3v1H3zM6 7h2v2H6z"/><path fill="#b45309" d="M3 2h3v1H3zM2 3h5v3H2zM3 6h3v1H3z"/><path fill="#fbbf24" d="M3 2h2v1H3zM2 3h2v1H2z"/><path fill="#e5e7eb" d="M6 7h2v1H6zM7 8h1v1H7z"/></svg>';
const HUNGER_HALF_SVG = '<svg class="mc-icon" viewBox="0 0 9 9"><path fill="#000" d="M3 1h3v1H3zM2 2h5v1H2zM1 3h7v3H1zM2 6h5v1H2zM3 7h3v1H3zM6 7h2v2H6z"/><path fill="#2b2d31" d="M2 3h2v3H2zM3 6h1v1H3z"/><path fill="#b45309" d="M4 2h2v1H4zM4 3h3v3H4zM4 6h2v1H4z"/><path fill="#e5e7eb" d="M6 7h2v1H6zM7 8h1v1H7z"/></svg>';
const HUNGER_EMPTY_SVG = '<svg class="mc-icon" viewBox="0 0 9 9"><path fill="#000" d="M3 1h3v1H3zM2 2h5v1H2zM1 3h7v3H1zM2 6h5v1H2zM3 7h3v1H3zM6 7h2v2H6z"/><path fill="#2b2d31" d="M3 2h3v1H3zM2 3h5v3H2zM3 6h3v1H3z"/><path fill="#6b7280" d="M6 7h2v1H6zM7 8h1v1H7z"/></svg>';

let playerHealth = 100;
const maxPlayerHealth = 100;
let playerHunger = 100;
const maxPlayerHunger = 100;
let hungerExhaustion = 0;
let healthRegenTimer = 0;
let starvationTimer = 0;

function updateHealthUI() {
  if (!heartsContainer) return;
  let html = '';
  const totalHearts = 10;
  const ratio = Math.max(0, playerHealth / maxPlayerHealth) * totalHearts;
  for (let i = 0; i < totalHearts; i++) {
    if (ratio >= i + 0.8) {
      html += HEART_FULL_SVG;
    } else if (ratio >= i + 0.3) {
      html += HEART_HALF_SVG;
    } else {
      html += HEART_EMPTY_SVG;
    }
  }
  heartsContainer.innerHTML = html;
}

function updateHungerUI() {
  if (!hungerContainer) return;
  let html = '';
  const totalDrumsticks = 10;
  const ratio = Math.max(0, playerHunger / maxPlayerHunger) * totalDrumsticks;
  for (let i = 0; i < totalDrumsticks; i++) {
    if (ratio >= i + 0.8) {
      html += HUNGER_FULL_SVG;
    } else if (ratio >= i + 0.3) {
      html += HUNGER_HALF_SVG;
    } else {
      html += HUNGER_EMPTY_SVG;
    }
  }
  hungerContainer.innerHTML = html;
}

function eatFood() {
  if (playerHunger >= maxPlayerHunger) {
    showToast('🍗 Tu hambre ya está completamente saciada');
    return;
  }
  playerHunger = Math.min(maxPlayerHunger, playerHunger + 30);
  sounds.playEatSound();
  updateHungerUI();
  showToast('🍗 ¡Has comido! Barra de hambre restaurada (+30%)');
}

// Estados de Modales y Juego
let isInventoryOpen = false;
let isSkillsOpen    = false;
let isSkinModalOpen = false;
let isControlsOpen  = false;
let isDead          = false;
let isTheEndOpen    = false;

function isModalOpen() {
  return isInventoryOpen || isSkillsOpen || isSkinModalOpen || isControlsOpen || isDead || isTheEndOpen;
}

// 10. Salud del Jugador y Pantalla de Muerte
let cameraShakeIntensity = 0;
let cameraShakeTimer = 0;
function triggerCameraShake(intensity = 0.25, duration = 0.3) {
  cameraShakeIntensity = intensity;
  cameraShakeTimer = duration;
}

function takeDamage(amount) {
  if (isDead) return;
  playerHealth = Math.max(0, playerHealth - amount);
  sounds.playPlayerHurt();
  triggerCameraShake(0.25, 0.25);
  damageOverlay.classList.add('hit');
  setTimeout(function() { damageOverlay.classList.remove('hit'); }, 200);

  if (playerHealth <= 0) {
    showDeathScreen();
  }
  updateHealthUI();
}

function showDeathScreen() {
  isDead = true;
  isLeftMouseDown = false;
  isRightMouseDown = false;
  Object.keys(keys).forEach(function(k) { keys[k] = false; });
  sounds.playPlayerDeath();
  controls.unlock();
  camera.rotation.z = 0.6; // Inclinación lateral de muerte estilo Minecraft
  playerModel.setDead(true);

  const score = (gameStats.kills * 120) + (gameStats.mined * 10) + (gameStats.placed * 15) + (skills.level * 250) + (gameStats.bossesKilled * 800);
  if (deathScoreVal) deathScoreVal.textContent = score;
  if (deathKillsVal) deathKillsVal.textContent = gameStats.kills;
  if (deathMinedVal) deathMinedVal.textContent = gameStats.mined;
  if (deathPlacedVal) deathPlacedVal.textContent = gameStats.placed;
  if (deathLevelVal) deathLevelVal.textContent = skills.level;
  if (deathBossesVal) deathBossesVal.textContent = gameStats.bossesKilled;

  if (deathScreen) deathScreen.classList.add('active');
}

// Reinicia por completo el estado físico, visual y de cámara del jugador al reaparecer
function resetPlayerState() {
  isDead = false;
  isLeftMouseDown = false;
  isRightMouseDown = false;
  Object.keys(keys).forEach(function(k) { keys[k] = false; });

  cameraShakeTimer = 0;
  cameraShakeIntensity = 0;
  hungerExhaustion = 0;
  healthRegenTimer = 0;
  starvationTimer = 0;

  playerHealth = maxPlayerHealth;
  playerHunger = maxPlayerHunger;
  updateHealthUI();
  updateHungerUI();

  // Reiniciar cámara a 1ª persona, mirando recto al frente y sin inclinación residual
  currentCameraMode = CAMERA_MODE.FIRST_PERSON;
  if (viewModeText) viewModeText.textContent = 'Vista: 1ª';
  camera.rotation.set(0, 0, 0, 'YXZ');
  controls.getObject().rotation.set(0, 0, 0, 'YXZ');

  // Reiniciar modelo 3D, mano, armas y físicas
  currentCombatMode = 'BUILD';
  playerModel.reset();
  hand.reset();
  weapons.reset();
  physics.reset();

  // Usar getSurfaceY para garantizar aparición segura sobre suelo sólido (también en islas flotantes)
  const safeY = world.getSurfaceY(spawnX, spawnZ, 35) + 2.2;
  controls.getObject().position.set(spawnX + 0.5, safeY, spawnZ + 0.5);
}

function respawnPlayer() {
  if (deathScreen) deathScreen.classList.remove('active');
  resetPlayerState();

  sounds.playSwitchSound();
  controls.lock();
  showToast('❤️ ¡Has reaparecido en el mundo!');
}

function returnToMainMenu() {
  if (deathScreen) deathScreen.classList.remove('active');
  if (theEndScreen) theEndScreen.classList.remove('active');
  isTheEndOpen = false;
  resetPlayerState();

  blocker.style.display = 'flex';
  setTimeout(function() { blocker.style.opacity = '1'; }, 10);
}

// Control de Barra de Vida de Jefe
let bossBarTimeout = null;
function updateBossBar(currentHp, maxHp, title) {
  if (!bossBarContainer) return;
  if (title && bossNameEl) bossNameEl.textContent = title;

  if (currentHp > 0) {
    bossBarContainer.classList.add('active');
    const percent = Math.max(0, Math.min(100, (currentHp / maxHp) * 100));
    bossBarFill.style.width = percent + '%';
    if (bossBarTimeout) clearTimeout(bossBarTimeout);
  } else {
    bossBarFill.style.width = '0%';
    bossBarTimeout = setTimeout(function() {
      bossBarContainer.classList.remove('active');
    }, 2500);
  }
}

function summonBossEncounter() {
  if (mobs.mobs.some(m => m.type === 'GUARDIAN')) {
    showToast('⚠️ ¡El Guardián Titánico ya está en el mundo!');
    return;
  }
  mobs.spawnBoss(controls.getObject().position);
  triggerCameraShake(0.35, 0.5);
  showToast('👑 ¡UN GUARDIÁN TITÁNICO HA APARECIDO!');
}

// Pantalla Cinemática Final "The End"
function triggerTheEndScreen() {
  isTheEndOpen = true;
  controls.unlock();
  if (endKillsVal) endKillsVal.textContent = gameStats.kills;
  if (endMinedVal) endMinedVal.textContent = gameStats.mined;
  if (endPlacedVal) endPlacedVal.textContent = gameStats.placed;
  if (endLevelVal) endLevelVal.textContent = skills.level;
  if (theEndScreen) theEndScreen.classList.add('active');
  sounds.playBossVictory();
}

function closeTheEndScreen() {
  if (theEndScreen) theEndScreen.classList.remove('active');
  isTheEndOpen = false;
  controls.lock();
  showToast('✨ Modo Libre Activado: ¡Eres el Conquistador de Minecraft!');
}

// 11. Árbol de Habilidades
const skills = new SkillSystem(physics, function(event) {
  showToast(event.message);
});

// 12. Sistema de Misiones Integrado con Fin del Juego
const quests = new QuestSystem(
  function(event) {
    showToast(event.message);
    skills.addXP(event.quest.xpReward);
  },
  function() {
    triggerTheEndScreen();
  }
);

// 13. Monstruos y Jefes con IA
const mobs = new MobSystem(
  scene,
  world,
  particles,
  function(event) {
    skills.addXP(event.xp);
    gameStats.kills++;
    quests.recordProgress('kill_mobs', 1);

    if (event.isBoss) {
      gameStats.bossesKilled++;
      quests.recordProgress('kill_boss', 1);
      triggerCameraShake(0.45, 0.8);
      sounds.playBossVictory();

      if (bossVictoryBanner) {
        bossVictoryBanner.classList.add('show');
        setTimeout(function() {
          bossVictoryBanner.classList.remove('show');
        }, 3800);
      }
      showToast('👑 ¡HAS DERROTADO AL JEFE! +' + event.xp + ' XP (+30 Munición)');
      weapons.addAmmo(30);
      playerHealth = Math.min(maxPlayerHealth, playerHealth + 40);
      playerHunger = Math.min(maxPlayerHunger, playerHunger + 40);
      updateHealthUI();
      updateHungerUI();
    } else {
      // Drop de combate: recupera un poco de hambre/energía y munición
      weapons.addAmmo(8);
      playerHunger = Math.min(maxPlayerHunger, playerHunger + 6);
      updateHungerUI();
      showToast('⚔️ ¡Enemigo derrotado! +' + event.xp + ' XP (+8 Munición)');
    }
  },
  function(damage) {
    takeDamage(damage);
  },
  function(currentHp, maxHp, title) {
    updateBossBar(currentHp, maxHp, title);
  }
);

// 14. Proyectiles
const projectiles  = new ProjectileSystem(scene, world, particles);
const _origExplode = projectiles.explode.bind(projectiles);
projectiles.explode = function(x, y, z, radius) {
  radius = radius !== undefined ? radius : 2.6;
  _origExplode(x, y, z, radius);
  mobs.checkProjectileCollisions(new THREE.Vector3(x, y, z), radius + 1.0);
};

// 15. Dimensiones y Portales
const biomeDisplay = document.getElementById('biome-display');
const dimensions = new DimensionManager(
  scene,
  world,
  physics,
  skyCycle,
  function(event) {
    showToast(event.message);
    quests.recordProgress('enter_portal', 1);
    disableFrustumCulling();

    // Limpiar enemigos y flechas de la dimensión anterior liberando su memoria
    mobs.mobs.forEach((m) => {
      scene.remove(m.mesh);
      mobs.disposeMobMesh(m.mesh);
    });
    mobs.mobs.length = 0;
    mobs.enemyProjectiles.forEach((ep) => scene.remove(ep.mesh));
    mobs.enemyProjectiles.length = 0;

    if (dimensionBadge) {
      dimensionBadge.textContent = event.displayName || event.dimension;
      if (event.badgeColor) dimensionBadge.style.background = event.badgeColor;
    }
    if (gravityDisplay && event.gravityText) {
      gravityDisplay.textContent = event.gravityText;
    }
    if (biomeDisplay) {
      biomeDisplay.textContent = event.displayName || event.dimension;
    }
  }
);

// 16. Airdrops
const airdrops = new AirdropSystem(scene, world, particles, function(event) {
  if (event.type === 'CLAIMED') {
    weapons.addAmmo(30);
    showToast('🎁 ¡AIRDROP RECLAMADO! Diamante 💎, Mega TNT 🧨 y +30 Munición 🔫');
    return;
  }
  showToast(event.message);
});

// 17. Wireframe de bloque seleccionado
const highlightGeo   = new THREE.BoxGeometry(1.004, 1.004, 1.004);
const highlightEdges = new THREE.EdgesGeometry(highlightGeo);
const highlightMat   = new THREE.LineBasicMaterial({
  color: 0x111111,
  linewidth: 2,
  transparent: true,
  opacity: 0.8
});
const highlightMesh = new THREE.LineSegments(highlightEdges, highlightMat);
highlightMesh.frustumCulled = false;
highlightMesh.visible = false;
scene.add(highlightMesh);

// 18. Raycasting Central
const raycaster   = new THREE.Raycaster();
const centerRay   = new THREE.Vector2(0, 0);
let currentTarget = null;

const BLOCK_NAMES = [
  '', 'Pasto', 'Tierra', 'Piedra', 'Madera', 'Hojas',
  'Diamante', 'Obsidiana', 'Mega TNT', 'Magma', 'Netherrack', 'Cristal', 'Arena',
  'Ladrillo Castillo', 'Tablones', 'Cerezo Rosado', 'Agua', 'Oro', 'Cofre', 'Piedra Luminosa'
];

function updateRaycasting() {
  raycaster.far = 6.5 + skills.getReachBonus();
  raycaster.setFromCamera(centerRay, camera);

  const meshes     = world.getIntersectableMeshes();
  const intersects = raycaster.intersectObjects(meshes, false);

  if (intersects.length > 0) {
    const hit       = intersects[0];
    const voxelData = world.getVoxelFromIntersection(hit);

    if (voxelData) {
      const x = voxelData.x;
      const y = voxelData.y;
      const z = voxelData.z;
      const blockType = voxelData.blockType;
      const normal    = hit.face.normal.clone();

      currentTarget = { x: x, y: y, z: z, normal: normal, type: blockType };
      highlightMesh.position.set(x + 0.5, y + 0.5, z + 0.5);
      highlightMesh.visible = true;
      targetDisplay.textContent = (BLOCK_NAMES[blockType] || 'Bloque') + ' (' + x + ', ' + y + ', ' + z + ')';
      return;
    }
  }

  currentTarget = null;
  highlightMesh.visible = false;
  targetDisplay.textContent = 'Ninguno';
}

// 19. Hotbar
let selectedBlockType = BLOCK.GRASS;
let currentSlotIndex  = 0;

function selectSlot(index) {
  currentSlotIndex = ((index % hotbarSlots.length) + hotbarSlots.length) % hotbarSlots.length;
  hotbarSlots.forEach(function(slot, i) {
    if (i === currentSlotIndex) {
      slot.classList.add('active');
      selectedBlockType = parseInt(slot.dataset.block, 10);
    } else {
      slot.classList.remove('active');
    }
  });
  hand.setHeldBlock(selectedBlockType);
  playerModel.setHeldBlock(selectedBlockType);
  sounds.playSwitchSound();
}

hotbarSlots.forEach(function(slot, index) {
  slot.addEventListener('click', function() { selectSlot(index); });
});

window.addEventListener('wheel', function(e) {
  if (controls.isLocked && !isModalOpen()) {
    const dir = e.deltaY > 0 ? 1 : -1;
    if (currentCombatMode === 'WEAPONS') {
      weapons.cycleWeapon(dir);
    } else {
      selectSlot(currentSlotIndex + dir);
    }
  }
}, { passive: true });

// 20. Modales (Inventario, Habilidades y Controles)
function toggleControls() {
  isControlsOpen = !isControlsOpen;
  sounds.playButtonClick();
  if (isControlsOpen) {
    if (controlsModal) controlsModal.classList.add('open');
  } else {
    if (controlsModal) controlsModal.classList.remove('open');
  }
}

function toggleInventory() {
  isInventoryOpen = !isInventoryOpen;
  sounds.playInventoryToggle(isInventoryOpen);

  if (isInventoryOpen) {
    if (isSkillsOpen) toggleSkills();
    controls.unlock();
    inventoryModal.classList.add('open');
  } else {
    inventoryModal.classList.remove('open');
    if (!isModalOpen()) controls.lock();
  }
}

function toggleSkills() {
  isSkillsOpen = !isSkillsOpen;
  sounds.playInventoryToggle(isSkillsOpen);

  if (isSkillsOpen) {
    if (isInventoryOpen) toggleInventory();
    if (isSkinModalOpen) toggleSkinModal();
    controls.unlock();
    skills.renderUI();
    skillsModal.classList.add('open');
  } else {
    skillsModal.classList.remove('open');
    if (!isModalOpen()) controls.lock();
  }
}

// Gestión de Cámara (1ª Persona / 3ª Persona)
function cycleCameraMode() {
  currentCameraMode = (currentCameraMode + 1) % 3;
  if (viewModeText) {
    viewModeText.textContent = currentCameraMode === CAMERA_MODE.FIRST_PERSON ? 'Vista: 1ª'
                             : currentCameraMode === CAMERA_MODE.THIRD_PERSON_BACK ? 'Vista: 3ª Trasera'
                             : 'Vista: 3ª Frontal';
  }
  sounds.playSwitchSound();
  const names = ['1ª Persona', '3ª Persona Trasera', '3ª Persona Frontal (Selfie)'];
  showToast('🎥 Vista cambiada a ' + names[currentCameraMode]);
}

// Vista previa 3D giratoria para el selector de Skins
let previewRenderer = null;
let previewScene = null;
let previewCamera = null;
let previewModel = null;

function initSkinPreview() {
  if (!skinPreviewCanvas || previewRenderer) return;
  previewRenderer = new THREE.WebGLRenderer({ canvas: skinPreviewCanvas, alpha: true, antialias: true });
  previewRenderer.setSize(196, 230);
  previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  previewScene = new THREE.Scene();
  previewCamera = new THREE.PerspectiveCamera(42, 196 / 230, 0.1, 50);
  previewCamera.position.set(0, 1.05, 3.2);
  previewCamera.lookAt(0, 0.95, 0);

  const pHemi = new THREE.HemisphereLight(0xffffff, 0x334155, 0.9);
  const pDir = new THREE.DirectionalLight(0xffffff, 1.0);
  pDir.position.set(2, 4, 3);
  previewScene.add(pHemi, pDir);

  previewModel = new PlayerModel(previewScene);
  previewModel.group.visible = true;
  previewModel.group.position.set(0, 0, 0);
}

function updateSkinPreview() {
  initSkinPreview();
  if (!previewModel) return;
  const currentSkin = SKINS_CATALOG.find(function(s) { return s.id === playerModel.currentSkinId; }) || SKINS_CATALOG[0];
  previewModel.applySkin(currentSkin.id);
  if (skinPreviewName) skinPreviewName.textContent = currentSkin.icon + ' ' + currentSkin.name;
}

function cycleSkinByOffset(offset) {
  const idx = SKINS_CATALOG.findIndex(function(s) { return s.id === playerModel.currentSkinId; });
  const nextIdx = ((idx + offset) % SKINS_CATALOG.length + SKINS_CATALOG.length) % SKINS_CATALOG.length;
  const nextSkin = SKINS_CATALOG[nextIdx];
  playerModel.applySkin(nextSkin.id, hand);
  sounds.playButtonClick();
  showToast('👕 Skin equipada: ' + nextSkin.name);
  renderSkinsGrid();
}

if (skinPrevBtn) {
  skinPrevBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    cycleSkinByOffset(-1);
  });
}

if (skinNextBtn) {
  skinNextBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    cycleSkinByOffset(1);
  });
}

// Modal de Personalización de Skins / Ropa
function renderSkinsGrid() {
  updateSkinPreview();
  if (!skinGrid) return;
  skinGrid.innerHTML = '';

  SKINS_CATALOG.forEach(function(skin) {
    const card = document.createElement('div');
    const isEquipped = (playerModel.currentSkinId === skin.id);
    card.className = 'skin-card' + (isEquipped ? ' active' : '');

    const badgeClass = skin.rarity.toLowerCase();
    card.innerHTML = `
      <div class="skin-icon">${skin.icon}</div>
      <div class="skin-name">${skin.name}</div>
      <span class="skin-badge ${badgeClass}">${skin.rarity}</span>
      <div class="skin-desc">${skin.desc}</div>
      <button class="skin-equip-btn">${isEquipped ? '✓ EQUIPADA' : 'EQUIPAR'}</button>
    `;

    card.addEventListener('click', function() {
      playerModel.applySkin(skin.id, hand);
      sounds.playButtonClick();
      showToast('👕 Skin equipada: ' + skin.name);
      renderSkinsGrid();
    });

    skinGrid.appendChild(card);
  });
}

function toggleSkinModal() {
  isSkinModalOpen = !isSkinModalOpen;
  sounds.playInventoryToggle(isSkinModalOpen);

  if (isSkinModalOpen) {
    if (isInventoryOpen) toggleInventory();
    if (isSkillsOpen) toggleSkills();
    controls.unlock();
    renderSkinsGrid();
    skinModal.classList.add('open');
  } else {
    skinModal.classList.remove('open');
    if (!isModalOpen()) controls.lock();
  }
}

if (viewModeBtn) {
  viewModeBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    cycleCameraMode();
  });
}

if (skinsBtn) {
  skinsBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    toggleSkinModal();
  });
}

if (closeSkinsModalBtn) {
  closeSkinsModalBtn.addEventListener('click', function() {
    toggleSkinModal();
  });
}

if (closeInvBtn) closeInvBtn.addEventListener('click', function() { toggleInventory(); });
if (closeSkillsBtn) closeSkillsBtn.addEventListener('click', function() { toggleSkills(); });
if (skillsBtn) {
  skillsBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    toggleSkills();
  });
}

// Equipa un bloque en la ranura activa del hotbar (usado por inventario y cofres)
function equipBlockInActiveSlot(blockId) {
  var activeSlot = hotbarSlots[currentSlotIndex];
  if (!activeSlot) return;
  activeSlot.dataset.block = blockId;

  var preview  = activeSlot.querySelector('.block-preview');
  var slotName = activeSlot.querySelector('.slot-name');

  var COLORS = [
    '', '#5b8e32', '#866043', '#7a7a7a', '#6b5335', '#3c6e26',
    '#55ffff', '#100c1e', '#dc2626', '#ea580c', '#581c87', '#a855f7', '#d4a84b',
    '#6e737b', '#a47e4f', '#f472b6', '#2563eb', '#facc15', '#854d0e', '#fbbf24'
  ];
  var emoji = blockId === BLOCK.DIAMOND ? '💎'
            : blockId === BLOCK.TNT     ? '💣'
            : blockId === BLOCK.MAGMA   ? '🔥'
            : blockId === BLOCK.CRYSTAL ? '🔮'
            : blockId === BLOCK.CHERRY_LEAVES ? '🌸'
            : blockId === BLOCK.WATER   ? '💧'
            : blockId === BLOCK.GOLD    ? '🪙'
            : blockId === BLOCK.CHEST   ? '🧰'
            : blockId === BLOCK.GLOWSTONE ? '💡' : '';

  if (preview) {
    preview.style.background = COLORS[blockId] || '#555';
    preview.textContent      = emoji;
  }
  if (slotName) {
    slotName.textContent = BLOCK_NAMES[blockId] || 'Bloque';
  }

  selectedBlockType = blockId;
  hand.setHeldBlock(blockId);
  playerModel.setHeldBlock(blockId);
}

// Apertura interactiva de cofres (tecla E o clic derecho sobre un cofre cercano)
function tryOpenTargetChest(allowAlreadyOpenedMsg = true) {
  if (!currentTarget || currentTarget.type !== BLOCK.CHEST) return false;

  var chestCenter = new THREE.Vector3(currentTarget.x + 0.5, currentTarget.y + 0.5, currentTarget.z + 0.5);
  if (controls.getObject().position.distanceTo(chestCenter) > 4.5) return false;

  var res = world.openChest(currentTarget.x, currentTarget.y, currentTarget.z);
  if (res.alreadyOpened) {
    if (allowAlreadyOpenedMsg) {
      showToast('🧰 Este cofre ya fue abierto.');
    }
    return false;
  }

  sounds.playChestOpen();
  hand.swing();
  playerModel.swing();
  particles.spawnXpOrbs(currentTarget.x, currentTarget.y + 0.8, currentTarget.z, 14);

  // Animación sencilla: cubo dorado emergiendo sobre el cofre
  var lootGeo = new THREE.BoxGeometry(0.35, 0.35, 0.35);
  var lootMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  var lootMesh = new THREE.Mesh(lootGeo, lootMat);
  lootMesh.position.set(currentTarget.x + 0.5, currentTarget.y + 1.15, currentTarget.z + 0.5);
  scene.add(lootMesh);

  var animStart = performance.now();
  function animateChestReward() {
    var elapsed = (performance.now() - animStart) / 1000;
    if (elapsed >= 0.9) {
      scene.remove(lootMesh);
      lootGeo.dispose();
      lootMat.dispose();
      return;
    }
    lootMesh.position.y = currentTarget ? currentTarget.y + 1.15 + elapsed * 0.9 : lootMesh.position.y + 0.02;
    lootMesh.rotation.y += 0.18;
    requestAnimationFrame(animateChestReward);
  }
  requestAnimationFrame(animateChestReward);

  // Recompensas según rareza del cofre
  var rewardBlock = res.tier === 'LEGENDARY' ? BLOCK.DIAMOND
                  : res.tier === 'RARE' ? BLOCK.GOLD
                  : BLOCK.TNT;
  var healAmt = res.tier === 'LEGENDARY' ? 50 : res.tier === 'RARE' ? 35 : 25;
  var xpAmt   = res.tier === 'LEGENDARY' ? 250 : res.tier === 'RARE' ? 140 : 80;
  var ammoAmt = res.tier === 'LEGENDARY' ? 35 : res.tier === 'RARE' ? 22 : 14;

  playerHealth = Math.min(maxPlayerHealth, playerHealth + healAmt);
  playerHunger = Math.min(maxPlayerHunger, playerHunger + healAmt);
  updateHealthUI();
  updateHungerUI();
  skills.addXP(xpAmt);
  weapons.addAmmo(ammoAmt);
  equipBlockInActiveSlot(rewardBlock);

  var blockLabel = BLOCK_NAMES[rewardBlock] || 'Botín';
  showToast('🧰 ¡' + res.label + ' abierto! +' + healAmt + ' Salud/Hambre, +' + ammoAmt + ' Munición, +' + xpAmt + ' XP y ' + blockLabel);
  return true;
}

invItems.forEach(function(item) {
  item.addEventListener('click', function() {
    var blockId = parseInt(item.dataset.block, 10);
    equipBlockInActiveSlot(blockId);
    sounds.playSwitchSound();
    toggleInventory();
  });
});

// 21. Disparo de Armas / TNT / Combate
function fireCurrentWeapon() {
  weapons.fire(world, mobs, particles, function(hit) {
    playerModel.swing();
    if (hit.recoil) {
      triggerCameraShake(hit.recoil * 0.7, 0.08);
    }
    if (hit.hitMob) {
      showHitmarker(hit.headshot);
      if (hit.headshot) {
        showToast('🎯 ¡TIRO A LA CABEZA! (' + hit.damage + ' daño)');
      }
    }
  });
}

function triggerShoot() {
  var dir = new THREE.Vector3();
  camera.getWorldDirection(dir);
  projectiles.spawn(camera.position, dir);
  hand.swing();
  playerModel.swing();

  crosshair.style.transform = 'translate(-50%, -50%) scale(1.4)';
  setTimeout(function() {
    crosshair.style.transform = 'translate(-50%, -50%) scale(1.0)';
  }, 100);
}

function handleBlockDestroy() {
  for (var i = 0; i < mobs.mobs.length; i++) {
    var m    = mobs.mobs[i];
    var dist = controls.getObject().position.distanceTo(m.mesh.position);
    if (dist < 3.2) {
      mobs.damageMob(i, 1);
      hand.swing();
      playerModel.swing();
      return;
    }
  }

  if (!currentTarget) return;
  var x = currentTarget.x;
  var y = currentTarget.y;
  var z = currentTarget.z;
  var destroyedType = world.destroyBlock(x, y, z);

  if (destroyedType) {
    gameStats.mined++;
    hand.swing();
    playerModel.swing();
    sounds.playBreakSound();
    var particleColor = world.getColorForType(destroyedType);
    particles.spawnBlockDebris(x, y, z, particleColor);
    highlightMesh.visible = false;
    currentTarget = null;
    quests.recordProgress('mine_blocks', 1);
    skills.addXP(10);
    updateRaycasting();
  }
}

function handleBlockPlace() {
  if (!currentTarget || selectedBlockType === BLOCK.AIR) return;

  var x      = currentTarget.x;
  var y      = currentTarget.y;
  var z      = currentTarget.z;
  var normal = currentTarget.normal;

  var targetX = x + Math.round(normal.x);
  var targetY = y + Math.round(normal.y);
  var targetZ = z + Math.round(normal.z);

  var playerAABB   = physics.getPlayerAABB();
  var newBlockAABB = {
    minX: targetX, maxX: targetX + 1,
    minY: targetY, maxY: targetY + 1,
    minZ: targetZ, maxZ: targetZ + 1
  };

  if (physics.intersects(playerAABB, newBlockAABB)) return;

  var placed = world.placeBlock(targetX, targetY, targetZ, selectedBlockType);
  if (placed) {
    gameStats.placed++;
    hand.swing();
    playerModel.swing();
    sounds.playPlaceSound();
    quests.recordProgress('place_blocks', 1);
    skills.addXP(5);
    updateRaycasting();
  }
}

// 21. Eventos de Ratón con Soporte para Pulsación Continua
let isLeftMouseDown  = false; // Clic Izquierdo -> Colocar bloques
let isRightMouseDown = false; // Clic Derecho -> Romper y quitar bloques
let leftHoldTimer    = 0;
let rightHoldTimer   = 0;
const PLACE_CADENCE  = 0.22;  // Intervalo continuo de colocación (~4.5 bloques/s)
const BREAK_CADENCE  = 0.20;  // Intervalo continuo de rotura (~5 bloques/s)

window.addEventListener('mousedown', function(e) {
  if (!controls.isLocked || isModalOpen()) return;
  sounds.init();

  if (e.button === 0) {
    // CLIC IZQUIERDO: DISPARAR (Modo Armas) o COLOCAR BLOQUES (Modo Construcción)
    isLeftMouseDown = true;
    leftHoldTimer = 0;
    if (currentCombatMode === 'WEAPONS') {
      fireCurrentWeapon();
    } else {
      handleBlockPlace();
    }
  } else if (e.button === 2) {
    // CLIC DERECHO: Zoom de Francotirador en Modo Armas; Abrir Cofre o Romper Bloque en Modo Construcción
    e.preventDefault();
    if (currentCombatMode === 'WEAPONS') {
      weapons.setZoom(true);
      return;
    }
    if (tryOpenTargetChest(false)) return;
    isRightMouseDown = true;
    rightHoldTimer = 0;
    handleBlockDestroy();
  }
});

window.addEventListener('mouseup', function(e) {
  if (e.button === 0) isLeftMouseDown = false;
  if (e.button === 2) {
    isRightMouseDown = false;
    if (currentCombatMode === 'WEAPONS') {
      weapons.setZoom(false);
    }
  }
});

window.addEventListener('blur', function() {
  isLeftMouseDown = false;
  isRightMouseDown = false;
});

controls.addEventListener('unlock', function() {
  isLeftMouseDown = false;
  isRightMouseDown = false;
  Object.keys(keys).forEach(function(k) { keys[k] = false; });
});

window.addEventListener('contextmenu', function(e) { e.preventDefault(); });

if (airdropBtn) {
  airdropBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    airdrops.spawnAirdrop(controls.getObject().position);
  });
}

if (fullscreenBtn) {
  fullscreenBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(function() {});
    } else {
      document.exitFullscreen().catch(function() {});
    }
  });
}

// 22. PointerLock y Botones del Menú Principal
if (playBtn) {
  playBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    sounds.playButtonClick();
    controls.lock();
  });
}

instructions.addEventListener('click', function() {
  controls.lock();
  sounds.init();
});

if (openControlsBtn) {
  openControlsBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    toggleControls();
  });
}

if (closeControlsBtn) {
  closeControlsBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    toggleControls();
  });
}

if (openSkillsStartBtn) {
  openSkillsStartBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    sounds.playButtonClick();
    toggleSkills();
  });
}

if (respawnBtn) {
  respawnBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    sounds.playButtonClick();
    respawnPlayer();
  });
}

if (deathMenuBtn) {
  deathMenuBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    sounds.playButtonClick();
    returnToMainMenu();
  });
}

if (bossSummonBtn) {
  bossSummonBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    sounds.playButtonClick();
    summonBossEncounter();
  });
}

if (theEndContinueBtn) {
  theEndContinueBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    sounds.playButtonClick();
    closeTheEndScreen();
  });
}

if (theEndMenuBtn) {
  theEndMenuBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    sounds.playButtonClick();
    returnToMainMenu();
  });
}

let isQuestMinimized = false;
if (questHeaderBtn) {
  questHeaderBtn.addEventListener('click', function(e) {
    e.stopPropagation();
    isQuestMinimized = !isQuestMinimized;
    if (questListEl) questListEl.style.display = isQuestMinimized ? 'none' : 'block';
    if (questHudToggle) questHudToggle.textContent = isQuestMinimized ? '▲' : '▼';
    sounds.playButtonClick();
  });
}

controls.addEventListener('lock', function() {
  blocker.style.opacity = '0';
  setTimeout(function() { blocker.style.display = 'none'; }, 200);
});

controls.addEventListener('unlock', function() {
  if (!isModalOpen()) {
    blocker.style.display = 'flex';
    setTimeout(function() { blocker.style.opacity = '1'; }, 10);
  }
});

// 23. Teclado
var keys = {
  forward: false, backward: false,
  left: false,    right: false,
  jump: false,    sprint: false
};

document.addEventListener('keydown', function(event) {
  if (event.code === 'KeyE') {
    event.preventDefault();
    if (controls.isLocked && !isModalOpen() && tryOpenTargetChest(false)) {
      return;
    }
    toggleInventory();
    return;
  }
  if (event.code === 'KeyK') {
    event.preventDefault();
    toggleSkills();
    return;
  }
  if (event.code === 'KeyC') {
    event.preventDefault();
    toggleSkinModal();
    return;
  }
  if (event.code === 'KeyV' || event.code === 'F5') {
    event.preventDefault();
    cycleCameraMode();
    return;
  }
  if (isModalOpen()) return;

  switch (event.code) {
    case 'KeyW':     case 'ArrowUp':    keys.forward  = true; break;
    case 'KeyS':     case 'ArrowDown':  keys.backward = true; break;
    case 'KeyA':     case 'ArrowLeft':  keys.left     = true; break;
    case 'KeyD':     case 'ArrowRight': keys.right    = true; break;
    case 'Space':
      physics.jump();
      keys.jump = true;
      break;
    case 'ShiftLeft': case 'ShiftRight': keys.sprint = true; break;
    case 'KeyF': if (controls.isLocked) triggerShoot(); break;
    case 'KeyJ': if (controls.isLocked) summonBossEncounter(); break;
    case 'KeyO': if (controls.isLocked) quality.cycleQuality(); break;
    case 'KeyP': if (controls.isLocked) dimensions.cycleNextDimension(); break;
    case 'KeyQ': if (controls.isLocked) toggleCombatMode(); break;
    case 'KeyR':
      if (controls.isLocked && currentCombatMode === 'WEAPONS') {
        weapons.startReload();
      }
      break;
    case 'KeyT': if (controls.isLocked) airdrops.spawnAirdrop(controls.getObject().position); break;
    case 'Digit1': currentCombatMode === 'WEAPONS' ? weapons.selectWeapon(0) : selectSlot(0); break;
    case 'Digit2': currentCombatMode === 'WEAPONS' ? weapons.selectWeapon(1) : selectSlot(1); break;
    case 'Digit3': currentCombatMode === 'WEAPONS' ? weapons.selectWeapon(2) : selectSlot(2); break;
    case 'Digit4': currentCombatMode === 'WEAPONS' ? weapons.selectWeapon(3) : selectSlot(3); break;
    case 'Digit5': currentCombatMode === 'WEAPONS' ? weapons.selectWeapon(4) : selectSlot(4); break;
    case 'Digit6': selectSlot(5); break;
    case 'Digit7': selectSlot(6); break;
    case 'Digit8': selectSlot(7); break;
    case 'Digit9': selectSlot(8); break;
    case 'KeyH': if (controls.isLocked) eatFood(); break;
    case 'F3':
      event.preventDefault();
      if (hudEl) hudEl.classList.toggle('f3-debug');
      break;
  }
});

document.addEventListener('keyup', function(event) {
  switch (event.code) {
    case 'KeyW':     case 'ArrowUp':    keys.forward  = false; break;
    case 'KeyS':     case 'ArrowDown':  keys.backward = false; break;
    case 'KeyA':     case 'ArrowLeft':  keys.left     = false; break;
    case 'KeyD':     case 'ArrowRight': keys.right    = false; break;
    case 'Space':                       keys.jump     = false; break;
    case 'ShiftLeft': case 'ShiftRight': keys.sprint  = false; break;
  }
});

// 24. Bucle Principal
var clock = new THREE.Clock();
var frameCount    = 0;
var lastFpsUpdate = performance.now();
var stepSoundTimer = 0;

// Helper anti-atravesamiento de bloques para la cámara en 3ª persona
function resolveThirdPersonCameraPos(origin, target) {
  const dir = new THREE.Vector3().subVectors(target, origin);
  const maxDist = dir.length();
  if (maxDist < 0.01) return target;
  dir.normalize();
  const step = 0.18;
  for (let d = 0.35; d <= maxDist; d += step) {
    const p = origin.clone().addScaledVector(dir, d);
    if (world.isSolid(Math.floor(p.x), Math.floor(p.y), Math.floor(p.z))) {
      const safeD = Math.max(0.25, d - 0.28);
      return origin.clone().addScaledVector(dir, safeD);
    }
  }
  return target;
}

function animate() {
  requestAnimationFrame(animate);

  var delta      = Math.min(clock.getDelta(), 0.05);
  var playerPos  = controls.getObject().position;
  var isMoving   = keys.forward || keys.backward || keys.left || keys.right;
  var isSprinting = keys.sprint;

  if (controls.isLocked && !isModalOpen()) {
    // Caída al vacío (Void death)
    if (playerPos.y < -15 && !isDead) {
      takeDamage(100);
    }

    physics.update(delta, keys, controls);

    var regen = skills.getRegenPerSecond();
    if (regen > 0 && playerHealth < maxPlayerHealth) {
      playerHealth = Math.min(maxPlayerHealth, playerHealth + regen * delta);
      updateHealthUI();
    }

    if (isMoving && physics.onGround) {
      stepSoundTimer += delta;
      var stepInterval = isSprinting ? 0.32 : 0.46;
      if (stepSoundTimer >= stepInterval) {
        var blockBelow = world.getBlock(
          Math.floor(playerPos.x),
          Math.floor(playerPos.y - 1.7),
          Math.floor(playerPos.z)
        );
        var matType = 'grass';
        if (blockBelow === BLOCK.STONE || blockBelow === BLOCK.OBSIDIAN || blockBelow === BLOCK.MAGMA) {
          matType = 'stone';
        } else if (blockBelow === BLOCK.WOOD) {
          matType = 'wood';
        }
        sounds.playFootstep(matType);
        stepSoundTimer = 0;
      }
    } else {
      stepSoundTimer = 0.2;
    }

    // Interacción continua al mantener pulsado el ratón
    if (isLeftMouseDown) {
      if (currentCombatMode === 'WEAPONS') {
        if (weapons.getCurrentWeapon().mode === 'auto') {
          fireCurrentWeapon();
        }
      } else {
        leftHoldTimer += delta;
        if (leftHoldTimer >= PLACE_CADENCE) {
          leftHoldTimer = 0;
          handleBlockPlace();
        }
      }
    }
    if (isRightMouseDown) {
      rightHoldTimer += delta;
      if (rightHoldTimer >= BREAK_CADENCE) {
        rightHoldTimer = 0;
        handleBlockDestroy();
      }
    }

    // Agotamiento y Hambre en Supervivencia
    if (isMoving && isSprinting && physics.onGround) {
      hungerExhaustion += delta * 0.40;
    } else if (isMoving && physics.onGround) {
      hungerExhaustion += delta * 0.10;
    }
    if (keys.jump && !physics.onGround) {
      hungerExhaustion += delta * 0.20;
    }

    if (hungerExhaustion >= 1.0) {
      hungerExhaustion = 0;
      if (playerHunger > 0) {
        playerHunger = Math.max(0, playerHunger - 1);
        updateHungerUI();
      }
    }

    // Regeneración natural de salud si el hambre está alta (>= 90%)
    if (playerHunger >= 90 && playerHealth < maxPlayerHealth) {
      healthRegenTimer += delta;
      if (healthRegenTimer >= 3.0) {
        healthRegenTimer = 0;
        playerHealth = Math.min(maxPlayerHealth, playerHealth + 4);
        updateHealthUI();
      }
    } else {
      healthRegenTimer = 0;
    }

    // Daño por inanición si el hambre llega a 0
    if (playerHunger <= 0) {
      starvationTimer += delta;
      if (starvationTimer >= 4.0) {
        starvationTimer = 0;
        takeDamage(5);
        showToast('⚠️ ¡Estás muriendo de hambre! Pulsa [H] para comer');
      }
    } else {
      starvationTimer = 0;
    }

    updateRaycasting();
    if (posDisplay) posDisplay.textContent = 'X: ' + playerPos.x.toFixed(1) + ' | Y: ' + playerPos.y.toFixed(1) + ' | Z: ' + playerPos.z.toFixed(1);
    dimensions.update(delta, playerPos);
  }

  skyCycle.update(delta, dimensions.currentDimension);
  if (timeDisplay) timeDisplay.textContent = skyCycle.getTimeString();

  var isNight = skyCycle.time < 0.25 || skyCycle.time > 0.75;

  mobs.update(delta, playerPos, isNight, dimensions.currentDimension);
  hand.update(delta, isMoving && controls.isLocked, isSprinting);
  weapons.update(delta, isMoving && controls.isLocked, isSprinting, world, mobs, particles, function(rocketHit) {
    if (rocketHit && rocketHit.hitMob) showHitmarker(false);
    triggerCameraShake(0.32, 0.35);
  });
  projectiles.update(delta);
  particles.update(delta);
  airdrops.update(delta, playerPos);

  frameCount++;
  var now = performance.now();
  if (now - lastFpsUpdate >= 1000) {
    var currentFps = Math.round((frameCount * 1000) / (now - lastFpsUpdate));
    if (fpsDisplay) fpsDisplay.textContent = currentFps;
    quality.trackPerformance(currentFps);
    frameCount    = 0;
    lastFpsUpdate = now;
  }

  // 1. Orientación horizontal (Yaw) y vertical (Pitch)
  const cameraDir = new THREE.Vector3();
  camera.getWorldDirection(cameraDir);
  const cameraYaw = Math.atan2(cameraDir.x, cameraDir.z);
  const cameraPitch = -Math.asin(THREE.MathUtils.clamp(cameraDir.y, -1, 1));

  // 2. Actualizar modelo del jugador 3D con estado completo de animación
  playerModel.update(delta, playerPos, cameraYaw, cameraPitch, {
    isMoving: isMoving && controls.isLocked,
    isSprinting: isSprinting,
    onGround: physics.onGround,
    inWater: physics.inWater,
    velocityY: physics.velocity.y
  });

  // Renderizar vista previa 3D giratoria si el selector de skins está abierto
  if (isSkinModalOpen && previewRenderer && previewScene && previewCamera && previewModel) {
    previewModel.group.rotation.y += delta * 1.1;
    previewModel.update(delta, new THREE.Vector3(0, 1.62, 0), previewModel.group.rotation.y, 0, {
      isMoving: false,
      isSprinting: false,
      onGround: true,
      inWater: false,
      velocityY: 0
    });
    previewRenderer.render(previewScene, previewCamera);
  }

  // 3. Posicionamiento dinámico de cámara según perspectiva
  const eyePos = camera.position.clone();
  const originalRot = camera.rotation.clone();

  if (currentCameraMode === CAMERA_MODE.FIRST_PERSON) {
    playerModel.group.visible = isDead;
    hand.handGroup.visible = !isDead && currentCombatMode === 'BUILD';
    weapons.setVisible(!isDead && currentCombatMode === 'WEAPONS');
    if (currentCombatMode === 'WEAPONS') highlightMesh.visible = false;
  } else if (currentCameraMode === CAMERA_MODE.THIRD_PERSON_BACK) {
    playerModel.group.visible = true;
    hand.handGroup.visible = false;
    weapons.setVisible(false);

    const backDist = 3.2;
    const desiredTarget = eyePos.clone().sub(cameraDir.clone().multiplyScalar(backDist));
    desiredTarget.y += 0.45;
    camera.position.copy(resolveThirdPersonCameraPos(eyePos, desiredTarget));
  } else if (currentCameraMode === CAMERA_MODE.THIRD_PERSON_FRONT) {
    playerModel.group.visible = true;
    hand.handGroup.visible = false;
    weapons.setVisible(false);

    const frontDist = 2.8;
    const desiredTarget = eyePos.clone().add(cameraDir.clone().multiplyScalar(frontDist));
    desiredTarget.y += 0.2;
    camera.position.copy(resolveThirdPersonCameraPos(eyePos, desiredTarget));
    camera.lookAt(eyePos.x, eyePos.y - 0.1, eyePos.z);
  }

  // Efecto de Camera Shake aplicado solo al render (sin desplazar la posición física)
  if (cameraShakeTimer > 0) {
    cameraShakeTimer -= delta;
    camera.position.x += (Math.random() - 0.5) * cameraShakeIntensity;
    camera.position.y += (Math.random() - 0.5) * cameraShakeIntensity;
  }

  renderer.render(scene, camera);

  // Restaurar posición y rotación real para físicas y raycast continuo
  camera.position.copy(eyePos);
  camera.rotation.copy(originalRot);
}

// 25. Redimensionamiento Responsivo
window.addEventListener('resize', function() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});

// Arrancar motor
updateHealthUI();
updateHungerUI();
animate();
