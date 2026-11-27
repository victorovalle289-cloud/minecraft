import * as THREE from 'three';
import {
  grassMaterials,
  dirtMaterial,
  stoneMaterial,
  woodMaterials,
  leavesMaterial,
  diamondMaterial,
  obsidianMaterial,
  tntMaterials,
  magmaMaterial,
  netherrackMaterial,
  crystalMaterial,
  sandMaterial,
  stoneBrickMaterial,
  planksMaterial,
  cherryLeavesMaterial,
  waterMaterial,
  goldMaterial,
  chestMaterials,
  glowstoneMaterial
} from './textures.js';
import { buildSkyIslands } from './skyIslands.js';

/**
 * MOTOR DE TERRENO VOXEL MULTIBIOMA Y RENDIMIENTO EXTREMO
 * Soporta 5 Biomas/Dimensiones:
 * 1. OVERWORLD (Llanuras verdes, colinas, árboles y cofres ocultos)
 * 2. SKY_ISLANDS (Islas flotantes con castillos medievales, pueblos, puentes y cascadas)
 * 3. VOLCANIC (Dimensión del Nether con magma y columnas de basalto)
 * 4. CRYSTAL_ISLES (Islas flotantes de amatista y cristal sobre el vacío)
 * 5. DESERT (Páramo de dunas de arena y pirámide del desierto)
 * 
 * Arquitectura Anti-Lag:
 * - InstancedMesh con frustumCulled = false (cero parpadeo ni desaparición de bloques).
 * - Culling de oclusión de caras subterráneas O(1).
 */

export const BLOCK = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  WOOD: 4,
  LEAVES: 5,
  DIAMOND: 6,
  OBSIDIAN: 7,
  TNT: 8,
  MAGMA: 9,
  NETHERRACK: 10,
  CRYSTAL: 11,
  SAND: 12,
  STONE_BRICK: 13,
  PLANKS: 14,
  CHERRY_LEAVES: 15,
  WATER: 16,
  GOLD: 17,
  CHEST: 18,
  GLOWSTONE: 19
};

const MAX_INSTANCES_PER_TYPE = 18000;

export class VoxelWorld {
  constructor(scene) {
    this.scene = scene;
    this.blocks = new Map();
    this.keyToInstance = new Map();
    this.instanceToKey = new Map();

    this.boxGeometry = new THREE.BoxGeometry(1, 1, 1);
    this.instancedMeshes = new Map();

    this.worldSize = 56;
    this.halfSize = Math.floor(this.worldSize / 2);

    this.tempMatrix = new THREE.Matrix4();
    this.tempPosition = new THREE.Vector3();

    this.currentBiome = 'OVERWORLD';
    this.chests = new Map();

    this.initInstancedMeshes();
  }

  initInstancedMeshes() {
    const types = [
      { type: BLOCK.GRASS, mat: grassMaterials },
      { type: BLOCK.DIRT, mat: dirtMaterial },
      { type: BLOCK.STONE, mat: stoneMaterial },
      { type: BLOCK.WOOD, mat: woodMaterials },
      { type: BLOCK.LEAVES, mat: leavesMaterial },
      { type: BLOCK.DIAMOND, mat: diamondMaterial },
      { type: BLOCK.OBSIDIAN, mat: obsidianMaterial },
      { type: BLOCK.TNT, mat: tntMaterials },
      { type: BLOCK.MAGMA, mat: magmaMaterial },
      { type: BLOCK.NETHERRACK, mat: netherrackMaterial },
      { type: BLOCK.CRYSTAL, mat: crystalMaterial },
      { type: BLOCK.SAND, mat: sandMaterial },
      { type: BLOCK.STONE_BRICK, mat: stoneBrickMaterial },
      { type: BLOCK.PLANKS, mat: planksMaterial },
      { type: BLOCK.CHERRY_LEAVES, mat: cherryLeavesMaterial },
      { type: BLOCK.WATER, mat: waterMaterial, noShadow: true },
      { type: BLOCK.GOLD, mat: goldMaterial },
      { type: BLOCK.CHEST, mat: chestMaterials },
      { type: BLOCK.GLOWSTONE, mat: glowstoneMaterial }
    ];

    types.forEach(({ type, mat, noShadow }) => {
      const mesh = new THREE.InstancedMesh(this.boxGeometry, mat, MAX_INSTANCES_PER_TYPE);
      mesh.count = 0;
      mesh.frustumCulled = false; // Desactivado para evitar descarte erróneo por límites de Three.js
      mesh.castShadow = !noShadow;
      mesh.receiveShadow = true;
      mesh.userData = { blockType: type };

      this.scene.add(mesh);
      this.instancedMeshes.set(type, mesh);
      this.instanceToKey.set(type, []);
    });
  }

