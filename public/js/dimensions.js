import * as THREE from 'three';
import { sounds } from './audio.js';

/**
 * SISTEMA DE PORTALES ANIMADOS Y MULTIDIMENSIONES
 * - Portal con vórtice energético animado y partículas cuánticas orbitantes.
 * - Alterna fluidamente entre 3 dimensiones:
 *   1. OVERWORLD (Llanuras verdes, árboles y cielo diurno)
 *   2. VOLCANIC (Dimensión del Nether con magma y baja gravedad)
 *   3. CRYSTAL_ISLES (Islas flotantes de amatista sobre el vacío con gravedad lunar)
 */

export class DimensionManager {
  constructor(scene, world, physics, dayNightCycle, onDimensionChange) {
    this.scene = scene;
    this.world = world;
    this.physics = physics;
    this.dayNightCycle = dayNightCycle;
    this.onDimensionChange = onDimensionChange;

    this.dimensionsList = ['OVERWORLD', 'SKY_ISLANDS', 'VOLCANIC', 'CRYSTAL_ISLES', 'DESERT'];
    this.currentIndex = 0;
    this.currentDimension = 'OVERWORLD';

    this.portalGroup = new THREE.Group();
    this.scene.add(this.portalGroup);

    this.portalCoords = { x: 10, z: 10 };
    this.teleportCooldown = 0;

    this.createAnimatedPortal();
  }

  createAnimatedPortal() {
    while (this.portalGroup.children.length > 0) {
      const obj = this.portalGroup.children[0];
      this.portalGroup.remove(obj);
      if (obj.geometry) obj.geometry.dispose();
    }

    const px = this.portalCoords.x;
    const pz = this.portalCoords.z;
    const py = this.world.getSurfaceY(px, pz, 35) + 1;
    this.portalY = py;

    // 1. Marco de Obsidiana (4x5)
    const obsGeo = new THREE.BoxGeometry(1, 1, 1);
    const obsMat = new THREE.MeshLambertMaterial({ color: 0x100c1e });

    const framePositions = [
      { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 },
      { x: 0, y: 1 }, { x: 3, y: 1 },
      { x: 0, y: 2 }, { x: 3, y: 2 },
      { x: 0, y: 3 }, { x: 3, y: 3 },
      { x: 0, y: 4 }, { x: 1, y: 4 }, { x: 2, y: 4 }, { x: 3, y: 4 }
    ];

    framePositions.forEach((pos) => {
      const block = new THREE.Mesh(obsGeo, obsMat);
      block.position.set(px + pos.x - 1.5, py + pos.y, pz);
      block.frustumCulled = false;
      this.portalGroup.add(block);
    });

    // 2. Vórtice etéreo con pulso de energía
    const vortexGeo = new THREE.PlaneGeometry(2.0, 3.0);
    this.vortexMat = new THREE.MeshBasicMaterial({
      color: 0x9333ea,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide
    });
    this.vortexMesh = new THREE.Mesh(vortexGeo, this.vortexMat);
    this.vortexMesh.position.set(px, py + 2.0, pz);
    this.vortexMesh.frustumCulled = false;
    this.portalGroup.add(this.vortexMesh);

    // 3. Anillos de energía cuántica rotatorios
    const ringGeo = new THREE.TorusGeometry(1.2, 0.06, 8, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true });
    this.ringMesh1 = new THREE.Mesh(ringGeo, ringMat);
    this.ringMesh1.position.set(px, py + 2.0, pz);
    this.ringMesh1.frustumCulled = false;
    this.portalGroup.add(this.ringMesh1);

