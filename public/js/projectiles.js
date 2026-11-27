import * as THREE from 'three';
import { sounds } from './audio.js';

/**
 * SISTEMA AVANZADO DE PROYECTILES Y DISPAROS BALÍSTICOS 3D
 * - Zumbido acústico de proyectiles en vuelo (Bullet Whizz).
 * - Iluminación dinámica de detonación: luz ígnea temporal que ilumina el entorno.
 * - Destrucción en radio esférico con partículas y descarte de bloques.
 */

export class ProjectileSystem {
  constructor(scene, world, particles) {
    this.scene = scene;
    this.world = world;
    this.particles = particles;
    this.projectiles = [];
    this.explosionFlashes = [];

    this.projGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    this.projMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  }

  spawn(origin, direction) {
    const mesh = new THREE.Mesh(this.projGeo, this.projMat);
    mesh.position.copy(origin).addScaledVector(direction, 0.8);

    const speed = 40.0;
    const velocity = direction.clone().normalize().multiplyScalar(speed);

    this.scene.add(mesh);
    this.projectiles.push({
      mesh,
      velocity,
      age: 0,
      maxAge: 4.0,
      whizzPlayed: false
    });

    sounds.playShootSound();
  }

  // Crea un destello de luz dinámico en el lugar de la explosión
  createExplosionFlash(x, y, z) {
    const light = new THREE.PointLight(0xff6600, 3.5, 18, 1.2);
    light.position.set(x, y + 0.5, z);
    this.scene.add(light);

    this.explosionFlashes.push({
      light,
      age: 0,
      lifetime: 0.35
    });
  }

  explode(x, y, z, radius = 2.6) {
    const cx = Math.floor(x);
    const cy = Math.floor(y);
    const cz = Math.floor(z);

    // Sonido con eco profundo, partículas y destello de luz dinámico
    sounds.playExplosionSound();
    this.particles.spawnExplosion(cx, cy, cz);
    this.createExplosionFlash(x, y, z);

    // Destrucción esférica de bloques
    const rCeil = Math.ceil(radius);
    for (let dx = -rCeil; dx <= rCeil; dx++) {
      for (let dy = -rCeil; dy <= rCeil; dy++) {
        for (let dz = -rCeil; dz <= rCeil; dz++) {
          const distSq = dx * dx + dy * dy + dz * dz;
          if (distSq <= radius * radius) {
            const bx = cx + dx;
            const by = cy + dy;
            const bz = cz + dz;

            // La obsidiana es resistente a explosiones
            const targetType = this.world.getBlock(bx, by, bz);
            if (targetType !== 7) { // 7 = OBSIDIAN
              this.world.destroyBlock(bx, by, bz);
            }
          }
        }
      }
    }
  }

  update(delta) {
    const gravity = 12.0;

    // 1. Actualizar luces dinámicas de explosión
    for (let i = this.explosionFlashes.length - 1; i >= 0; i--) {
      const flash = this.explosionFlashes[i];
      flash.age += delta;

      // Atenuar intensidad de luz progresivamente
      const remaining = Math.max(0, 1 - (flash.age / flash.lifetime));
      flash.light.intensity = 3.5 * remaining;

      if (flash.age >= flash.lifetime) {
        this.scene.remove(flash.light);
        flash.light.dispose();
        this.explosionFlashes.splice(i, 1);
      }
    }

    // 2. Actualizar proyectiles balísticos
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.age += delta;

      // Sonido de zumbido balístico al segundo de vuelo
      if (!proj.whizzPlayed && proj.age > 0.08) {
        sounds.playBulletWhizz();
        proj.whizzPlayed = true;
      }

      proj.velocity.y -= gravity * delta;

      const currentPos = proj.mesh.position.clone();
      const moveStep = proj.velocity.clone().multiplyScalar(delta);
      const nextPos = currentPos.clone().add(moveStep);

      const blockX = Math.floor(nextPos.x);
      const blockY = Math.floor(nextPos.y);
      const blockZ = Math.floor(nextPos.z);

      if (this.world.isSolid(blockX, blockY, blockZ) || nextPos.y <= 0) {
        this.explode(nextPos.x, nextPos.y, nextPos.z);
        this.scene.remove(proj.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      proj.mesh.position.copy(nextPos);
      proj.mesh.rotation.x += delta * 12;
      proj.mesh.rotation.y += delta * 14;

      if (proj.age >= proj.maxAge) {
        this.explode(proj.mesh.position.x, proj.mesh.position.y, proj.mesh.position.z);
        this.scene.remove(proj.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }
}