  getKey(x, y, z) {
    return `${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`;
  }

  setBlock(x, y, z, type) {
    const key = this.getKey(x, y, z);
    if (type === BLOCK.AIR) {
      this.blocks.delete(key);
      this.removeInstance(key);
    } else {
      this.blocks.set(key, type);
    }
  }

  getBlock(x, y, z) {
    const key = this.getKey(x, y, z);
    return this.blocks.get(key) || BLOCK.AIR;
  }

  isSolid(x, y, z) {
    const t = this.getBlock(x, y, z);
    return t !== BLOCK.AIR && t !== BLOCK.WATER;
  }

  isWater(x, y, z) {
    return this.getBlock(x, y, z) === BLOCK.WATER;
  }

  hasExposedFace(x, y, z) {
    return (
      !this.isSolid(x + 1, y, z) ||
      !this.isSolid(x - 1, y, z) ||
      !this.isSolid(x, y + 1, z) ||
      !this.isSolid(x, y - 1, z) ||
      !this.isSolid(x, y, z + 1) ||
      !this.isSolid(x, y, z - 1)
    );
  }

  // Encuentra la superficie sólida real bajo o cerca de refY (soporta islas flotantes, puentes y edificios)
  getSurfaceY(x, z, refY = 30) {
    const ix = Math.floor(x);
    const iz = Math.floor(z);
    const topStart = Math.min(48, Math.floor(refY) + 4);
    for (let y = topStart; y >= -10; y--) {
      if (this.isSolid(ix, y, iz) && !this.isSolid(ix, y + 1, iz)) {
        return y;
      }
    }
    return this.getTerrainHeight(ix, iz);
  }

  addInstance(x, y, z, type) {
    const key = this.getKey(x, y, z);
    if (this.keyToInstance.has(key)) return;

    const mesh = this.instancedMeshes.get(type);
    if (!mesh || mesh.count >= MAX_INSTANCES_PER_TYPE) return;

    const instanceId = mesh.count;
    this.tempPosition.set(x + 0.5, y + 0.5, z + 0.5);
    this.tempMatrix.makeTranslation(this.tempPosition.x, this.tempPosition.y, this.tempPosition.z);

    mesh.setMatrixAt(instanceId, this.tempMatrix);
    mesh.count++;
    mesh.instanceMatrix.needsUpdate = true;

    this.keyToInstance.set(key, { type, instanceId });
    this.instanceToKey.get(type)[instanceId] = key;
  }

  removeInstance(key) {
    if (!this.keyToInstance.has(key)) return;

    const { type, instanceId } = this.keyToInstance.get(key);
    const mesh = this.instancedMeshes.get(type);
    const keyArray = this.instanceToKey.get(type);
    const lastInstanceId = mesh.count - 1;

    if (instanceId !== lastInstanceId) {
      const lastKey = keyArray[lastInstanceId];
      mesh.getMatrixAt(lastInstanceId, this.tempMatrix);
      mesh.setMatrixAt(instanceId, this.tempMatrix);
      this.keyToInstance.set(lastKey, { type, instanceId });
      keyArray[instanceId] = lastKey;
    }

    keyArray.pop();
    mesh.count--;
    mesh.instanceMatrix.needsUpdate = true;
    this.keyToInstance.delete(key);
  }

