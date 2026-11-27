import * as THREE from 'three';

/**
 * SISTEMA AVANZADO DE PARTÍCULAS 3D (CALIDAD 10/10)
 * Gestiona escombros de minado y explosiones dinámicas con fuego y humo.
 */

export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.debrisGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    this.smokeGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
    this.xpGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    this.beamGeo = new THREE.BoxGeometry(0.15, 6.0, 0.15);
    this.matCache = new Map();
  }

  getCachedMat(color, isBasic = true, opacity = 1.0) {
    const key = `${color}_${isBasic}_${opacity}`;
    if (!this.matCache.has(key)) {
      const mat = isBasic
        ? new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity })
        : new THREE.MeshLambertMaterial({ color });
      this.matCache.set(key, mat);
    }
    return this.matCache.get(key);
  }

  // Escombros de bloques al minar
  spawnBlockDebris(x, y, z, blockColor = 0x866043) {
    const mat = this.getCachedMat(blockColor, false, 1.0);
    const count = 10;

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.debrisGeo, mat);
      mesh.position.set(
        x + 0.5 + (Math.random() - 0.5) * 0.6,
        y + 0.5 + (Math.random() - 0.5) * 0.6,
        z + 0.5 + (Math.random() - 0.5) * 0.6
      );

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 4.0,
        Math.random() * 3.5 + 1.5,
        (Math.random() - 0.5) * 4.0
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity,
        gravity: 22.0,
        lifetime: 0.6 + Math.random() * 0.3,
        age: 0
      });
    }
  }

  // Polvo sutil al caminar o correr
  spawnDust(x, y, z) {
    const mat = this.getCachedMat(0xcbd5e1, true, 0.55);
    for (let i = 0; i < 3; i++) {
      const mesh = new THREE.Mesh(this.debrisGeo, mat);
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.4,
        y + 0.08,
        z + (Math.random() - 0.5) * 0.4
      );
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 0.9, 0.8 + Math.random() * 0.7, (Math.random() - 0.5) * 0.9),
        gravity: 1.5,
        lifetime: 0.35 + Math.random() * 0.15,
        age: 0
      });
    }
  }

  // Salpicaduras de agua al entrar o nadar
  spawnSplash(x, y, z) {
    const colors = [0x38bdf8, 0x60a5fa, 0xe0f2fe];
    for (let i = 0; i < 10; i++) {
      const mat = this.getCachedMat(colors[i % colors.length], true, 0.85);
      const mesh = new THREE.Mesh(this.debrisGeo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 0.6, y + 0.2, z + (Math.random() - 0.5) * 0.6);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3((Math.random() - 0.5) * 3.2, 2.5 + Math.random() * 2.5, (Math.random() - 0.5) * 3.2),
        gravity: 16.0,
        lifetime: 0.45 + Math.random() * 0.2,
        age: 0
      });
    }
  }

  // Explosión con fuego, destellos y nubes de humo expansivas
  spawnExplosion(x, y, z) {
    const fireColors = [0xff4500, 0xffa500, 0xffd700, 0xff2200];
    const smokeColors = [0x555555, 0x777777, 0x333333];

    // 1. Partículas de fuego y metralla ardiente
    for (let i = 0; i < 28; i++) {
      const color = fireColors[Math.floor(Math.random() * fireColors.length)];
      const mat = this.getCachedMat(color, true, 1.0);
      const mesh = new THREE.Mesh(this.debrisGeo, mat);

      mesh.position.set(x + 0.5, y + 0.5, z + 0.5);

      const angle = Math.random() * Math.PI * 2;
      const elevation = (Math.random() - 0.2) * Math.PI;
      const speed = Math.random() * 9.0 + 4.0;

      const velocity = new THREE.Vector3(
        Math.cos(angle) * Math.cos(elevation) * speed,
        Math.sin(elevation) * speed + 2.0,
        Math.sin(angle) * Math.cos(elevation) * speed
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity,
        gravity: 18.0,
        lifetime: 0.5 + Math.random() * 0.4,
        age: 0
      });
    }

    // 2. Nube de humo espeso que asciende lentamente
    for (let i = 0; i < 16; i++) {
      const color = smokeColors[Math.floor(Math.random() * smokeColors.length)];
      const mat = this.getCachedMat(color, true, 0.8);
      const mesh = new THREE.Mesh(this.smokeGeo, mat);

      mesh.position.set(
        x + 0.5 + (Math.random() - 0.5) * 0.8,
        y + 0.5 + (Math.random() - 0.5) * 0.8,
        z + 0.5 + (Math.random() - 0.5) * 0.8
      );

      const velocity = new THREE.Vector3(
        (Math.random() - 0.5) * 2.0,
        Math.random() * 2.5 + 1.2,
        (Math.random() - 0.5) * 2.0
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity,
        gravity: -2.0, // Flota hacia arriba
        lifetime: 0.8 + Math.random() * 0.5,
        age: 0
      });
    }
  }

  // Partículas de Orbes de Experiencia (XP verdes y doradas flotantes)
  spawnXpOrbs(x, y, z, count = 30) {
    const xpColors = [0x55ff55, 0x88ff00, 0xffff55, 0x00ff88];

    for (let i = 0; i < count; i++) {
      const color = xpColors[Math.floor(Math.random() * xpColors.length)];
      const mat = this.getCachedMat(color, true, 1.0);
      const mesh = new THREE.Mesh(this.xpGeo, mat);

      mesh.position.set(
        x + 0.5 + (Math.random() - 0.5) * 1.5,
        y + 1.0 + (Math.random() - 0.5) * 1.0,
        z + 0.5 + (Math.random() - 0.5) * 1.5
      );

      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 3.5 + 1.0;

      const velocity = new THREE.Vector3(
        Math.cos(angle) * speed,
        Math.random() * 4.0 + 2.5,
        Math.sin(angle) * speed
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity,
        gravity: 4.0, // Flotan casi ingrávidos
        lifetime: 1.8 + Math.random() * 0.8,
        age: 0,
        isXp: true
      });
    }
  }

  // Animación de muerte épica de Jefe estilo Ender Dragon de Minecraft
  spawnBossDeathAnimation(x, y, z) {
    // 1. Múltiples explosiones radiales encadenadas
    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        this.spawnExplosion(
          x + (Math.random() - 0.5) * 2.5,
          y + 1.2 + (Math.random() - 0.5) * 2.0,
          z + (Math.random() - 0.5) * 2.5
        );
      }, i * 180);
    }

    // 2. Rayos de luz ascendentes (Ender Dragon death beams)
    const beamColors = [0xd946ef, 0xa855f7, 0xfacc15, 0x38bdf8, 0xffffff];

    for (let b = 0; b < 12; b++) {
      const color = beamColors[b % beamColors.length];
      const beamMat = this.getCachedMat(color, true, 0.95);
      const beamMesh = new THREE.Mesh(this.beamGeo, beamMat);
      beamMesh.position.set(
        x + (Math.random() - 0.5) * 2.0,
        y + 3.0,
        z + (Math.random() - 0.5) * 2.0
      );
      beamMesh.rotation.x = (Math.random() - 0.5) * 0.5;
      beamMesh.rotation.z = (Math.random() - 0.5) * 0.5;

      this.scene.add(beamMesh);
      this.particles.push({
        mesh: beamMesh,
        velocity: new THREE.Vector3(0, 4.0 + Math.random() * 3.0, 0),
        gravity: -5.0, // Acelera hacia el firmamento
        lifetime: 2.2,
        age: 0
      });
    }

    // 3. Cascada inmensa de orbes de experiencia (XP)
    setTimeout(() => {
      this.spawnXpOrbs(x, y + 1.0, z, 50);
    }, 400);
  }

  update(delta) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += delta;

      if (p.age >= p.lifetime) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }

      p.velocity.y -= p.gravity * delta;
      p.mesh.position.addScaledVector(p.velocity, delta);

      // Reducción gradual de escala
      const scale = Math.max(0.01, 1 - (p.age / p.lifetime));
      p.mesh.scale.set(scale, scale, scale);
    }
  }
}
