/**
 * GENERADOR DE MAPA: ISLAS FLOTANTES Y CIUDADES EN EL CIELO (SKY ISLANDS)
 * Construye un archipiélago aéreo optimizado con:
 * - Isla Central con Gran Castillo Medieval (4 torres, murallas, almenas, trono y cofre real)
 * - Isla Pueblo conectada por puente con casas, faroles y cerezos rosados
 * - Isla Cascada con torre alta de piedra, estanque y caída de agua hacia el vacío
 * - Isla Ruinas del Cerezo con escalones flotantes y tesoro secreto
 */

export function buildSkyIslands(world, BLOCK) {
  const chests = [];

  function addChest(x, y, z, tier = 'NORMAL', label = 'Cofre de Explorador') {
    world.setBlock(x, y, z, BLOCK.CHEST);
    chests.push({ x, y, z, tier, label, opened: false });
  }

  // Helper: Isla flotante orgánica con parte superior de pasto/piedra y base cónica rocosa
  function createFloatingIsland(cx, cy, cz, radius, depth, topBlock = BLOCK.GRASS) {
    const rSq = radius * radius;
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dz = -radius; dz <= radius; dz++) {
        const distSq = dx * dx + dz * dz;
        if (distSq > rSq) continue;

        const normDist = Math.sqrt(distSq) / radius;
        const noise = Math.sin((cx + dx) * 0.35) * 0.6 + Math.cos((cz + dz) * 0.35) * 0.6;
        const colDepth = Math.max(1, Math.floor((1 - normDist * 0.85) * depth + noise));

        for (let dy = 0; dy < colDepth; dy++) {
          const wy = cy - dy;
          if (dy === 0) {
            world.setBlock(cx + dx, wy, cz + dz, topBlock);
          } else if (dy <= 2) {
            world.setBlock(cx + dx, wy, cz + dz, BLOCK.DIRT);
          } else {
            world.setBlock(cx + dx, wy, cz + dz, (dy === colDepth - 1 && Math.random() < 0.15) ? BLOCK.GLOWSTONE : BLOCK.STONE);
          }
        }
      }
    }
  }

  // Helper: Árbol (normal o cerezo rosado)
  function createTree(tx, ty, tz, isCherry = true) {
    const leafType = isCherry ? BLOCK.CHERRY_LEAVES : BLOCK.LEAVES;
    const trunkH = isCherry ? 4 : 4;
    for (let y = 1; y <= trunkH; y++) {
      world.setBlock(tx, ty + y, tz, BLOCK.WOOD);
    }
    const base = ty + trunkH - 1;
    for (let ly = base; ly <= base + 2; ly++) {
      const r = ly === base + 2 ? 1 : 2;
      for (let lx = -r; lx <= r; lx++) {
        for (let lz = -r; lz <= r; lz++) {
          if (lx === 0 && lz === 0 && ly < base + 2) continue;
          if (Math.abs(lx) === r && Math.abs(lz) === r && Math.random() > 0.45) continue;
          world.setBlock(tx + lx, ly, tz + lz, leafType);
        }
      }
    }
    world.setBlock(tx, base + 3, tz, leafType);
  }

  // Helper: Puente sólido con barandillas y faroles
  function createBridge(x1, y1, z1, x2, y2, z2, width = 3) {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(z2 - z1), 1);
    const halfW = Math.floor(width / 2);
    const moveAlongX = Math.abs(x2 - x1) >= Math.abs(z2 - z1);

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const bx = Math.round(x1 + (x2 - x1) * t);
      const by = Math.round(y1 + (y2 - y1) * t - Math.sin(t * Math.PI) * 0.6);
      const bz = Math.round(z1 + (z2 - z1) * t);

      for (let w = -halfW; w <= halfW; w++) {
        const px = moveAlongX ? bx : bx + w;
        const pz = moveAlongX ? bz + w : bz;
        world.setBlock(px, by, pz, (i % 4 === 0) ? BLOCK.STONE_BRICK : BLOCK.PLANKS);

        // Barandillas en los bordes
        if (Math.abs(w) === halfW) {
          if (i % 4 === 0) {
            world.setBlock(px, by + 1, pz, BLOCK.WOOD);
            if (i % 8 === 0) {
              world.setBlock(px, by + 2, pz, BLOCK.GLOWSTONE);
            }
          } else {
            world.setBlock(px, by + 1, pz, BLOCK.PLANKS);
          }
        }
      }
    }
  }

  // Helper: Casa flotante medieval
  function createHouse(hx, hy, hz) {
    const w = 5;
    const d = 5;
    const h = 4;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        world.setBlock(hx + dx, hy, hz + dz, BLOCK.PLANKS);
        for (let dy = 1; dy <= h; dy++) {
          const isEdgeX = Math.abs(dx) === 2;
          const isEdgeZ = Math.abs(dz) === 2;
          if (!isEdgeX && !isEdgeZ) {
            world.setBlock(hx + dx, hy + dy, hz + dz, BLOCK.AIR);
            continue;
          }
          // Puerta al frente (+z)
          if (dz === 2 && dx === 0 && dy <= 2) {
            world.setBlock(hx + dx, hy + dy, hz + dz, BLOCK.AIR);
            continue;
          }
          // Ventanas
          if ((dx === 0 && dz === -2 && dy === 2) || (Math.abs(dx) === 2 && dz === 0 && dy === 2)) {
            world.setBlock(hx + dx, hy + dy, hz + dz, BLOCK.AIR);
            continue;
          }
          const isCorner = isEdgeX && isEdgeZ;
          world.setBlock(hx + dx, hy + dy, hz + dz, isCorner ? BLOCK.WOOD : BLOCK.PLANKS);
        }
      }
    }
    // Tejado piramidal
    for (let step = 0; step < 3; step++) {
      const r = 3 - step;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (step === 0 || Math.abs(dx) === r || Math.abs(dz) === r || step === 2) {
            world.setBlock(hx + dx, hy + h + 1 + step, hz + dz, BLOCK.STONE_BRICK);
          }
        }
      }
    }
    // Iluminación y cofre interior
    world.setBlock(hx, hy + h, hz, BLOCK.GLOWSTONE);
    addChest(hx, hy + 1, hz - 1, 'VILLAGE', 'Cofre de la Aldea');
  }

  // =========================================================================
  // 1. ISLA CENTRAL: GRAN CASTILLO MEDIEVAL EN EL CIELO (Centro 0, 14, 0)
  // =========================================================================
  const mainY = 14;
  createFloatingIsland(0, mainY, 0, 15, 11, BLOCK.GRASS);

  // Patio empedrado central
  for (let x = -8; x <= 8; x++) {
    for (let z = -8; z <= 8; z++) {
      if (Math.abs(x) <= 7 && Math.abs(z) <= 7) {
        world.setBlock(x, mainY, z, (Math.abs(x) <= 1 || Math.abs(z) <= 1) ? BLOCK.STONE_BRICK : BLOCK.STONE);
      }
    }
  }

  // Murallas del Castillo (cuadrado de -8 a +8, altura 5) con puertas al Norte/Sur/Este/Oeste
  for (let x = -8; x <= 8; x++) {
    for (let z = -8; z <= 8; z++) {
      const onWall = Math.abs(x) === 8 || Math.abs(z) === 8;
      if (!onWall) continue;

      const isGate = (Math.abs(x) <= 1 && Math.abs(z) === 8) || (Math.abs(z) <= 1 && Math.abs(x) === 8);
      for (let y = 1; y <= 5; y++) {
        if (isGate && y <= 3) {
          world.setBlock(x, mainY + y, z, BLOCK.AIR);
        } else {
          // Almenas en el tope
          if (y === 5 && ((x + z) % 2 !== 0) && !isGate) continue;
          world.setBlock(x, mainY + y, z, BLOCK.STONE_BRICK);
        }
      }
    }
  }

  // 4 Torres Altas en las Esquinas del Castillo
  const corners = [
    { x: -8, z: -8 },
    { x: 8, z: -8 },
    { x: -8, z: 8 },
    { x: 8, z: 8 }
  ];
  corners.forEach((c) => {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        for (let y = 1; y <= 10; y++) {
          const isEdge = Math.abs(dx) === 1 || Math.abs(dz) === 1;
          if (!isEdge && y < 10) {
            world.setBlock(c.x + dx, mainY + y, c.z + dz, BLOCK.AIR);
            continue;
          }
          if (y === 10 && Math.abs(dx) === 1 && Math.abs(dz) === 1) {
            world.setBlock(c.x + dx, mainY + y, c.z + dz, BLOCK.GOLD);
          } else {
            world.setBlock(c.x + dx, mainY + y, c.z + dz, BLOCK.STONE_BRICK);
          }
        }
      }
    }
    world.setBlock(c.x, mainY + 11, c.z, BLOCK.GLOWSTONE);
  });

  // Trono Real y Cofre del Castillo en la zona norte del patio
  for (let dx = -2; dx <= 2; dx++) {
    world.setBlock(dx, mainY + 1, -5, BLOCK.STONE_BRICK);
  }
  world.setBlock(0, mainY + 2, -6, BLOCK.GOLD);
  world.setBlock(0, mainY + 3, -6, BLOCK.GOLD);
  world.setBlock(-1, mainY + 2, -6, BLOCK.STONE_BRICK);
  world.setBlock(1, mainY + 2, -6, BLOCK.STONE_BRICK);
  addChest(0, mainY + 2, -5, 'LEGENDARY', 'Cofre Real del Castillo');

  // Escalera interior en la esquina SW hacia lo alto de la muralla
  for (let s = 0; s < 4; s++) {
    world.setBlock(-6, mainY + 1 + s, 6 - s, BLOCK.PLANKS);
    world.setBlock(-5, mainY + 1 + s, 6 - s, BLOCK.PLANKS);
  }

  // Cerezos rosados decorando los bordes exteriores de la isla central
  createTree(-12, mainY, -4, true);
  createTree(12, mainY, 4, true);

  // =========================================================================
  // 2. ISLA PUEBLO FLOTANTE (Este: +25, 15, 0) + Puente desde el Castillo
  // =========================================================================
  createFloatingIsland(25, 15, 0, 10, 8, BLOCK.GRASS);
  createBridge(9, mainY, 0, 16, 15, 0, 3);
  createHouse(24, 15, -4);
  createHouse(27, 15, 5);
  createTree(20, 15, 4, true);
  createTree(30, 15, -3, false);

  // =========================================================================
  // 3. ISLA CASCADA Y TORRE DEL MAGO (Oeste: -25, 16, 0) + Puente
  // =========================================================================
  createFloatingIsland(-25, 16, 0, 10, 9, BLOCK.GRASS);
  createBridge(-9, mainY, 0, -16, 16, 0, 3);

  // Estanque de agua en el borde sur de la isla oeste y cascada hacia el vacío
  for (let dx = -2; dx <= 2; dx++) {
    for (let dz = 3; dz <= 7; dz++) {
      world.setBlock(-25 + dx, 16, dz, BLOCK.WATER);
    }
  }
  // Caída de cascada vertical desde y=16 hasta y=-4
  for (let wy = 16; wy >= -4; wy--) {
    world.setBlock(-25, wy, 8, BLOCK.WATER);
    world.setBlock(-24, wy, 8, BLOCK.WATER);
  }

  // Torre alta antigua en (-26, 16, -4)
  for (let y = 1; y <= 13; y++) {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        const isWall = Math.abs(dx) === 2 || Math.abs(dz) === 2;
        if (!isWall && y < 13) {
          world.setBlock(-26 + dx, 16 + y, -4 + dz, BLOCK.AIR);
          continue;
        }
        if (dz === 2 && dx === 0 && y <= 2) {
          world.setBlock(-26 + dx, 16 + y, -4 + dz, BLOCK.AIR);
          continue;
        }
        world.setBlock(-26 + dx, 16 + y, -4 + dz, (y % 4 === 0) ? BLOCK.PLANKS : BLOCK.STONE_BRICK);
      }
    }
    // Peldaños en espiral dentro de la torre
    if (y < 13) {
      const stepAngle = y % 4;
      const sx = stepAngle === 0 ? -1 : stepAngle === 1 ? 1 : stepAngle === 2 ? 1 : -1;
      const sz = stepAngle === 0 ? -1 : stepAngle === 1 ? -1 : stepAngle === 2 ? 1 : 1;
      world.setBlock(-26 + sx, 16 + y, -4 + sz, BLOCK.PLANKS);
    }
  }
  world.setBlock(-26, 30, -4, BLOCK.GLOWSTONE);
  addChest(-26, 30, -3, 'RARE', 'Cofre de la Torre Alta');
  createTree(-21, 16, -5, true);

  // =========================================================================
  // 4. ISLA RUINAS DEL CEREZO Y ESCALONES DE EXPLORACIÓN (Norte: 0, 19, -24)
  // =========================================================================
  createFloatingIsland(0, 19, -24, 7, 6, BLOCK.GRASS);

  // Escalones flotantes para saltar desde el puente norte hasta las ruinas
  for (let s = 1; s <= 4; s++) {
    const sy = mainY + s;
    const sz = -10 - s * 2;
    world.setBlock(-1, sy, sz, BLOCK.STONE_BRICK);
    world.setBlock(0, sy, sz, BLOCK.STONE_BRICK);
    world.setBlock(1, sy, sz, BLOCK.STONE_BRICK);
  }

  // Ruinas antiguas con pilares rotos y cerezo gigante
  const pillarCoords = [
    { x: -4, z: -27, h: 4 },
    { x: 4, z: -27, h: 5 },
    { x: -4, z: -21, h: 3 },
    { x: 4, z: -21, h: 4 }
  ];
  pillarCoords.forEach((p) => {
    for (let y = 1; y <= p.h; y++) {
      world.setBlock(p.x, 19 + y, p.z, BLOCK.STONE_BRICK);
    }
    world.setBlock(p.x, 19 + p.h + 1, p.z, BLOCK.CRYSTAL);
  });
  createTree(0, 19, -25, true);
  world.setBlock(0, 20, -22, BLOCK.DIAMOND);
  addChest(1, 20, -22, 'LEGENDARY', 'Tesoro de las Ruinas Antiguas');

  // =========================================================================
  // 5. ISLA SUR DE COMBATE Y EXPLORACIÓN (Sur: 0, 12, 24)
  // =========================================================================
  createFloatingIsland(0, 12, 24, 8, 7, BLOCK.GRASS);
  createBridge(0, mainY, 9, 0, 12, 16, 3);
  createTree(-4, 12, 25, true);
  createTree(4, 12, 26, false);
  addChest(0, 13, 27, 'RARE', 'Cofre del Mirador Sur');

  return chests;
}

