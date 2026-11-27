import * as THREE from 'three';
import { sounds } from './audio.js';

/**
 * SISTEMA DE AIRDROPS (CAJAS DE SUMINISTROS CON PARACAÍDAS VOXEL)
 * - Caída física desde el cielo con paracaídas tridimensional.
 * - Columna de humo/bengala para orientación visual a distancia.
 * - Apertura por proximidad que otorga Bloques de Diamante y Mega TNT al jugador.
 */

export class AirdropSystem {
  constructor(scene, world, particles, onLootClaimed) {
    this.scene = scene;
    this.world = world;
    this.particles = particles;
    this.onLootClaimed = onLootClaimed;

    this.airdrops = [];
    this.spawnTimer = 0;
    this.spawnInterval = 55.0; // Aparece un nuevo airdrop cada 55 segundos
  }

  // Invocar un nuevo Airdrop en una posición aleatoria cercana al jugador
  spawnAirdrop(playerPos) {
    const offsetX = (Math.random() - 0.5) * 35.0;
    const offsetZ = (Math.random() - 0.5) * 35.0;
    const targetX = Math.floor(playerPos.x + offsetX);
    const targetZ = Math.floor(playerPos.z + offsetZ);

    const group = new THREE.Group();
    group.position.set(targetX, 58, targetZ);

    // 1. Caja de suministros Voxel (Militar / Reforzada con franjas)
    const crateGeo = new THREE.BoxGeometry(1.2, 1.2, 1.2);
    const crateMat = new THREE.MeshLambertMaterial({ color: 0x991b1b }); // Rojo intenso
    const crate = new THREE.Mesh(crateGeo, crateMat);
    crate.castShadow = true;
    group.add(crate);

    // Borde amarillo de peligro
    const rimGeo = new THREE.BoxGeometry(1.24, 0.25, 1.24);
    const rimMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    group.add(rim);

    // 2. Paracaídas Voxel (Cúpula estilizada blanca y azul)
    const chuteGroup = new THREE.Group();
    chuteGroup.position.set(0, 2.5, 0);

    const chuteGeo = new THREE.BoxGeometry(3.2, 0.4, 3.2);
    const chuteMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8 });
    const chute = new THREE.Mesh(chuteGeo, chuteMat);
    chuteGroup.add(chute);

    // Cuerdas del paracaídas (Líneas finas)
    const lineGeo = new THREE.CylinderGeometry(0.02, 0.02, 2.0);
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const line1 = new THREE.Mesh(lineGeo, lineMat);
    line1.position.set(1.0, -1.0, 1.0);
    line1.rotation.z = 0.2;
    chuteGroup.add(line1);

    const line2 = new THREE.Mesh(lineGeo, lineMat);
    line2.position.set(-1.0, -1.0, -1.0);
    line2.rotation.z = -0.2;
    chuteGroup.add(line2);

    group.add(chuteGroup);

    // 3. Haz de luz / Baliza de señal vertical
    const beaconGeo = new THREE.CylinderGeometry(0.12, 0.12, 80);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.45
    });
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(0, 40, 0);
    beacon.visible = false;
    group.add(beacon);

    this.scene.add(group);

    this.airdrops.push({
      group,
      chuteGroup,
      beacon,
      hasLanded: false,
      fallSpeed: 3.2,
      targetGroundY: this.world.getSurfaceY(targetX, targetZ, 45) + 0.6,
      swayTimer: Math.random() * Math.PI
    });

    sounds.playAirdropSiren();

    if (this.onLootClaimed) {
      this.onLootClaimed({
        type: 'INCOMING',
        message: `📦 ¡Atención! Airdrop de suministros cayendo en las coordenadas (${targetX}, ${targetZ})`
      });
    }
  }

  update(delta, playerPos) {
    this.spawnTimer += delta;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      this.spawnAirdrop(playerPos);
    }

    for (let i = this.airdrops.length - 1; i >= 0; i--) {
      const drop = this.airdrops[i];

      if (!drop.hasLanded) {
        // Descenso fluido con bamboleo aerodinámico
        drop.swayTimer += delta * 2.2;
        drop.group.position.y -= drop.fallSpeed * delta;
        drop.group.rotation.z = Math.sin(drop.swayTimer) * 0.08;
        drop.group.rotation.x = Math.cos(drop.swayTimer * 0.8) * 0.06;

        // Comprobar contacto con el terreno
        if (drop.group.position.y <= drop.targetGroundY) {
          drop.group.position.y = drop.targetGroundY;
          drop.hasLanded = true;
          drop.group.rotation.set(0, 0, 0);

          // Desprender paracaídas y encender baliza luminosa
          drop.chuteGroup.visible = false;
          drop.beacon.visible = true;
          sounds.playPlaceSound();
        }
      } else {
        // Rotación sutil de la baliza de luz
        drop.beacon.rotation.y += delta * 1.5;

        // Detección de proximidad del jugador (< 2.4 metros)
        const dist = drop.group.position.distanceTo(playerPos);
        if (dist < 2.4) {
          // Reclamar botín
          sounds.playAirdropLoot();
          this.particles.spawnExplosion(
            drop.group.position.x,
            drop.group.position.y,
            drop.group.position.z
          );

          if (this.onLootClaimed) {
            this.onLootClaimed({
              type: 'CLAIMED',
              message: '🎁 ¡AIRDROP RECLAMADO! Has obtenido Bloques de Diamante 💎 y Mega TNT 🧨'
            });
          }

          this.scene.remove(drop.group);
          this.airdrops.splice(i, 1);
        }
      }
    }
  }
}