  clearAll() {
    this.blocks.clear();
    if (this.chests) this.chests.clear();
    for (const [, mesh] of this.instancedMeshes) {
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.needsUpdate = true;
    }
    this.keyToInstance.clear();
    for (const [, arr] of this.instanceToKey) {
      arr.length = 0;
    }
  }

  getTerrainHeight(x, z) {
    if (this.currentBiome === 'SKY_ISLANDS') {
      return 14;
    }
    if (this.currentBiome === 'DESERT') {
      // Dunas suaves
      return Math.max(1, Math.floor(4 + Math.sin(x * 0.06) * 3.5 + Math.cos(z * 0.06) * 3.0));
    }
    if (this.currentBiome === 'VOLCANIC') {
      // Colinas volcánicas quebradas
      const nx = x * 0.08;
      const nz = z * 0.08;
      return Math.max(2, Math.floor(5 + Math.sin(nx * 1.4) * 3.2 + Math.cos(nz * 1.4) * 2.8));
    }
    if (this.currentBiome === 'CRYSTAL_ISLES') {
      // Superficie superior de islas
      return Math.floor(10 + Math.sin(x * 0.1) * 2.0 + Math.cos(z * 0.1) * 2.0);
    }
    // Overworld tradicional
    const nx = x * 0.07;
    const nz = z * 0.07;
    return Math.max(1, Math.floor(5 + Math.sin(nx) * 3.2 + Math.cos(nz) * 2.6 + Math.sin((nx + nz) * 1.4) * 1.3));
  }