    this.ringMesh2 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xf43f5e, wireframe: true }));
    this.ringMesh2.position.set(px, py + 2.0, pz);
    this.ringMesh2.scale.set(0.75, 0.75, 0.75);
    this.ringMesh2.frustumCulled = false;
    this.portalGroup.add(this.ringMesh2);

    // 4. Luz puntual del portal
    this.portalLight = new THREE.PointLight(0xa855f7, 3.0, 16);
    this.portalLight.position.set(px, py + 2.0, pz);
    this.portalGroup.add(this.portalLight);

    // 5. Partículas espirales orbitando el vórtice
    const particleCount = 60;
    const partGeo = new THREE.BufferGeometry();
    const posArray = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2;
      const r = 0.8 + Math.random() * 0.6;
      posArray[i * 3] = px + Math.cos(angle) * r;
      posArray[i * 3 + 1] = py + 2.0 + (Math.random() - 0.5) * 2.2;
      posArray[i * 3 + 2] = pz + (Math.random() - 0.5) * 0.4;
    }
    partGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    this.particlesMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.18,
      transparent: true,
      opacity: 0.9
    });
    this.particles = new THREE.Points(partGeo, this.particlesMat);
    this.particles.frustumCulled = false;
    this.portalGroup.add(this.particles);
  }

  checkPlayerIntersection(playerPos) {
    if (this.teleportCooldown > 0) return;

    const px = this.portalCoords.x;
    const pz = this.portalCoords.z;
    const py = this.portalY;

    const dx = Math.abs(playerPos.x - px);
    const dy = Math.abs((playerPos.y - 0.9) - (py + 2.0));
    const dz = Math.abs(playerPos.z - pz);

    if (dx < 1.2 && dy < 1.7 && dz < 0.9) {
      this.cycleNextDimension();
    }
  }

  cycleNextDimension() {
    this.teleportCooldown = 4.5;
    sounds.playPortalWarp();

    const overlay = document.getElementById('portal-overlay');
    if (overlay) {
      overlay.classList.add('warp');
      setTimeout(() => overlay.classList.remove('warp'), 1300);
    }

    // Avanzar a la siguiente dimensión cíclicamente
    this.currentIndex = (this.currentIndex + 1) % this.dimensionsList.length;
    this.currentDimension = this.dimensionsList[this.currentIndex];

    if (this.currentDimension === 'SKY_ISLANDS') {
      // DIMENSIÓN 2: ISLAS FLOTANTES Y CIUDADES EN EL CIELO
      this.portalCoords = { x: -12, z: 8 };
      this.world.generateSkyIsles();
      this.physics.GRAVITY = 24.0;
      this.physics.JUMP_FORCE = 11.8;

      const skyColor = new THREE.Color(0x60a5fa);
      this.scene.fog = new THREE.Fog(new THREE.Color(0x93c5fd), 75, 290);
      this.scene.background = skyColor;

      this.vortexMat.color.setHex(0x38bdf8);
      this.portalLight.color.setHex(0xf472b6);

      this.createAnimatedPortal();
      this.physics.player.position.set(0.5, 16.5, 4.5);

      if (this.onDimensionChange) {
        this.onDimensionChange({
          dimension: 'SKY_ISLANDS',
          displayName: 'ISLAS DEL CIELO',
          gravityText: '24 m/s² (Brisa Aérea)',
          badgeColor: 'linear-gradient(135deg, #38bdf8, #ec4899)',
          message: '🏰 ¡Bienvenido a las Islas Flotantes! Explora el Castillo, el Pueblo, la Cascada y las Ruinas.'
        });
      }
    } else if (this.currentDimension === 'VOLCANIC') {
      // DIMENSIÓN 3: NETHER VOLCÁNICO
      this.portalCoords = { x: 10, z: 10 };
      this.world.generateVolcanic();
      this.physics.GRAVITY = 18.0;
      this.physics.JUMP_FORCE = 12.0;

      this.scene.fog = new THREE.Fog(new THREE.Color(0x3b0764), 50, 220);
      this.scene.background = new THREE.Color(0x1a052e);

      this.vortexMat.color.setHex(0xef4444);
      this.portalLight.color.setHex(0xf97316);

      this.createAnimatedPortal();
      this.physics.player.position.set(this.portalCoords.x, this.portalY + 1.8, this.portalCoords.z + 2.8);

      if (this.onDimensionChange) {
        this.onDimensionChange({
          dimension: 'VOLCANIC',
          displayName: 'NETHER VOLCÁNICO',
          gravityText: '18 m/s² (Baja Gravedad)',
          badgeColor: 'linear-gradient(135deg, #7e22ce, #dc2626)',
          message: '🔥 ¡Teletransportado a la Dimensión Volcánica! Pozas de magma y baja gravedad.'
        });
      }
    } else if (this.currentDimension === 'CRYSTAL_ISLES') {
      // DIMENSIÓN 4: ISLAS FLOTANTES DE CRISTAL
      this.portalCoords = { x: 4, z: 4 };
      this.world.generateCrystalIsles();
      this.physics.GRAVITY = 12.0; // Gravedad lunar ultra-ligera
      this.physics.JUMP_FORCE = 13.5;

      this.scene.fog = new THREE.Fog(new THREE.Color(0x0f172a), 60, 260);
      this.scene.background = new THREE.Color(0x0a0f1d);

      this.vortexMat.color.setHex(0x38bdf8);
      this.portalLight.color.setHex(0x06b6d4);

      this.createAnimatedPortal();
      this.physics.player.position.set(0, 12.5, 2.5);

      if (this.onDimensionChange) {
        this.onDimensionChange({
          dimension: 'CRYSTAL_ISLES',
          displayName: 'ISLAS DE CRISTAL',
          gravityText: '12 m/s² (Gravedad Lunar)',
          badgeColor: 'linear-gradient(135deg, #9333ea, #38bdf8)',
          message: '💎 ¡Has llegado a las Islas Flotantes de Cristal! Suspendidas sobre el vacío cósmico.'
        });
      }
    } else if (this.currentDimension === 'DESERT') {
      // DIMENSIÓN 5: PÁRAMO DEL DESIERTO
      this.portalCoords = { x: 14, z: 14 };
      this.world.generateDesert();
      this.physics.GRAVITY = 32.0;
      this.physics.JUMP_FORCE = 10.5;

      const desertSky = new THREE.Color(0xfcd34d);
      this.scene.fog = new THREE.Fog(new THREE.Color(0xfde68a), 70, 250);
      this.scene.background = desertSky;

      this.vortexMat.color.setHex(0xf59e0b);
      this.portalLight.color.setHex(0xfbbf24);

      this.createAnimatedPortal();
      this.physics.player.position.set(14, this.world.getSurfaceY(14, 17, 25) + 2.0, 17);

      if (this.onDimensionChange) {
        this.onDimensionChange({
          dimension: 'DESERT',
          displayName: 'DESIERTO ANTIGUO',
          gravityText: '32 m/s² (Estándar)',
          badgeColor: 'linear-gradient(135deg, #d97706, #b45309)',
          message: '🏜️ ¡Has llegado al Desierto Antiguo! Escala la Gran Pirámide en busca del cofre oculto.'
        });
      }
    } else {
      // DIMENSIÓN 1: OVERWORLD
      this.portalCoords = { x: 10, z: 10 };
      this.world.generateOverworld();
      this.physics.GRAVITY = 32.0;
      this.physics.JUMP_FORCE = 10.5;

      const overworldSky = new THREE.Color(0x7ec0ee);
      this.scene.fog = new THREE.Fog(overworldSky, 85, 280);
      this.scene.background = overworldSky;

      this.vortexMat.color.setHex(0x9333ea);
      this.portalLight.color.setHex(0xa855f7);

      this.createAnimatedPortal();
      this.physics.player.position.set(this.portalCoords.x, this.portalY + 1.8, this.portalCoords.z + 2.8);

      if (this.onDimensionChange) {
        this.onDimensionChange({
          dimension: 'OVERWORLD',
          displayName: 'OVERWORLD',
          gravityText: '32 m/s² (Estándar)',
          badgeColor: 'linear-gradient(135deg, #0284c7, #2563eb)',
          message: '🌲 De regreso al Overworld. Césped templado y gravedad terrestre.'
        });
      }
    }
  }

  update(delta, playerPos) {
    if (this.teleportCooldown > 0) {
      this.teleportCooldown -= delta;
    }

    // Animación de rotación de anillos cuánticos
    if (this.ringMesh1 && this.ringMesh2) {
      this.ringMesh1.rotation.z += delta * 2.2;
      this.ringMesh1.rotation.x += delta * 1.5;
      this.ringMesh2.rotation.z -= delta * 3.0;
      this.ringMesh2.rotation.y += delta * 1.8;
    }

    // Animación del vórtice
    if (this.vortexMesh) {
      const pulse = 0.75 + Math.sin(performance.now() * 0.006) * 0.2;
      this.vortexMat.opacity = pulse;
    }

    // Rotación de partículas en espiral
    if (this.particles) {
      this.particles.rotation.y += delta * 1.6;
    }

    this.checkPlayerIntersection(playerPos);
  }
}
