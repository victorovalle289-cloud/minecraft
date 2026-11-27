import * as THREE from 'three';

/**
 * GENERADOR DE TEXTURAS PROCEDURALES PIXEL ART ESTILO MINECRAFT (16x16)
 * Texturas completas optimizadas para múltiples biomas y dimensiones:
 * Pasto, Tierra, Piedra, Madera, Hojas, Diamante, Obsidiana, Mega TNT,
 * Magma, Netherrack, Cristal Neón, Amatista, Arena y Arenisca del Desierto.
 */

function createPixelCanvas(drawCallback) {
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');
  drawCallback(ctx);

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapLinearFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// 1. Hierba Superior (Grass Top)
export const grassTopTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#5b8e32';
  ctx.fillRect(0, 0, 16, 16);
  const greenShades = ['#4c7828', '#679e39', '#74b041', '#3e6320'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.4) {
        ctx.fillStyle = greenShades[Math.floor(Math.random() * greenShades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
});

// 2. Tierra (Dirt)
export const dirtTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#866043';
  ctx.fillRect(0, 0, 16, 16);
  const brownShades = ['#6d4c33', '#5a3d28', '#997150', '#4a3220'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.35) {
        ctx.fillStyle = brownShades[Math.floor(Math.random() * brownShades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
});

// 3. Pasto Lateral (Grass Side)
export const grassSideTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#866043';
  ctx.fillRect(0, 0, 16, 16);
  const brownShades = ['#6d4c33', '#5a3d28', '#997150'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.4) {
        ctx.fillStyle = brownShades[Math.floor(Math.random() * brownShades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  ctx.fillStyle = '#5b8e32';
  ctx.fillRect(0, 0, 16, 4);

  const greenShades = ['#4c7828', '#679e39', '#74b041'];
  for (let x = 0; x < 16; x++) {
    const drip = Math.floor(Math.random() * 3) + 1;
    ctx.fillStyle = greenShades[Math.floor(Math.random() * greenShades.length)];
    ctx.fillRect(x, 4, 1, drip);
  }
});

// 4. Piedra (Stone)
export const stoneTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#7a7a7a';
  ctx.fillRect(0, 0, 16, 16);
  const stoneShades = ['#616161', '#4e4e4e', '#8c8c8c', '#9e9e9e', '#3f3f3f'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.3) {
        ctx.fillStyle = stoneShades[Math.floor(Math.random() * stoneShades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
});

// 5. Madera Roble Lateral (Oak Log Side)
export const woodSideTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#6b5335';
  ctx.fillRect(0, 0, 16, 16);
  const barkLines = ['#473722', '#523f27', '#7c623f', '#362716'];
  for (let x = 0; x < 16; x++) {
    const shade = barkLines[x % barkLines.length];
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.25) {
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
});

// 6. Madera Roble Superior (Oak Log Top)
export const woodTopTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#a68853';
  ctx.fillRect(0, 0, 16, 16);
  ctx.strokeStyle = '#856a3e';
  ctx.lineWidth = 1;
  ctx.strokeRect(2, 2, 12, 12);
  ctx.strokeRect(5, 5, 6, 6);
  ctx.fillStyle = '#5c4524';
  ctx.fillRect(7, 7, 2, 2);
  ctx.strokeStyle = '#473722';
  ctx.strokeRect(0, 0, 16, 16);
});

// 7. Hojas de Árbol (Leaves)
export const leavesTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#3c6e26';
  ctx.fillRect(0, 0, 16, 16);
  const foliage = ['#2b5219', '#4d8a32', '#1f3c11', '#5ea83c'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      ctx.fillStyle = foliage[Math.floor(Math.random() * foliage.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
});

// 8. Diamante Radiante (Diamond)
export const diamondTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#55ffff';
  ctx.fillRect(0, 0, 16, 16);
  const cyanShades = ['#2be7e7', '#80ffff', '#1cb6b6', '#ffffff', '#009999'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.3) {
        ctx.fillStyle = cyanShades[Math.floor(Math.random() * cyanShades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(4, 4, 2, 2);
  ctx.fillRect(10, 9, 2, 2);
});

// 9. Obsidiana (Obsidian)
export const obsidianTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#100c1e';
  ctx.fillRect(0, 0, 16, 16);
  const darkPurples = ['#1d1533', '#2b1e4c', '#090611', '#3d2568'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.35) {
        ctx.fillStyle = darkPurples[Math.floor(Math.random() * darkPurples.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
});

// 10. Mega TNT (TNT)
export const tntSideTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 16, 5);
  ctx.fillRect(0, 11, 16, 5);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 5, 16, 6);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(2, 6, 3, 1);
  ctx.fillRect(3, 7, 1, 3);
  ctx.fillRect(6, 6, 1, 4);
  ctx.fillRect(7, 7, 1, 1);
  ctx.fillRect(8, 8, 1, 1);
  ctx.fillRect(9, 6, 1, 4);
  ctx.fillRect(11, 6, 3, 1);
  ctx.fillRect(12, 7, 1, 3);
});

export const tntTopTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = '#7f1d1d';
  for (let i = 0; i < 16; i += 4) {
    ctx.fillRect(i, 0, 2, 16);
  }
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(7, 7, 2, 2);
});