  // 1. BIOMA: OVERWORLD (Llanuras y Bosques)
  generateOverworld() {
    this.currentBiome = 'OVERWORLD';
    this.clearAll();

    for (let x = -this.halfSize; x < this.halfSize; x++) {
      for (let z = -this.halfSize; z < this.halfSize; z++) {
        const height = this.getTerrainHeight(x, z);

        for (let y = 0; y <= height; y++) {
          if (y === 0) {
            this.setBlock(x, y, z, BLOCK.OBSIDIAN);
          } else if (y === height) {
            this.setBlock(x, y, z, BLOCK.GRASS);
          } else if (y >= height - 2) {
            this.setBlock(x, y, z, BLOCK.DIRT);
          } else {
            if (y <= 2 && Math.random() < 0.04) {
              this.setBlock(x, y, z, BLOCK.DIAMOND);
            } else {
              this.setBlock(x, y, z, BLOCK.STONE);
            }
          }
        }
      }
    }

    this.generateTrees();

    // Pequeña torre de piedra con cofre de exploración en el Overworld (-14, -14)
    const rx = -14;
    const rz = -14;
    const ry = this.getTerrainHeight(rx, rz);
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        this.setBlock(rx + dx, ry, rz + dz, BLOCK.STONE_BRICK);
        if (Math.abs(dx) === 2 && Math.abs(dz) === 2) {
          for (let h = 1; h <= 3; h++) {
            this.setBlock(rx + dx, ry + h, rz + dz, BLOCK.STONE_BRICK);
          }
          this.setBlock(rx + dx, ry + 4, rz + dz, BLOCK.GLOWSTONE);
        }
      }
    }
    this.setBlock(rx, ry + 1, rz, BLOCK.CHEST);
    this.chests.set(this.getKey(rx, ry + 1, rz), {
      x: rx, y: ry + 1, z: rz, tier: 'RARE', label: 'Cofre de Ruinas del Bosque', opened: false
    });

    this.rebuildVisibleInstances();
  }

  // 1B. BIOMA: ISLAS FLOTANTES Y CIUDADES EN EL CIELO
  generateSkyIsles() {
    this.currentBiome = 'SKY_ISLANDS';
    this.clearAll();

    const chestList = buildSkyIslands(this, BLOCK);
    chestList.forEach((c) => {
      this.chests.set(this.getKey(c.x, c.y, c.z), c);
    });

    this.rebuildVisibleInstances();
  }

  // 2. BIOMA: DIMENSIÓN VOLCÁNICA (Nether)
  generateVolcanic() {
    this.currentBiome = 'VOLCANIC';
    this.clearAll();

    for (let x = -this.halfSize; x < this.halfSize; x++) {
      for (let z = -this.halfSize; z < this.halfSize; z++) {
        const height = this.getTerrainHeight(x, z);

        for (let y = 0; y <= height; y++) {
          if (y === 0) {
            this.setBlock(x, y, z, BLOCK.OBSIDIAN);
          } else if (y <= 2 && Math.random() < 0.28) {
            this.setBlock(x, y, z, BLOCK.MAGMA);
          } else if (y === height && Math.random() < 0.16) {
            this.setBlock(x, y, z, BLOCK.MAGMA);
          } else {
            this.setBlock(x, y, z, BLOCK.NETHERRACK);
          }
        }

        if ((x % 8 === 0) && (z % 8 === 0) && Math.random() > 0.3) {
          const pHeight = Math.floor(Math.random() * 5) + 3;
          for (let py = 1; py <= pHeight; py++) {
            this.setBlock(x, height + py, z, (py % 2 === 0) ? BLOCK.OBSIDIAN : BLOCK.MAGMA);
          }
        }
      }
    }

    this.rebuildVisibleInstances();
  }

  // 3. BIOMA: ISLAS FLOTANTES DE CRISTAL (Crystal Isles)
  generateCrystalIsles() {
    this.currentBiome = 'CRYSTAL_ISLES';
    this.clearAll();

    // Generar 5 islas flotantes en el vacío a distintas alturas
    const islandCenters = [
      { x: 0, z: 0, r: 14, base: 10 },
      { x: 18, z: 16, r: 9, base: 14 },
      { x: -18, z: 15, r: 10, base: 12 },
      { x: 16, z: -17, r: 8, base: 16 },
      { x: -16, z: -16, r: 9, base: 11 }
    ];

    islandCenters.forEach((isl) => {
      for (let x = -isl.r; x <= isl.r; x++) {
        for (let z = -isl.r; z <= isl.r; z++) {
          const distSq = x * x + z * z;
          if (distSq <= isl.r * isl.r) {
            const wx = isl.x + x;
            const wz = isl.z + z;
            const thickness = Math.floor((1 - (distSq / (isl.r * isl.r))) * 6) + 1;

            for (let dy = 0; dy < thickness; dy++) {
              const wy = isl.base - dy;
              if (dy === 0) {
                // Superficie de cristal luminoso
                this.setBlock(wx, wy, wz, BLOCK.CRYSTAL);
              } else if (dy === 1) {
                this.setBlock(wx, wy, wz, BLOCK.DIAMOND);
              } else {
                this.setBlock(wx, wy, wz, BLOCK.OBSIDIAN);
              }
            }

            // Agujas de cristal ascendentes
            if (Math.random() < 0.04 && distSq < (isl.r * 0.7) * (isl.r * 0.7)) {
              this.setBlock(wx, isl.base + 1, wz, BLOCK.CRYSTAL);
              this.setBlock(wx, isl.base + 2, wz, BLOCK.CRYSTAL);
            }
          }
        }
      }
    });

    this.rebuildVisibleInstances();
  }

  // 4. BIOMA: PÁRAMO DESÉRTICO (Desert Wasteland)
  generateDesert() {
    this.currentBiome = 'DESERT';
    this.clearAll();

    for (let x = -this.halfSize; x < this.halfSize; x++) {
      for (let z = -this.halfSize; z < this.halfSize; z++) {
        const height = this.getTerrainHeight(x, z);

        for (let y = 0; y <= height; y++) {
          if (y === 0) {
            this.setBlock(x, y, z, BLOCK.OBSIDIAN);
          } else if (y === height) {
            this.setBlock(x, y, z, BLOCK.SAND);
          } else if (y >= height - 2) {
            this.setBlock(x, y, z, BLOCK.SAND);
          } else {
            this.setBlock(x, y, z, BLOCK.STONE);
          }
        }

        // Cactus de madera/hojas en el desierto
        if ((x % 7 === 0) && (z % 7 === 0) && Math.random() < 0.3) {
          this.setBlock(x, height + 1, z, BLOCK.WOOD);
          this.setBlock(x, height + 2, z, BLOCK.WOOD);
          this.setBlock(x, height + 3, z, BLOCK.LEAVES);
        }
      }
    }

    // Gran Pirámide Central de arenisca/piedra + Cofre secreto en la cámara
    const pyrSize = 8;
    for (let step = 0; step < pyrSize; step++) {
      const curR = pyrSize - step;
      const py = 6 + step;
      for (let px = -curR; px <= curR; px++) {
        for (let pz = -curR; pz <= curR; pz++) {
          this.setBlock(px, py, pz, (step === pyrSize - 1) ? BLOCK.DIAMOND : BLOCK.SAND);
        }
      }
    }
    const topY = 6 + pyrSize;
    this.setBlock(0, topY, 0, BLOCK.CHEST);
    this.chests.set(this.getKey(0, topY, 0), {
      x: 0, y: topY, z: 0, tier: 'LEGENDARY', label: 'Tesoro de la Pirámide', opened: false
    });

    this.rebuildVisibleInstances();
  }

  generateTrees() {
    const treeSpacing = 7;
    for (let x = -this.halfSize + 4; x < this.halfSize - 4; x += treeSpacing) {
      for (let z = -this.halfSize + 4; z < this.halfSize - 4; z += treeSpacing) {
        const ox = x + Math.floor((Math.sin(x * 12.3 + z) * 0.5 + 0.5) * 3);
        const oz = z + Math.floor((Math.cos(z * 7.1 + x) * 0.5 + 0.5) * 3);

        const surfaceY = this.getTerrainHeight(ox, oz);
        if (this.getBlock(ox, surfaceY, oz) !== BLOCK.GRASS) continue;

        const trunkHeight = 4;
        for (let y = 1; y <= trunkHeight; y++) {
          this.setBlock(ox, surfaceY + y, oz, BLOCK.WOOD);
        }

        const leafBase = surfaceY + trunkHeight - 1;
        for (let ly = leafBase; ly <= leafBase + 2; ly++) {
          const radius = (ly === leafBase + 2) ? 1 : 2;
          for (let lx = -radius; lx <= radius; lx++) {
            for (let lz = -radius; lz <= radius; lz++) {
              if (lx === 0 && lz === 0 && ly < leafBase + 2) continue;
              if (Math.abs(lx) === radius && Math.abs(lz) === radius && Math.random() > 0.4) continue;
              this.setBlock(ox + lx, ly, oz + lz, BLOCK.LEAVES);
            }
          }
        }
        this.setBlock(ox, leafBase + 3, oz, BLOCK.LEAVES);
      }
    }
  }

  rebuildVisibleInstances() {
    for (const [, mesh] of this.instancedMeshes) {
      mesh.count = 0;
      mesh.frustumCulled = false;
    }
    this.keyToInstance.clear();
    for (const [, arr] of this.instanceToKey) {
      arr.length = 0;
    }

    for (const [key, type] of this.blocks) {
      const [x, y, z] = key.split(',').map(Number);
      if (this.hasExposedFace(x, y, z)) {
        this.addInstance(x, y, z, type);
      }
    }

    for (const [, mesh] of this.instancedMeshes) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.frustumCulled = false;
    }
  }

  getIntersectableMeshes() {
    return Array.from(this.instancedMeshes.values());
  }

  getVoxelFromIntersection(intersect) {
    const mesh = intersect.object;
    const blockType = mesh.userData.blockType;
    const instanceId = intersect.instanceId;
    if (instanceId === undefined) return null;

    const keyArray = this.instanceToKey.get(blockType);
    if (!keyArray || !keyArray[instanceId]) return null;

    const key = keyArray[instanceId];
    const [x, y, z] = key.split(',').map(Number);
    return { x, y, z, blockType, key };
  }

  destroyBlock(x, y, z) {
    const key = this.getKey(x, y, z);
    const type = this.getBlock(x, y, z);
    if (type === BLOCK.AIR) return null;

    this.blocks.delete(key);
    this.removeInstance(key);

    const neighbors = [
      { x: x + 1, y, z },
      { x: x - 1, y, z },
      { x, y: y + 1, z },
      { x, y: y - 1, z },
      { x, y, z: z + 1 },
      { x, y, z: z - 1 }
    ];

    for (const n of neighbors) {
      const nType = this.getBlock(n.x, n.y, n.z);
      if (nType !== BLOCK.AIR) {
        const nKey = this.getKey(n.x, n.y, n.z);
        if (!this.keyToInstance.has(nKey) && this.hasExposedFace(n.x, n.y, n.z)) {
          this.addInstance(n.x, n.y, n.z, nType);
        }
      }
    }

    return type;
  }

  placeBlock(x, y, z, type) {
    if (type === BLOCK.AIR) return false;

    this.setBlock(x, y, z, type);
    this.addInstance(x, y, z, type);

    const neighbors = [
      { x: x + 1, y, z },
      { x: x - 1, y, z },
      { x, y: y + 1, z },
      { x, y: y - 1, z },
      { x, y, z: z + 1 },
      { x, y, z: z - 1 }
    ];

    for (const n of neighbors) {
      const nType = this.getBlock(n.x, n.y, n.z);
      if (nType !== BLOCK.AIR) {
        const nKey = this.getKey(n.x, n.y, n.z);
        if (this.keyToInstance.has(nKey) && !this.hasExposedFace(n.x, n.y, n.z)) {
          this.removeInstance(nKey);
        }
      }
    }

    return true;
  }

  openChest(x, y, z) {
    const key = this.getKey(x, y, z);
    const chest = this.chests.get(key);
    if (!chest) {
      // Cofre colocado por el jugador o sin registro previo
      return { alreadyOpened: false, tier: 'NORMAL', label: 'Cofre' };
    }
    if (chest.opened) {
      return { alreadyOpened: true, tier: chest.tier, label: chest.label };
    }
    chest.opened = true;
    return { alreadyOpened: false, tier: chest.tier, label: chest.label };
  }

  getColorForType(type) {
    switch (type) {
      case BLOCK.GRASS:         return 0x5b8e32;
      case BLOCK.DIRT:          return 0x866043;
      case BLOCK.STONE:         return 0x7a7a7a;
      case BLOCK.WOOD:          return 0x6b5335;
      case BLOCK.LEAVES:        return 0x3c6e26;
      case BLOCK.DIAMOND:       return 0x55ffff;
      case BLOCK.OBSIDIAN:      return 0x1d1533;
      case BLOCK.TNT:           return 0xdc2626;
      case BLOCK.MAGMA:         return 0xef4444;
      case BLOCK.NETHERRACK:    return 0x6b21a8;
      case BLOCK.CRYSTAL:       return 0xa855f7;
      case BLOCK.SAND:          return 0xd97706;
      case BLOCK.STONE_BRICK:   return 0x6e737b;
      case BLOCK.PLANKS:        return 0xa47e4f;
      case BLOCK.CHERRY_LEAVES: return 0xf472b6;
      case BLOCK.WATER:         return 0x3b82f6;
      case BLOCK.GOLD:          return 0xfacc15;
      case BLOCK.CHEST:         return 0x854d0e;
      case BLOCK.GLOWSTONE:     return 0xfbbf24;
      default:                  return 0x866043;
    }
  }

  /**
   * Método de entrada principal — llamado por app.js en la inicialización.
   * Genera el bioma OVERWORLD por defecto (llanuras verdes con árboles).
   * Los demás biomas se activan a través de DimensionManager.
   */
  generate() {
    this.generateOverworld();
  }
}
