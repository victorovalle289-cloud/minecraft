import * as THREE from 'three';
import {
  grassTopTexture,
  dirtTexture,
  stoneTexture,
  woodSideTexture,
  leavesTexture,
  diamondTexture,
  obsidianTexture,
  tntSideTexture,
  magmaTexture,
  netherrackTexture,
  crystalTexture,
  sandTexture,
  stoneBrickTexture,
  planksTexture,
  cherryLeavesTexture,
  waterTexture,
  goldTexture,
  chestFrontTexture,
  glowstoneTexture
} from './textures.js';
import { BLOCK } from './world.js';

/**
 * CATÁLOGO DE SKINS Y ROPA DE MINECRAFT
 * Modelos y paletas auténticas con distintos niveles de rareza
 */
export const SKINS_CATALOG = [
  {
    id: 'steve',
    name: 'Steve Clásico',
    category: 'Clásico',
    rarity: 'COMÚN',
    desc: 'El explorador original de Minecraft con su clásica camiseta cian y pantalones azules.',
    icon: '👕',
    colors: {
      skin: 0xc68b59,
      hair: 0x4a2e18,
      eyes: 0x2563eb,
      shirt: 0x00a8a8,
      sleeves: 0x00a8a8,
      pants: 0x283593,
      shoes: 0x374151,
      cape: null
    }
  },
  {
    id: 'alex',
    name: 'Alex Aventurera',
    category: 'Clásico',
    rarity: 'COMÚN',
    desc: 'Aventurera ágil con túnica verde bosque, botas de cuero y cabello pelirrojo.',
    icon: '🏹',
    colors: {
      skin: 0xe0a96d,
      hair: 0xb45309,
      eyes: 0x16a34a,
      shirt: 0x4d7c0f,
      sleeves: 0x4d7c0f,
      pants: 0x78350f,
      shoes: 0x451a03,
      cape: null
    }
  },
  {
    id: 'diamond_knight',
    name: 'Caballero de Diamante',
    category: 'Armadura',
    rarity: 'ÉPICO',
    desc: 'Armadura completa forjada con diamantes puros y destello reflectante.',
    icon: '💎',
    colors: {
      skin: 0xc68b59,
      hair: 0x06b6d4,
      eyes: 0x55ffff,
      shirt: 0x06b6d4,
      sleeves: 0x22d3ee,
      pants: 0x0284c7,
      shoes: 0x0891b2,
      cape: 0x0891b2,
      emissive: 0x003333
    }
  },
  {
    id: 'netherite_warrior',
    name: 'Guerrero de Netherite',
    category: 'Endgame',
    rarity: 'LEGENDARIO',
    desc: 'Aleación indestructible de Netherite con ribetes de oro ancestral y ojos ígneos.',
    icon: '🔥',
    colors: {
      skin: 0x332211,
      hair: 0x1c1917,
      eyes: 0xf97316,
      shirt: 0x262626,
      sleeves: 0x444444,
      pants: 0x171717,
      shoes: 0x0a0a0a,
      cape: 0xca8a04,
      emissive: 0x3b1a04
    }
  },
  {
    id: 'ender_lord',
    name: 'Señor del End',
    category: 'Místico',
    rarity: 'LEGENDARIO',
    desc: 'Túnica de obsidiana cósmica, capa amatista y mirada del Dragón del Fin.',
    icon: '🌌',
    colors: {
      skin: 0x170f2b,
      hair: 0x3b0764,
      eyes: 0xe879f9,
      shirt: 0x581c87,
      sleeves: 0x7e22ce,
      pants: 0x240942,
      shoes: 0x150329,
      cape: 0xa855f7,
      emissive: 0x2e0854
    }
  },
  {
    id: 'golden_paladin',
    name: 'Paladín de Oro y Esmeralda',
    category: 'Armadura',
    rarity: 'ÉPICO',
    desc: 'Armadura resplandeciente de oro pulido adornada con gemas de esmeralda viva.',
    icon: '👑',
    colors: {
      skin: 0xd4a373,
      hair: 0xeab308,
      eyes: 0x10b981,
      shirt: 0xfacc15,
      sleeves: 0xeab308,
      pants: 0xca8a04,
      shoes: 0x854d0e,
      cape: 0x10b981,
      emissive: 0x282002
    }
  }
];