// 11. Magma Incandescente (Dimensión Volcánica)
export const magmaTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#450a0a';
  ctx.fillRect(0, 0, 16, 16);
  const fireVeins = ['#ea580c', '#f97316', '#ef4444', '#fbbf24', '#ffedd5'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.4) {
        ctx.fillStyle = fireVeins[Math.floor(Math.random() * fireVeins.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(2, 4, 3, 1);
  ctx.fillRect(5, 5, 2, 2);
  ctx.fillRect(9, 11, 4, 1);
});

// 12. Netherrack Abisal
export const netherrackTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#581c87';
  ctx.fillRect(0, 0, 16, 16);
  const netherShades = ['#3b0764', '#6b21a8', '#2e1065', '#7e22ce'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.3) {
        ctx.fillStyle = netherShades[Math.floor(Math.random() * netherShades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
});

// 13. Cristal Neón / Amatista (Dimensión de Cristal / Islas Flotantes)
export const crystalTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#a855f7';
  ctx.fillRect(0, 0, 16, 16);
  const crystalGlow = ['#c084fc', '#e879f9', '#d8b4fe', '#ffffff', '#7e22ce'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.35) {
        ctx.fillStyle = crystalGlow[Math.floor(Math.random() * crystalGlow.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  // Facetas brillantes
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(3, 3, 2, 2);
  ctx.fillRect(11, 11, 2, 2);
});

// 14. Arena del Desierto (Desert Sand)
export const sandTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, 16, 16);
  const sandGrains = ['#f59e0b', '#fbbf24', '#b45309', '#fde68a'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.3) {
        ctx.fillStyle = sandGrains[Math.floor(Math.random() * sandGrains.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
});

/**
 * Materiales listos para Three.js con soporte de shader emisivo y sombras
 */
export const grassMaterials = [
  new THREE.MeshLambertMaterial({ map: grassSideTexture }),
  new THREE.MeshLambertMaterial({ map: grassSideTexture }),
  new THREE.MeshLambertMaterial({ map: grassTopTexture }),
  new THREE.MeshLambertMaterial({ map: dirtTexture }),
  new THREE.MeshLambertMaterial({ map: grassSideTexture }),
  new THREE.MeshLambertMaterial({ map: grassSideTexture })
];

export const dirtMaterial = new THREE.MeshLambertMaterial({ map: dirtTexture });
export const stoneMaterial = new THREE.MeshLambertMaterial({ map: stoneTexture });

export const woodMaterials = [
  new THREE.MeshLambertMaterial({ map: woodSideTexture }),
  new THREE.MeshLambertMaterial({ map: woodSideTexture }),
  new THREE.MeshLambertMaterial({ map: woodTopTexture }),
  new THREE.MeshLambertMaterial({ map: woodTopTexture }),
  new THREE.MeshLambertMaterial({ map: woodSideTexture }),
  new THREE.MeshLambertMaterial({ map: woodSideTexture })
];

export const leavesMaterial = new THREE.MeshLambertMaterial({ map: leavesTexture });

export const diamondMaterial = new THREE.MeshLambertMaterial({
  map: diamondTexture,
  emissive: new THREE.Color(0x004444),
  emissiveIntensity: 0.3
});

export const obsidianMaterial = new THREE.MeshLambertMaterial({ map: obsidianTexture });

export const tntMaterials = [
  new THREE.MeshLambertMaterial({ map: tntSideTexture }),
  new THREE.MeshLambertMaterial({ map: tntSideTexture }),
  new THREE.MeshLambertMaterial({ map: tntTopTexture }),
  new THREE.MeshLambertMaterial({ map: tntTopTexture }),
  new THREE.MeshLambertMaterial({ map: tntSideTexture }),
  new THREE.MeshLambertMaterial({ map: tntSideTexture })
];

export const magmaMaterial = new THREE.MeshLambertMaterial({
  map: magmaTexture,
  emissive: new THREE.Color(0xef4444),
  emissiveIntensity: 0.6
});

export const netherrackMaterial = new THREE.MeshLambertMaterial({ map: netherrackTexture });

export const crystalMaterial = new THREE.MeshLambertMaterial({
  map: crystalTexture,
  emissive: new THREE.Color(0x9333ea),
  emissiveIntensity: 0.5
});

export const sandMaterial = new THREE.MeshLambertMaterial({ map: sandTexture });

// 15. Ladrillo de Piedra Medieval (Stone Brick)
export const stoneBrickTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#6e737b';
  ctx.fillRect(0, 0, 16, 16);
  const shades = ['#5a5f66', '#7d828a', '#63686f', '#898e96'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.35) {
        ctx.fillStyle = shades[Math.floor(Math.random() * shades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ctx.fillStyle = '#3c4047';
  ctx.fillRect(0, 7, 16, 1);
  ctx.fillRect(0, 15, 16, 1);
  ctx.fillRect(7, 0, 1, 7);
  ctx.fillRect(15, 8, 1, 7);
});
export const stoneBrickMaterial = new THREE.MeshLambertMaterial({ map: stoneBrickTexture });

// 16. Tablones de Madera (Wood Planks)
export const planksTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#a47e4f';
  ctx.fillRect(0, 0, 16, 16);
  const plankShades = ['#946f43', '#b38d5b', '#876339'];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (Math.random() > 0.45) {
        ctx.fillStyle = plankShades[Math.floor(Math.random() * plankShades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ctx.fillStyle = '#5e4324';
  for (let y = 3; y < 16; y += 4) ctx.fillRect(0, y, 16, 1);
  ctx.fillRect(5, 0, 1, 4);
  ctx.fillRect(12, 4, 1, 4);
  ctx.fillRect(3, 8, 1, 4);
  ctx.fillRect(10, 12, 1, 4);
});
export const planksMaterial = new THREE.MeshLambertMaterial({ map: planksTexture });

// 17. Hojas de Cerezo Rosadas (Cherry / Sakura Leaves)
export const cherryLeavesTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(0, 0, 16, 16);
  const cherryShades = ['#ec4899', '#f9a8d4', '#fbcfe8', '#db2777', '#fdf2f8'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      ctx.fillStyle = cherryShades[Math.floor(Math.random() * cherryShades.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
});
export const cherryLeavesMaterial = new THREE.MeshLambertMaterial({
  map: cherryLeavesTexture,
  emissive: new THREE.Color(0x4a042e),
  emissiveIntensity: 0.22
});

// 18. Agua Cristalina (Water)
export const waterTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(0, 0, 16, 16);
  const waterShades = ['#3b82f6', '#60a5fa', '#1d4ed8', '#93c5fd'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      if (Math.random() > 0.35) {
        ctx.fillStyle = waterShades[Math.floor(Math.random() * waterShades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
});
export const waterMaterial = new THREE.MeshLambertMaterial({
  map: waterTexture,
  transparent: true,
  opacity: 0.72,
  emissive: new THREE.Color(0x0ea5e9),
  emissiveIntensity: 0.15
});

// 19. Bloque de Oro (Gold Block)
export const goldTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 16, 16);
  const goldShades = ['#eab308', '#fde047', '#ca8a04', '#fef08a'];
  for (let x = 1; x < 15; x++) {
    for (let y = 1; y < 15; y++) {
      if (Math.random() > 0.4) {
        ctx.fillStyle = goldShades[Math.floor(Math.random() * goldShades.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  ctx.strokeStyle = '#a16207';
  ctx.strokeRect(0, 0, 16, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(3, 3, 2, 2);
});
export const goldMaterial = new THREE.MeshLambertMaterial({
  map: goldTexture,
  emissive: new THREE.Color(0x422006),
  emissiveIntensity: 0.25
});

// 20. Cofre de Tesoro (Chest)
export const chestFrontTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#854d0e';
  ctx.fillRect(0, 0, 16, 16);
  ctx.strokeStyle = '#291704';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 14, 14);
  ctx.fillStyle = '#291704';
  ctx.fillRect(1, 5, 14, 2);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(6, 4, 4, 4);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(7, 5, 2, 2);
});
export const chestSideTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#854d0e';
  ctx.fillRect(0, 0, 16, 16);
  ctx.strokeStyle = '#291704';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 14, 14);
  ctx.fillStyle = '#291704';
  ctx.fillRect(1, 5, 14, 2);
});
export const chestMaterials = [
  new THREE.MeshLambertMaterial({ map: chestSideTexture }),
  new THREE.MeshLambertMaterial({ map: chestSideTexture }),
  new THREE.MeshLambertMaterial({ map: chestSideTexture }),
  new THREE.MeshLambertMaterial({ map: chestSideTexture }),
  new THREE.MeshLambertMaterial({ map: chestFrontTexture }),
  new THREE.MeshLambertMaterial({ map: chestSideTexture })
];

// 21. Piedra Luminosa (Glowstone / Farol)
export const glowstoneTexture = createPixelCanvas((ctx) => {
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 16, 16);
  const glowShades = ['#fef08a', '#fde047', '#fbbf24', '#d97706', '#ffffff'];
  for (let x = 0; x < 16; x++) {
    for (let y = 0; y < 16; y++) {
      ctx.fillStyle = glowShades[Math.floor(Math.random() * glowShades.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
});
export const glowstoneMaterial = new THREE.MeshLambertMaterial({
  map: glowstoneTexture,
  emissive: new THREE.Color(0xfbbf24),
  emissiveIntensity: 0.75
});
