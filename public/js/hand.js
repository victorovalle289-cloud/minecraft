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
 * MODELO DEL BRAZO DEL JUGADOR EN PRIMERA PERSONA
 * Renderiza el brazo y el bloque/arma sostenida con animaciones de golpe,
 * retroceso balístico y balanceo dinámico al caminar.
 */

export class PlayerHand {
  constructor(camera) {
    this.camera = camera;

    this.handGroup = new THREE.Group();
    this.camera.add(this.handGroup);

    // Brazo del jugador
    const armGeo = new THREE.BoxGeometry(0.14, 0.45, 0.14);
    const armMat = new THREE.MeshLambertMaterial({ color: 0xdca67e });
    this.armMesh = new THREE.Mesh(armGeo, armMat);
    this.armMesh.position.set(0, 0, 0);
    this.handGroup.add(this.armMesh);

    // Caché de materiales por tipo de bloque para evitar fugas de memoria
    this.blockMaterialCache = new Map();

    // Bloque sostenido
    this.heldBlockGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);
    const initialMat = new THREE.MeshLambertMaterial({ map: grassTopTexture });
    this.blockMaterialCache.set(BLOCK.GRASS, initialMat);
    this.heldBlockMesh = new THREE.Mesh(this.heldBlockGeo, initialMat);
    this.heldBlockMesh.position.set(-0.06, 0.18, -0.06);
    this.handGroup.add(this.heldBlockMesh);

    this.restPosition = new THREE.Vector3(0.36, -0.28, -0.52);
    this.restRotation = new THREE.Euler(-0.35, -0.25, 0.1);

    this.handGroup.position.copy(this.restPosition);
    this.handGroup.rotation.copy(this.restRotation);

    this.isSwinging = false;
    this.swingProgress = 0;
    this.swingDuration = 0.22;
    this.bobTimer = 0;
  }

  // Reinicia la posición y animación de la mano al reaparecer
  reset() {
    this.isSwinging = false;
    this.swingProgress = 0;
    this.bobTimer = 0;
    this.handGroup.position.copy(this.restPosition);
    this.handGroup.rotation.copy(this.restRotation);
  }

  setHeldBlock(type) {
    let texture = grassTopTexture;
    let emissive = 0x000000;

    switch (type) {
      case BLOCK.GRASS:
        texture = grassTopTexture;
        break;
      case BLOCK.DIRT:
        texture = dirtTexture;
        break;
      case BLOCK.STONE:
        texture = stoneTexture;
        break;
      case BLOCK.WOOD:
        texture = woodSideTexture;
        break;
      case BLOCK.LEAVES:
        texture = leavesTexture;
        break;
      case BLOCK.DIAMOND:
        texture = diamondTexture;
        emissive = 0x003333;
        break;
      case BLOCK.OBSIDIAN:
        texture = obsidianTexture;
        break;
      case BLOCK.TNT:
      case 99:
        texture = tntSideTexture;
        break;
      case BLOCK.MAGMA:
        texture = magmaTexture;
        emissive = 0xef4444;
        break;
      case BLOCK.NETHERRACK:
        texture = netherrackTexture;
        break;
      case BLOCK.CRYSTAL:
        texture = crystalTexture;
        emissive = 0x9333ea;
        break;
      case BLOCK.SAND:
        texture = sandTexture;
        break;
      case BLOCK.STONE_BRICK:
        texture = stoneBrickTexture;
        break;
      case BLOCK.PLANKS:
        texture = planksTexture;
        break;
      case BLOCK.CHERRY_LEAVES:
        texture = cherryLeavesTexture;
        break;
      case BLOCK.WATER:
        texture = waterTexture;
        break;
      case BLOCK.GOLD:
        texture = goldTexture;
        emissive = 0x422006;
        break;
      case BLOCK.CHEST:
        texture = chestFrontTexture;
        break;
      case BLOCK.GLOWSTONE:
        texture = glowstoneTexture;
        emissive = 0xfbbf24;
        break;
      default:
        texture = grassTopTexture;
    }

    if (!this.blockMaterialCache.has(type)) {
      this.blockMaterialCache.set(type, new THREE.MeshLambertMaterial({
        map: texture,
        emissive: new THREE.Color(emissive)
      }));
    }
    this.heldBlockMesh.material = this.blockMaterialCache.get(type);
  }

  swing() {
    this.isSwinging = true;
    this.swingProgress = 0;
  }

  update(delta, isMoving, isSprinting) {
    if (this.isSwinging) {
      this.swingProgress += delta / this.swingDuration;
      if (this.swingProgress >= 1.0) {
        this.isSwinging = false;
        this.swingProgress = 0;
      }
    }

    const swingPhase = Math.sin(this.swingProgress * Math.PI);

    if (isMoving) {
      const bobFreq = isSprinting ? 14 : 9;
      this.bobTimer += delta * bobFreq;
    } else {
      this.bobTimer += delta * 1.5;
    }

    const bobX = Math.cos(this.bobTimer * 0.5) * (isMoving ? 0.015 : 0.003);
    const bobY = Math.abs(Math.sin(this.bobTimer)) * (isMoving ? 0.02 : 0.004);

    const targetX = this.restPosition.x + bobX - (swingPhase * 0.12);
    const targetY = this.restPosition.y + bobY - (swingPhase * 0.15);
    const targetZ = this.restPosition.z + (swingPhase * 0.1);

    this.handGroup.position.set(targetX, targetY, targetZ);

    const rotX = this.restRotation.x + (swingPhase * 0.7);
    const rotY = this.restRotation.y - (swingPhase * 0.5);
    const rotZ = this.restRotation.z + (swingPhase * 0.4);

    this.handGroup.rotation.set(rotX, rotY, rotZ);
  }
}