/**
 * CLASE PLAYER MODEL
 * Genera el cuerpo humanoide tridimensional clásico de Minecraft:
 * Cabeza (con ojos, pelo y boca), torso, dos brazos con articulación y dos piernas.
 */
export class PlayerModel {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'player-3d-model';
    this.group.visible = false; // Oculto en 1ª persona

    this.currentSkinId = localStorage.getItem('mc_selected_skin') || 'steve';
    this.walkCycle = 0;
    this.isSwinging = false;
    this.swingProgress = 0;
    this.isDead = false;
    this.heldMaterialCache = new Map();

    this.createModel();
    this.applySkin(this.currentSkinId);
    this.scene.add(this.group);
  }

  createModel() {
    // 1. Cabeza (0.5 x 0.5 x 0.5) — altura total del personaje ~1.9m con pies en y=0
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.65, 0);

    const headGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    this.headMat = new THREE.MeshLambertMaterial({ color: 0xc68b59 });
    this.headMesh = new THREE.Mesh(headGeo, this.headMat);
    this.headMesh.castShadow = true;
    this.headGroup.add(this.headMesh);

    // Cabello / Casco
    const hairGeo = new THREE.BoxGeometry(0.52, 0.22, 0.52);
    this.hairMat = new THREE.MeshLambertMaterial({ color: 0x4a2e18 });
    this.hairMesh = new THREE.Mesh(hairGeo, this.hairMat);
    this.hairMesh.position.set(0, 0.16, 0);
    this.headGroup.add(this.hairMesh);

    // Ojos (Pixel art)
    const eyeGeo = new THREE.BoxGeometry(0.1, 0.06, 0.03);
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0x2563eb });
    this.eyeL = new THREE.Mesh(eyeGeo, this.eyeMat);
    this.eyeL.position.set(-0.13, 0.03, 0.26);
    this.headGroup.add(this.eyeL);

    this.eyeR = new THREE.Mesh(eyeGeo, this.eyeMat);
    this.eyeR.position.set(0.13, 0.03, 0.26);
    this.headGroup.add(this.eyeR);

    // Nariz / Boca
    const mouthGeo = new THREE.BoxGeometry(0.12, 0.04, 0.02);
    const mouthMat = new THREE.MeshBasicMaterial({ color: 0x824424 });
    const mouth = new THREE.Mesh(mouthGeo, mouthMat);
    mouth.position.set(0, -0.12, 0.26);
    this.headGroup.add(mouth);

    this.group.add(this.headGroup);

    // 2. Torso (0.5 x 0.72 x 0.25)
    const torsoGeo = new THREE.BoxGeometry(0.5, 0.72, 0.25);
    this.torsoMat = new THREE.MeshLambertMaterial({ color: 0x00a8a8 });
    this.torsoMesh = new THREE.Mesh(torsoGeo, this.torsoMat);
    this.torsoMesh.position.set(0, 1.04, 0);
    this.torsoMesh.castShadow = true;
    this.group.add(this.torsoMesh);

    // Capa (Para skins místicas o de armadura)
    const capeGeo = new THREE.BoxGeometry(0.44, 0.82, 0.03);
    this.capeMat = new THREE.MeshLambertMaterial({ color: 0x7e22ce, visible: false });
    this.capeMesh = new THREE.Mesh(capeGeo, this.capeMat);
    this.capeMesh.position.set(0, 0.93, -0.16);
    this.capeMesh.rotation.x = 0.08;
    this.group.add(this.capeMesh);

    // 3. Brazo Izquierdo con articulación en el hombro
    this.armLGroup = new THREE.Group();
    this.armLGroup.position.set(-0.36, 1.33, 0);

    const armGeo = new THREE.BoxGeometry(0.2, 0.7, 0.2);
    this.armLMat = new THREE.MeshLambertMaterial({ color: 0x00a8a8 });
    this.armLMesh = new THREE.Mesh(armGeo, this.armLMat);
    this.armLMesh.position.set(0, -0.32, 0);
    this.armLMesh.castShadow = true;
    this.armLGroup.add(this.armLMesh);
    this.group.add(this.armLGroup);

    // 4. Brazo Derecho con articulación en el hombro
    this.armRGroup = new THREE.Group();
    this.armRGroup.position.set(0.36, 1.33, 0);

    this.armRMat = new THREE.MeshLambertMaterial({ color: 0x00a8a8 });
    this.armRMesh = new THREE.Mesh(armGeo, this.armRMat);
    this.armRMesh.position.set(0, -0.32, 0);
    this.armRMesh.castShadow = true;
    this.armRGroup.add(this.armRMesh);

    // Bloque u objeto sostenido en la mano derecha
    const itemGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    const initHeldMat = new THREE.MeshLambertMaterial({ map: grassTopTexture });
    this.heldMaterialCache.set(BLOCK.GRASS, initHeldMat);
    this.heldItemMesh = new THREE.Mesh(itemGeo, initHeldMat);
    this.heldItemMesh.position.set(0, -0.65, 0.16);
    this.armRGroup.add(this.heldItemMesh);

    this.group.add(this.armRGroup);

    // 5. Pierna Izquierda + Bota con articulación en la cadera (base exacta en y=0)
    this.legLGroup = new THREE.Group();
    this.legLGroup.position.set(-0.13, 0.68, 0);

    const legGeo = new THREE.BoxGeometry(0.22, 0.56, 0.22);
    this.legLMat = new THREE.MeshLambertMaterial({ color: 0x283593 });
    this.legLMesh = new THREE.Mesh(legGeo, this.legLMat);
    this.legLMesh.position.set(0, -0.28, 0);
    this.legLMesh.castShadow = true;
    this.legLGroup.add(this.legLMesh);

    const shoeGeo = new THREE.BoxGeometry(0.23, 0.14, 0.24);
    this.shoeLMat = new THREE.MeshLambertMaterial({ color: 0x374151 });
    this.shoeLMesh = new THREE.Mesh(shoeGeo, this.shoeLMat);
    this.shoeLMesh.position.set(0, -0.61, 0.01);
    this.shoeLMesh.castShadow = true;
    this.legLGroup.add(this.shoeLMesh);
    this.group.add(this.legLGroup);

    // 6. Pierna Derecha + Bota con articulación en la cadera
    this.legRGroup = new THREE.Group();
    this.legRGroup.position.set(0.13, 0.68, 0);

    this.legRMat = new THREE.MeshLambertMaterial({ color: 0x283593 });
    this.legRMesh = new THREE.Mesh(legGeo, this.legRMat);
    this.legRMesh.position.set(0, -0.28, 0);
    this.legRMesh.castShadow = true;
    this.legRGroup.add(this.legRMesh);

    this.shoeRMat = new THREE.MeshLambertMaterial({ color: 0x374151 });
    this.shoeRMesh = new THREE.Mesh(shoeGeo, this.shoeRMat);
    this.shoeRMesh.position.set(0, -0.61, 0.01);
    this.shoeRMesh.castShadow = true;
    this.legRGroup.add(this.shoeRMesh);
    this.group.add(this.legRGroup);
  }

  // Aplica una skin seleccionada al personaje y sincroniza el brazo en 1ª persona
  applySkin(skinId, playerHand = null) {
    const skin = SKINS_CATALOG.find(s => s.id === skinId) || SKINS_CATALOG[0];
    this.currentSkinId = skin.id;
    localStorage.setItem('mc_selected_skin', skin.id);

    const c = skin.colors;
    const emissive = c.emissive || 0x000000;

    this.headMat.color.setHex(c.skin);
    this.hairMat.color.setHex(c.hair);
    this.eyeMat.color.setHex(c.eyes);

    this.torsoMat.color.setHex(c.shirt);
    this.torsoMat.emissive.setHex(emissive);

    this.armLMat.color.setHex(c.sleeves);
    this.armLMat.emissive.setHex(emissive);

    this.armRMat.color.setHex(c.sleeves);
    this.armRMat.emissive.setHex(emissive);

    this.legLMat.color.setHex(c.pants);
    this.legRMat.color.setHex(c.pants);
    this.shoeLMat.color.setHex(c.shoes);
    this.shoeRMat.color.setHex(c.shoes);

    if (c.cape) {
      this.capeMat.color.setHex(c.cape);
      this.capeMat.visible = true;
    } else {
      this.capeMat.visible = false;
    }

    // Sincronizar el color del brazo en primera persona
    if (playerHand && playerHand.armMesh) {
      playerHand.armMesh.material.color.setHex(c.skin);
    }
  }

  // Actualiza el bloque sostenido en tercera persona
  setHeldBlock(blockType) {
    let texture = grassTopTexture;
    let emissive = 0x000000;

    switch (blockType) {
      case BLOCK.GRASS: texture = grassTopTexture; break;
      case BLOCK.DIRT: texture = dirtTexture; break;
      case BLOCK.STONE: texture = stoneTexture; break;
      case BLOCK.WOOD: texture = woodSideTexture; break;
      case BLOCK.LEAVES: texture = leavesTexture; break;
      case BLOCK.DIAMOND: texture = diamondTexture; emissive = 0x003333; break;
      case BLOCK.OBSIDIAN: texture = obsidianTexture; break;
      case BLOCK.TNT: case 99: texture = tntSideTexture; break;
      case BLOCK.MAGMA: texture = magmaTexture; emissive = 0xef4444; break;
      case BLOCK.NETHERRACK: texture = netherrackTexture; break;
      case BLOCK.CRYSTAL: texture = crystalTexture; emissive = 0x9333ea; break;
      case BLOCK.SAND: texture = sandTexture; break;
      case BLOCK.STONE_BRICK: texture = stoneBrickTexture; break;
      case BLOCK.PLANKS: texture = planksTexture; break;
      case BLOCK.CHERRY_LEAVES: texture = cherryLeavesTexture; break;
      case BLOCK.WATER: texture = waterTexture; break;
      case BLOCK.GOLD: texture = goldTexture; break;
      case BLOCK.CHEST: texture = chestFrontTexture; break;
      case BLOCK.GLOWSTONE: texture = glowstoneTexture; emissive = 0xfbbf24; break;
      default: texture = grassTopTexture;
    }

    if (!this.heldMaterialCache.has(blockType)) {
      this.heldMaterialCache.set(blockType, new THREE.MeshLambertMaterial({
        map: texture,
        emissive: new THREE.Color(emissive)
      }));
    }
    this.heldItemMesh.material = this.heldMaterialCache.get(blockType);
  }

  // Reinicia por completo la rotación, escala y extremidades del modelo (al reaparecer)
  reset() {
    this.isDead = false;
    this.isSwinging = false;
    this.swingProgress = 0;
    this.walkCycle = 0;

    this.group.rotation.set(0, 0, 0);
    this.group.scale.set(1, 1, 1);
    this.headGroup.rotation.set(0, 0, 0);
    this.armLGroup.rotation.set(0, 0, 0);
    this.armRGroup.rotation.set(0, 0, 0);
    this.legLGroup.rotation.set(0, 0, 0);
    this.legRGroup.rotation.set(0, 0, 0);
    this.capeMesh.rotation.set(0.08, 0, 0);
  }

  // Activa o desactiva la pose de muerte (tumbado lateralmente)
  setDead(dead) {
    this.isDead = dead;
    if (!dead) {
      this.reset();
    }
  }

  // Activa la animación de golpe/minado/disparo
  swing() {
    this.isSwinging = true;
    this.swingProgress = 0;
  }

  // Bucle de animación procedural completo (idle, caminar, correr, saltar, caer, nadar, atacar, morir)
  update(delta, playerPos, cameraYaw, cameraPitch, state = {}) {
    const isMoving = Boolean(state.isMoving);
    const isSprinting = Boolean(state.isSprinting);
    const onGround = state.onGround !== undefined ? state.onGround : true;
    const inWater = Boolean(state.inWater);
    const velocityY = state.velocityY || 0;

    // 1. Posicionar la base del personaje en el suelo
    this.group.position.set(playerPos.x, playerPos.y - 1.62, playerPos.z);

    if (this.isDead) {
      this.group.rotation.set(0, cameraYaw, Math.PI / 2);
      this.group.position.y = playerPos.y - 1.35;
      return;
    }

    // Restablecer inclinación base antes de aplicar animación actual
    this.group.rotation.z = 0;
    this.group.rotation.y = cameraYaw;
    this.headGroup.rotation.x = cameraPitch;
    this.armLGroup.rotation.z = 0;

    if (inWater) {
      // Animación de natación: cuerpo inclinado hacia adelante y brazada continua
      this.group.rotation.x = 0.55;
      this.walkCycle += delta * (isMoving ? 10 : 4);
      const swimArm = Math.sin(this.walkCycle) * 0.9;
      const swimLeg = Math.cos(this.walkCycle * 1.2) * 0.5;
      this.armLGroup.rotation.x = -1.2 + swimArm;
      if (!this.isSwinging) this.armRGroup.rotation.x = -1.2 - swimArm;
      this.legLGroup.rotation.x = swimLeg;
      this.legRGroup.rotation.x = -swimLeg;
    } else if (!onGround) {
      // Animación de salto / caída en el aire
      this.group.rotation.x = isSprinting ? 0.12 : 0;
      const isRising = velocityY > 0;
      this.legLGroup.rotation.x = isRising ? -0.45 : 0.25;
      this.legRGroup.rotation.x = isRising ? 0.35 : -0.2;
      this.armLGroup.rotation.x = isRising ? -0.9 : -0.35;
      this.armLGroup.rotation.z = -0.22;
      if (!this.isSwinging) {
        this.armRGroup.rotation.x = isRising ? -0.9 : -0.35;
        this.armRGroup.rotation.z = 0.22;
      }
      if (this.capeMat.visible) {
        this.capeMesh.rotation.x = 0.45;
      }
    } else if (isMoving) {
      // Animación de caminar o correr (más rápido e inclinado al correr)
      const speed = isSprinting ? 14 : 9;
      this.group.rotation.x = isSprinting ? 0.14 : 0.03;
      this.walkCycle += delta * speed;

      const amp = isSprinting ? 0.85 : 0.62;
      const legAngle = Math.sin(this.walkCycle) * amp;
      this.legLGroup.rotation.x = legAngle;
      this.legRGroup.rotation.x = -legAngle;

      this.armLGroup.rotation.x = -legAngle * 0.75;
      if (!this.isSwinging) {
        this.armRGroup.rotation.x = legAngle * 0.75;
        this.armRGroup.rotation.z = 0;
      }

      if (this.capeMat.visible) {
        this.capeMesh.rotation.x = (isSprinting ? 0.35 : 0.18) + Math.abs(Math.sin(this.walkCycle)) * 0.35;
      }
    } else {
      // Reposo suave (idle con respiración)
      this.group.rotation.x = 0;
      this.walkCycle += delta * 1.5;
      const breath = Math.sin(this.walkCycle) * 0.035;

      this.legLGroup.rotation.x = 0;
      this.legRGroup.rotation.x = 0;
      this.armLGroup.rotation.x = breath;
      this.armLGroup.rotation.z = -0.04;
      if (!this.isSwinging) {
        this.armRGroup.rotation.x = -breath;
        this.armRGroup.rotation.z = 0.04;
      }
      if (this.capeMat.visible) {
        this.capeMesh.rotation.x = 0.08 + breath * 0.5;
      }
    }

    // Animación de Ataque / Minado del brazo derecho
    if (this.isSwinging) {
      this.swingProgress += delta / 0.22;
      const swingPhase = Math.sin(this.swingProgress * Math.PI);
      this.armRGroup.rotation.x = -1.2 + (swingPhase * 0.9);
      this.armRGroup.rotation.z = -0.3 + (swingPhase * 0.4);

      if (this.swingProgress >= 1.0) {
        this.isSwinging = false;
        this.swingProgress = 0;
        this.armRGroup.rotation.z = 0;
      }
    }
  }
}
