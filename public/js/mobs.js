import * as THREE from 'three';
import { sounds } from './audio.js';

/**
 * SISTEMA AVANZADO DE CRIATURAS Y ENEMIGOS VOXEL CON IA Y COLISIONES REALES
 * Incluye:
 * 1. ZOMBI NOCTURNO: Persecución cuerpo a cuerpo.
 * 2. ESQUELETO ARQUERO: Mantiene distancia táctica y dispara flechas 3D.
 * 3. CREEPER: Se aproxima, activa mecha con siseo y parpadeo blanco, y detona.
 * 4. ARAÑA DE CUEVA: 8 patas animadas y salto de embestida.
 * 5. ENDERMAN: Alto, veloz, con teletransporte al recibir daño o acercarse.
 * 6. CABALLERO DEL CIELO: Enemigo especial de las Islas Flotantes.
 * 7. JEFES (GUARDIÁN TITÁNICO y REY ESPECTRAL DEL CIELO): Con barra de vida y habilidades.
 */

export class MobSystem {
  constructor(scene, world, particles, onMobDefeated, onPlayerDamage, onBossHealthUpdate) {
    this.scene = scene;
    this.world = world;
    this.particles = particles;
    this.onMobDefeated = onMobDefeated;
    this.onPlayerDamage = onPlayerDamage;
    this.onBossHealthUpdate = onBossHealthUpdate;
    this.onMobDamaged = null; // Callback opcional para números de daño flotantes

    this.mobs = [];
    this.enemyProjectiles = [];
    this.spawnTimer = 0;
    this.maxMobs = 9;

    // Geometrías compartidas cacheadas (optimización de memoria)
    this.arrowGeo = new THREE.BoxGeometry(0.1, 0.1, 0.55);
    this.arrowMat = new THREE.MeshBasicMaterial({ color: 0xe5e7eb });
    this.eyeGeo = new THREE.BoxGeometry(0.1, 0.08, 0.04);
    this.hpBgGeo = new THREE.PlaneGeometry(0.95, 0.13);
    this.hpBgMat = new THREE.MeshBasicMaterial({ color: 0x111827, side: THREE.DoubleSide });
    this.hpFillGeo = new THREE.PlaneGeometry(0.9, 0.09);
  }

  // Helper para crear materiales independientes por mob (para permitir destello de daño individual)
  mat(color, emissive = 0x000000) {
    return new THREE.MeshLambertMaterial({ color, emissive });
  }

  // Libera geometrías y materiales propios de un mob al eliminarlo (sin tocar recursos compartidos)
  disposeMobMesh(group) {
    if (!group) return;
    group.traverse((child) => {
      if (child.isMesh) {
        if (
          child.geometry &&
          child.geometry !== this.eyeGeo &&
          child.geometry !== this.arrowGeo &&
          child.geometry !== this.hpBgGeo &&
          child.geometry !== this.hpFillGeo
        ) {
          child.geometry.dispose();
        }
        if (child.material && child.material !== this.arrowMat && child.material !== this.hpBgMat) {
          if (Array.isArray(child.material)) {
            child.material.forEach((m) => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      }
    });
  }

  // 1. ZOMBI NOCTURNO
  createZombieMesh() {
    const group = new THREE.Group();
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), this.mat(0x22c55e));
    head.position.set(0, 1.45, 0);
    group.add(head);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const eyeL = new THREE.Mesh(this.eyeGeo, eyeMat);
    eyeL.position.set(-0.14, 1.48, 0.26);
    const eyeR = new THREE.Mesh(this.eyeGeo, eyeMat);
    eyeR.position.set(0.14, 1.48, 0.26);
    group.add(eyeL, eyeR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.28), this.mat(0x0284c7));
    torso.position.set(0, 0.9, 0);
    group.add(torso);

    const armGeo = new THREE.BoxGeometry(0.16, 0.6, 0.16);
    const armL = new THREE.Mesh(armGeo, this.mat(0x22c55e));
    armL.position.set(-0.35, 1.0, 0.25);
    armL.rotation.x = Math.PI / 2;
    const armR = new THREE.Mesh(armGeo, this.mat(0x22c55e));
    armR.position.set(0.35, 1.0, 0.25);
    armR.rotation.x = Math.PI / 2;
    group.add(armL, armR);

    const legGeo = new THREE.BoxGeometry(0.18, 0.6, 0.18);
    const legL = new THREE.Mesh(legGeo, this.mat(0x1e3a8a));
    legL.position.set(-0.14, 0.3, 0);
    const legR = new THREE.Mesh(legGeo, this.mat(0x1e3a8a));
    legR.position.set(0.14, 0.3, 0);
    group.add(legL, legR);

    group.userData = { type: 'ZOMBIE', legL, legR, head, torso, armL, armR };
    return group;
  }

  // 2. ESQUELETO ARQUERO
  createSkeletonMesh() {
    const group = new THREE.Group();
    const boneMat = () => this.mat(0xe5e7eb);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), boneMat());
    head.position.set(0, 1.45, 0);
    group.add(head);

    const darkMat = new THREE.MeshBasicMaterial({ color: 0x18181b });
    const eyeL = new THREE.Mesh(this.eyeGeo, darkMat);
    eyeL.position.set(-0.12, 1.48, 0.25);
    const eyeR = new THREE.Mesh(this.eyeGeo, darkMat);
    eyeR.position.set(0.12, 1.48, 0.25);
    group.add(eyeL, eyeR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.65, 0.24), this.mat(0xd1d5db));
    torso.position.set(0, 0.9, 0);
    group.add(torso);

    const armGeo = new THREE.BoxGeometry(0.12, 0.6, 0.12);
    const armL = new THREE.Mesh(armGeo, boneMat());
    armL.position.set(-0.3, 1.0, 0.2);
    armL.rotation.x = Math.PI / 2.2;
    const armR = new THREE.Mesh(armGeo, boneMat());
    armR.position.set(0.3, 1.0, 0.25);
    armR.rotation.x = Math.PI / 2;
    group.add(armL, armR);

    // Arco en la mano derecha
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.12), this.mat(0x78350f));
    bow.position.set(0.3, 1.02, 0.55);
    group.add(bow);

    const legGeo = new THREE.BoxGeometry(0.13, 0.6, 0.13);
    const legL = new THREE.Mesh(legGeo, boneMat());
    legL.position.set(-0.13, 0.3, 0);
    const legR = new THREE.Mesh(legGeo, boneMat());
    legR.position.set(0.13, 0.3, 0);
    group.add(legL, legR);

    group.userData = { type: 'SKELETON', legL, legR, armL, armR, head };
    return group;
  }

  // 3. CREEPER EXPLOSIVO
  createCreeperMesh() {
    const group = new THREE.Group();
    const creeperGreen = () => this.mat(0x16a34a);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), creeperGreen());
    head.position.set(0, 1.38, 0);
    group.add(head);

    const faceMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04), faceMat);
    eyeL.position.set(-0.13, 1.44, 0.26);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.04), faceMat);
    eyeR.position.set(0.13, 1.44, 0.26);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.04), faceMat);
    mouth.position.set(0, 1.26, 0.26);
    group.add(eyeL, eyeR, mouth);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.32), this.mat(0x15803d));
    torso.position.set(0, 0.78, 0);
    group.add(torso);

    // 4 patas cortas características
    const legGeo = new THREE.BoxGeometry(0.2, 0.42, 0.2);
    const legFL = new THREE.Mesh(legGeo, creeperGreen());
    legFL.position.set(-0.14, 0.21, 0.16);
    const legFR = new THREE.Mesh(legGeo, creeperGreen());
    legFR.position.set(0.14, 0.21, 0.16);
    const legBL = new THREE.Mesh(legGeo, creeperGreen());
    legBL.position.set(-0.14, 0.21, -0.16);
    const legBR = new THREE.Mesh(legGeo, creeperGreen());
    legBR.position.set(0.14, 0.21, -0.16);
    group.add(legFL, legFR, legBL, legBR);

    group.userData = { type: 'CREEPER', legFL, legFR, legBL, legBR, torso, head };
    return group;
  }

  // 4. ARAÑA DE CUEVA
  createSpiderMesh() {
    const group = new THREE.Group();
    const spiderMat = () => this.mat(0x18181b);

    const abdomen = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.8), spiderMat());
    abdomen.position.set(0, 0.45, -0.4);
    group.add(abdomen);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.45), spiderMat());
    head.position.set(0, 0.4, 0.2);
    group.add(head);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    for (let i = -2; i <= 2; i++) {
      if (i === 0) continue;
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.04), eyeMat);
      eye.position.set(i * 0.08, 0.42, 0.44);
      group.add(eye);
    }

    const legs = [];
    const legGeo = new THREE.BoxGeometry(0.08, 0.08, 0.65);
    for (let side = -1; side <= 1; side += 2) {
      for (let j = 0; j < 4; j++) {
        const leg = new THREE.Mesh(legGeo, this.mat(0x27272a));
        const zOffset = (j - 1.5) * 0.22;
        leg.position.set(side * 0.45, 0.25, zOffset);
        leg.rotation.y = (side * Math.PI) / 3 + (j * 0.15 - 0.2);
        leg.rotation.z = side * 0.35;
        group.add(leg);
        legs.push(leg);
      }
    }

    group.userData = { type: 'SPIDER', legs, head, abdomen };
    return group;
  }

  // 5. ENDERMAN
  createEndermanMesh() {
    const group = new THREE.Group();
    const darkMat = () => this.mat(0x09090b);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), darkMat());
    head.position.set(0, 2.3, 0);
    group.add(head);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd946ef });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.04), eyeMat);
    eyeL.position.set(-0.13, 2.32, 0.25);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.04), eyeMat);
    eyeR.position.set(0.13, 2.32, 0.25);
    group.add(eyeL, eyeR);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.26), darkMat());
    torso.position.set(0, 1.68, 0);
    group.add(torso);

    const armGeo = new THREE.BoxGeometry(0.12, 1.15, 0.12);
    const armL = new THREE.Mesh(armGeo, darkMat());
    armL.position.set(-0.31, 1.4, 0);
    const armR = new THREE.Mesh(armGeo, darkMat());
    armR.position.set(0.31, 1.4, 0);
    group.add(armL, armR);

    const legGeo = new THREE.BoxGeometry(0.12, 1.3, 0.12);
    const legL = new THREE.Mesh(legGeo, darkMat());
    legL.position.set(-0.13, 0.65, 0);
    const legR = new THREE.Mesh(legGeo, darkMat());
    legR.position.set(0.13, 0.65, 0);
    group.add(legL, legR);

    group.userData = { type: 'ENDERMAN', legL, legR, armL, armR, head };
    return group;
  }

  // 6. CABALLERO DEL CIELO (Especial de Islas Flotantes)
  createSkyKnightMesh() {
    const group = new THREE.Group();
    const armorMat = () => this.mat(0x38bdf8, 0x0369a1);
    const goldMat = () => this.mat(0xfacc15, 0x713f12);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), armorMat());
    head.position.set(0, 1.48, 0);
    group.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.04), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    visor.position.set(0, 1.48, 0.26);
    group.add(visor);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.7, 0.3), armorMat());
    torso.position.set(0, 0.9, 0);
    group.add(torso);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.34), goldMat());
    crest.position.set(0, 1.0, 0);
    group.add(crest);

    const armGeo = new THREE.BoxGeometry(0.18, 0.6, 0.18);
    const armL = new THREE.Mesh(armGeo, armorMat());
    armL.position.set(-0.38, 0.95, 0);
    const armR = new THREE.Mesh(armGeo, armorMat());
    armR.position.set(0.38, 0.95, 0.15);
    armR.rotation.x = -0.5;
    group.add(armL, armR);

    // Espada dorada
    const sword = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.1), goldMat());
    sword.position.set(0.38, 0.9, 0.55);
    sword.rotation.x = Math.PI / 3;
    group.add(sword);

    const legGeo = new THREE.BoxGeometry(0.2, 0.58, 0.2);
    const legL = new THREE.Mesh(legGeo, armorMat());
    legL.position.set(-0.14, 0.29, 0);
    const legR = new THREE.Mesh(legGeo, armorMat());
    legR.position.set(0.14, 0.29, 0);
    group.add(legL, legR);

    group.userData = { type: 'SKY_KNIGHT', legL, legR, armL, armR, head };
    return group;
  }

  // 7. JEFE: GUARDIÁN DEL PORTAL / REY ESPECTRAL DEL CIELO
  createGuardianMesh(isSkyBoss = false) {
    const group = new THREE.Group();
    const bodyColor = isSkyBoss ? 0x0284c7 : 0x100c1e;
    const coreColor = isSkyBoss ? 0xfacc15 : 0xec4899;
    const eyeColor = isSkyBoss ? 0xfef08a : 0xa855f7;

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 0.7), this.mat(bodyColor));
    body.position.set(0, 1.8, 0);
    group.add(body);

    const core = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.2), new THREE.MeshBasicMaterial({ color: coreColor }));
    core.position.set(0, 1.9, 0.36);
    group.add(core);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.6), this.mat(bodyColor));
    head.position.set(0, 2.7, 0);
    group.add(head);

    if (isSkyBoss) {
      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.66), this.mat(0xfacc15, 0x713f12));
      crown.position.set(0, 3.08, 0);
      group.add(crown);
    }

    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.04), eyeMat);
    eyeL.position.set(-0.18, 2.75, 0.32);
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.04), eyeMat);
    eyeR.position.set(0.18, 2.75, 0.32);
    group.add(eyeL, eyeR);

    const armGeo = new THREE.BoxGeometry(0.35, 1.2, 0.35);
    const armL = new THREE.Mesh(armGeo, this.mat(bodyColor));
    armL.position.set(-0.85, 1.8, 0);
    const armR = new THREE.Mesh(armGeo, this.mat(bodyColor));
    armR.position.set(0.85, 1.8, 0);
    group.add(armL, armR);

    const legGeo = new THREE.BoxGeometry(0.4, 1.1, 0.4);
    const legL = new THREE.Mesh(legGeo, this.mat(bodyColor));
    legL.position.set(-0.35, 0.55, 0);
    const legR = new THREE.Mesh(legGeo, this.mat(bodyColor));
    legR.position.set(0.35, 0.55, 0);
    group.add(legL, legR);

    group.userData = { type: 'GUARDIAN', legL, legR, armL, armR, body, core, isSkyBoss };
    return group;
  }

  // Genera un monstruo según bioma y momento del día
  spawnMob(playerPos, currentBiome, isNight) {
    if (this.mobs.length >= this.maxMobs) return;

    let mobType = 'ZOMBIE';
    if (currentBiome === 'SKY_ISLANDS') {
      const r = Math.random();
      mobType = r < 0.45 ? 'SKY_KNIGHT' : r < 0.72 ? 'SKELETON' : r < 0.88 ? 'CREEPER' : 'ENDERMAN';
    } else if (currentBiome === 'VOLCANIC' || currentBiome === 'CRYSTAL_ISLES') {
      const r = Math.random();
      mobType = r < 0.3 ? 'ENDERMAN' : r < 0.6 ? 'SKELETON' : r < 0.85 ? 'SPIDER' : 'GUARDIAN';
    } else if (currentBiome === 'DESERT' || isNight) {
      const r = Math.random();
      mobType = r < 0.3 ? 'ZOMBIE' : r < 0.55 ? 'SKELETON' : r < 0.78 ? 'CREEPER' : r < 0.92 ? 'SPIDER' : 'ENDERMAN';
    } else {
      return; // De día en Overworld no aparecen enemigos
    }

    const angle = Math.random() * Math.PI * 2;
    const distance = 12 + Math.random() * 14;
    const spawnX = Math.floor(playerPos.x + Math.cos(angle) * distance);
    const spawnZ = Math.floor(playerPos.z + Math.sin(angle) * distance);

    // En islas flotantes, verificar que exista suelo sólido debajo para no spawnear en el vacío
    const surfaceY = this.world.getSurfaceY(spawnX, spawnZ, playerPos.y + 8);
    if ((currentBiome === 'SKY_ISLANDS' || currentBiome === 'CRYSTAL_ISLES') && !this.world.isSolid(spawnX, surfaceY, spawnZ)) {
      return;
    }

    this.createAndPushMob(mobType, spawnX + 0.5, surfaceY + 1.0, spawnZ + 0.5);
  }

  createAndPushMob(mobType, x, y, z, isSkyBoss = false) {
    let mesh;
    let health = 3;
    let speed = 3.2;

    switch (mobType) {
      case 'SPIDER':
        mesh = this.createSpiderMesh();
        health = 2;
        speed = 5.0;
        sounds.playSpiderHiss();
        break;
      case 'SKELETON':
        mesh = this.createSkeletonMesh();
        health = 3;
        speed = 3.0;
        break;
      case 'CREEPER':
        mesh = this.createCreeperMesh();
        health = 3;
        speed = 3.4;
        break;
      case 'ENDERMAN':
        mesh = this.createEndermanMesh();
        health = 6;
        speed = 4.3;
        break;
      case 'SKY_KNIGHT':
        mesh = this.createSkyKnightMesh();
        health = 5;
        speed = 3.6;
        break;
      case 'GUARDIAN':
        mesh = this.createGuardianMesh(isSkyBoss);
        health = isSkyBoss ? 32 : 24;
        speed = isSkyBoss ? 2.8 : 2.4;
        sounds.playGuardianSlam();
        if (this.onBossHealthUpdate) {
          this.onBossHealthUpdate(health, health, isSkyBoss ? '👑 REY ESPECTRAL DEL CIELO' : '👑 GUARDIÁN TITÁNICO DEL PORTAL');
        }
        break;
      default:
        mesh = this.createZombieMesh();
        health = 3;
        speed = 3.2;
        sounds.playMonsterGrowl();
    }

    mesh.position.set(x, y, z);
    mesh.frustumCulled = false;

    // Barra de vida flotante sobre enemigos normales
    let hpGroup = null;
    let hpFill = null;
    if (mobType !== 'GUARDIAN') {
      hpGroup = new THREE.Group();
      hpGroup.position.set(0, mobType === 'ENDERMAN' ? 2.85 : 2.1, 0);
      const bg = new THREE.Mesh(this.hpBgGeo, this.hpBgMat);
      hpFill = new THREE.Mesh(this.hpFillGeo, new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide }));
      hpFill.position.z = 0.01;
      hpGroup.add(bg, hpFill);
      hpGroup.visible = false; // Se muestra al recibir daño
      mesh.add(hpGroup);
    }

    this.scene.add(mesh);

    this.mobs.push({
      mesh,
      hpGroup,
      hpFill,
      type: mobType,
      isSkyBoss,
      health,
      maxHealth: health,
      speed,
      attackCooldown: 0,
      animTime: 0,
      isJumping: false,
      velocityY: 0,
      hitFlashTimer: 0,
      fuseTimer: 0,
      isFusing: false
    });
  }

  spawnBoss(playerPos) {
    if (this.mobs.some(m => m.type === 'GUARDIAN')) return;

    const isSky = this.world.currentBiome === 'SKY_ISLANDS';
    const spawnX = Math.floor(playerPos.x + (Math.random() - 0.5) * 10);
    const spawnZ = Math.floor(playerPos.z + (Math.random() - 0.5) * 10);
    const surfaceY = this.world.getSurfaceY(spawnX, spawnZ, playerPos.y + 8);

    this.createAndPushMob('GUARDIAN', spawnX + 0.5, surfaceY + 1.0, spawnZ + 0.5, isSky);
  }

  // Disparo de flecha de Esqueleto
  spawnEnemyArrow(origin, targetPos) {
    const mesh = new THREE.Mesh(this.arrowGeo, this.arrowMat);
    mesh.position.copy(origin);
    mesh.position.y += 1.25;

    const dir = new THREE.Vector3().subVectors(targetPos, mesh.position).normalize();
    mesh.lookAt(targetPos);

    this.scene.add(mesh);
    this.enemyProjectiles.push({
      mesh,
      velocity: dir.multiplyScalar(22.0),
      age: 0,
      maxAge: 3.0
    });
    sounds.playSkeletonShoot();
  }

  // Daño a un monstruo con retroceso y teletransporte de Enderman
  damageMob(index, damage = 1, sourcePosition = null) {
    if (index < 0 || index >= this.mobs.length) return;
    const mob = this.mobs[index];
    mob.health -= damage;

    sounds.playMonsterHit();

    if (this.onMobDamaged) {
      this.onMobDamaged({
        position: mob.mesh.position.clone().add(new THREE.Vector3(0, mob.type === 'GUARDIAN' ? 2.8 : 1.9, 0)),
        damage
      });
    }

    if (mob.hpGroup && mob.hpFill) {
      mob.hpGroup.visible = true;
      const ratio = Math.max(0.01, mob.health / mob.maxHealth);
      mob.hpFill.scale.x = ratio;
      mob.hpFill.position.x = -(1 - ratio) * 0.45;
      mob.hpFill.material.color.setHex(ratio > 0.5 ? 0x22c55e : ratio > 0.25 ? 0xf59e0b : 0xef4444);
    }

    mob.hitFlashTimer = 0.15;
    mob.mesh.traverse((child) => {
      if (child.isMesh && child.material && child.material.emissive) {
        child.material.emissive.setHex(0xff3333);
      }
    });

    if (sourcePosition) {
      const knockDir = new THREE.Vector3().subVectors(mob.mesh.position, sourcePosition);
      knockDir.y = 0;
      if (knockDir.lengthSq() > 0.001) {
        knockDir.normalize();
        const knockDist = mob.type === 'GUARDIAN' ? 0.35 : 0.8;
        const nx = mob.mesh.position.x + knockDir.x * knockDist;
        const nz = mob.mesh.position.z + knockDir.z * knockDist;
        const radius = mob.type === 'GUARDIAN' ? 0.55 : 0.35;
        if (!this.isMobBoxBlocked(nx, mob.mesh.position.y + 0.1, nz, radius, 1.6)) {
          mob.mesh.position.x = nx;
          mob.mesh.position.z = nz;
        }
      }
    }

    // Enderman se teletransporta al recibir daño si sigue vivo
    if (mob.type === 'ENDERMAN' && mob.health > 0 && Math.random() < 0.75) {
      this.teleportEnderman(mob);
    }

    const debrisColor = mob.type === 'GUARDIAN' ? 0x9333ea
      : mob.type === 'SPIDER' ? 0xdc2626
      : mob.type === 'SKELETON' ? 0xe5e7eb
      : mob.type === 'ENDERMAN' ? 0xd946ef
      : mob.type === 'SKY_KNIGHT' ? 0x38bdf8
      : 0x22c55e;

    this.particles.spawnBlockDebris(mob.mesh.position.x, mob.mesh.position.y + 0.8, mob.mesh.position.z, debrisColor);

    if (mob.type === 'GUARDIAN' && this.onBossHealthUpdate) {
      const title = mob.isSkyBoss ? '👑 REY ESPECTRAL DEL CIELO' : '👑 GUARDIÁN TITÁNICO DEL PORTAL';
      this.onBossHealthUpdate(Math.max(0, mob.health), mob.maxHealth, title);
    }

    if (mob.health <= 0) {
      const isBoss = mob.type === 'GUARDIAN';
      if (isBoss) {
        this.particles.spawnBossDeathAnimation(mob.mesh.position.x, mob.mesh.position.y, mob.mesh.position.z);
        if (this.onBossHealthUpdate) {
          this.onBossHealthUpdate(0, mob.maxHealth, '');
        }
      } else {
        this.particles.spawnXpOrbs(mob.mesh.position.x, mob.mesh.position.y, mob.mesh.position.z, 8);
      }

      const dropPos = mob.mesh.position.clone();
      this.scene.remove(mob.mesh);
      this.disposeMobMesh(mob.mesh);
      this.mobs.splice(index, 1);

      if (this.onMobDefeated) {
        const xpMap = { GUARDIAN: 500, ENDERMAN: 90, SKY_KNIGHT: 80, SPIDER: 60, SKELETON: 55, CREEPER: 65, ZOMBIE: 40 };
        this.onMobDefeated({
          type: mob.type,
          isBoss,
          xp: xpMap[mob.type] || 40,
          position: dropPos
        });
      }
    }
  }

  teleportEnderman(mob) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 4 + Math.random() * 5;
    const tx = Math.floor(mob.mesh.position.x + Math.cos(angle) * dist);
    const tz = Math.floor(mob.mesh.position.z + Math.sin(angle) * dist);
    const ty = this.world.getSurfaceY(tx, tz, mob.mesh.position.y + 5);
    if (this.world.isSolid(tx, ty, tz)) {
      this.particles.spawnXpOrbs(mob.mesh.position.x, mob.mesh.position.y + 1, mob.mesh.position.z, 6);
      mob.mesh.position.set(tx + 0.5, ty + 1.0, tz + 0.5);
      sounds.playEndermanTeleport();
    }
  }

  checkProjectileCollisions(projectilePos, radius = 2.0) {
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const mob = this.mobs[i];
      const dist = mob.mesh.position.distanceTo(projectilePos);
      if (dist <= radius) {
        this.damageMob(i, 3, projectilePos);
      }
    }
  }

  // Comprueba si la caja AABB del mob colisiona con algún bloque sólido en (cx, baseY, cz)
  isMobBoxBlocked(cx, baseY, cz, radius = 0.35, height = 1.8) {
    const minX = Math.floor(cx - radius);
    const maxX = Math.floor(cx + radius - 0.0001);
    const minY = Math.floor(baseY);
    const maxY = Math.floor(baseY + height - 0.0001);
    const minZ = Math.floor(cz - radius);
    const maxZ = Math.floor(cz + radius - 0.0001);

    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = minY; by <= maxY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (this.world.isSolid(bx, by, bz)) return true;
        }
      }
    }
    return false;
  }

  // Movimiento horizontal con colisión AABB completa contra paredes y escalado automático de 1 bloque
  moveMobWithCollision(mob, dirX, dirZ, moveSpeed, delta) {
    const pos = mob.mesh.position;
    const radius = mob.type === 'GUARDIAN' ? 0.55 : 0.35;
    const height = mob.type === 'ENDERMAN' ? 2.5 : mob.type === 'GUARDIAN' ? 2.9 : 1.75;
    const stepX = dirX * moveSpeed * delta;
    const stepZ = dirZ * moveSpeed * delta;

    // Probar Eje X con caja AABB completa
    const nextX = pos.x + stepX;
    if (!this.isMobBoxBlocked(nextX, pos.y + 0.05, pos.z, radius, height)) {
      pos.x = nextX;
    } else if (!this.isMobBoxBlocked(nextX, pos.y + 1.05, pos.z, radius, height)) {
      pos.x = nextX;
      pos.y = Math.floor(pos.y) + 1.02; // Sube escalón de 1 bloque
    }

    // Probar Eje Z con caja AABB completa
    const nextZ = pos.z + stepZ;
    if (!this.isMobBoxBlocked(pos.x, pos.y + 0.05, nextZ, radius, height)) {
      pos.z = nextZ;
    } else if (!this.isMobBoxBlocked(pos.x, pos.y + 1.05, nextZ, radius, height)) {
      pos.z = nextZ;
      pos.y = Math.floor(pos.y) + 1.02;
    }

    // Gravedad / soporte de suelo real con la huella AABB del mob
    mob.velocityY = (mob.velocityY || 0) - 24.0 * delta;
    const nextY = pos.y + mob.velocityY * delta;

    if (mob.velocityY <= 0 && this.isMobBoxBlocked(pos.x, nextY, pos.z, radius, 0.2)) {
      pos.y = Math.floor(nextY) + 1.0;
      mob.velocityY = 0;
    } else if (mob.velocityY > 0 && this.isMobBoxBlocked(pos.x, nextY + height, pos.z, radius, 0.2)) {
      mob.velocityY = 0;
    } else {
      pos.y = nextY;
    }
  }

  update(delta, playerPos, isNight, currentBiome) {
    this.spawnTimer += delta;
    if (this.spawnTimer >= 10.0) {
      this.spawnTimer = 0;
      this.spawnMob(playerPos, currentBiome, isNight);
    }

    // Actualizar flechas enemigas
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.age += delta;
      ep.velocity.y -= 9.5 * delta;
      ep.mesh.position.addScaledVector(ep.velocity, delta);

      const bx = Math.floor(ep.mesh.position.x);
      const by = Math.floor(ep.mesh.position.y);
      const bz = Math.floor(ep.mesh.position.z);

      if (ep.mesh.position.distanceTo(playerPos) < 1.1) {
        if (this.onPlayerDamage) this.onPlayerDamage(10);
        this.scene.remove(ep.mesh);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (this.world.isSolid(bx, by, bz) || ep.age >= ep.maxAge) {
        this.scene.remove(ep.mesh);
        this.enemyProjectiles.splice(i, 1);
      }
    }

    // Actualizar IA de cada monstruo
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const mob = this.mobs[i];

      // Eliminar si cayó al vacío
      if (mob.mesh.position.y < -20) {
        this.scene.remove(mob.mesh);
        this.disposeMobMesh(mob.mesh);
        this.mobs.splice(i, 1);
        continue;
      }

      if (mob.hpGroup && mob.hpGroup.visible) {
        mob.hpGroup.lookAt(playerPos.x, mob.mesh.position.y + mob.hpGroup.position.y, playerPos.z);
      }

      if (mob.hitFlashTimer > 0) {
        mob.hitFlashTimer -= delta;
        if (mob.hitFlashTimer <= 0) {
          mob.mesh.traverse((child) => {
            if (child.isMesh && child.material && child.material.emissive) {
              child.material.emissive.setHex(0x000000);
            }
          });
        }
      }

      if (mob.attackCooldown > 0) mob.attackCooldown -= delta;

      const dir = new THREE.Vector3().subVectors(playerPos, mob.mesh.position);
      dir.y = 0;
      const distance = dir.length();

      if (distance > 0.3 && distance < 36.0) {
        dir.normalize();
        mob.mesh.rotation.y = Math.atan2(dir.x, dir.z);

        if (mob.type === 'CREEPER') {
          if (distance < 3.2) {
            if (!mob.isFusing) {
              mob.isFusing = true;
              mob.fuseTimer = 0;
              sounds.playCreeperFuse();
            }
          } else if (distance > 5.0 && mob.isFusing) {
            mob.isFusing = false;
            mob.fuseTimer = 0;
            mob.mesh.scale.set(1, 1, 1);
          }

          if (mob.isFusing) {
            mob.fuseTimer += delta;
            const pulse = 1 + Math.sin(mob.fuseTimer * 28) * 0.14;
            mob.mesh.scale.set(pulse, 1 + mob.fuseTimer * 0.15, pulse);
            const flashWhite = Math.floor(mob.fuseTimer * 12) % 2 === 0;
            mob.mesh.traverse((c) => {
              if (c.isMesh && c.material && c.material.emissive) {
                c.material.emissive.setHex(flashWhite ? 0xffffff : 0x000000);
              }
            });

            if (mob.fuseTimer >= 1.35) {
              sounds.playExplosionSound();
              this.particles.spawnExplosion(mob.mesh.position.x, mob.mesh.position.y + 0.5, mob.mesh.position.z);
              if (distance < 4.5 && this.onPlayerDamage) {
                const dmg = Math.max(8, Math.round(28 * (1 - distance / 5.0)));
                this.onPlayerDamage(dmg);
              }
              this.scene.remove(mob.mesh);
              this.disposeMobMesh(mob.mesh);
              this.mobs.splice(i, 1);
              continue;
            }
          } else {
            this.moveMobWithCollision(mob, dir.x, dir.z, mob.speed, delta);
            mob.animTime += delta * 10;
            const a = Math.sin(mob.animTime) * 0.5;
            mob.mesh.userData.legFL.rotation.x = a;
            mob.mesh.userData.legBR.rotation.x = a;
            mob.mesh.userData.legFR.rotation.x = -a;
            mob.mesh.userData.legBL.rotation.x = -a;
          }

        } else if (mob.type === 'SKELETON') {
          // Mantiene distancia táctica entre 6 y 12m y dispara flechas
          if (distance > 9.5) {
            this.moveMobWithCollision(mob, dir.x, dir.z, mob.speed, delta);
          } else if (distance < 5.0) {
            this.moveMobWithCollision(mob, -dir.x, -dir.z, mob.speed * 0.75, delta);
          }
          mob.animTime += delta * 8;
          const legSwing = distance > 5.0 && distance < 9.5 ? 0 : Math.sin(mob.animTime) * 0.45;
          mob.mesh.userData.legL.rotation.x = legSwing;
          mob.mesh.userData.legR.rotation.x = -legSwing;

          if (distance < 18.0 && mob.attackCooldown <= 0) {
            mob.attackCooldown = 2.1;
            this.spawnEnemyArrow(mob.mesh.position, playerPos);
          }

        } else if (mob.type === 'SPIDER') {
          if (distance > 2.5 && distance < 5.5 && Math.random() < 0.03 && !mob.isJumping && mob.velocityY === 0) {
            mob.isJumping = true;
            mob.velocityY = 7.5; // Salto unificado con la gravedad única de moveMobWithCollision
            sounds.playSpiderHiss();
          }

          const moveMult = mob.isJumping ? 1.4 : 1.0;
          this.moveMobWithCollision(mob, dir.x, dir.z, mob.speed * moveMult, delta);
          if (mob.isJumping && mob.velocityY === 0) {
            mob.isJumping = false;
          }

          mob.animTime += delta * 14;
          if (mob.mesh.userData.legs) {
            mob.mesh.userData.legs.forEach((leg, idx) => {
              const phase = (idx % 2 === 0) ? 1 : -1;
              leg.rotation.x = Math.sin(mob.animTime + idx * 0.7) * 0.4 * phase;
            });
          }

          if (distance < 1.5 && mob.attackCooldown <= 0) {
            mob.attackCooldown = 0.9;
            if (this.onPlayerDamage) this.onPlayerDamage(14);
          }

        } else if (mob.type === 'GUARDIAN') {
          this.moveMobWithCollision(mob, dir.x, dir.z, mob.speed, delta);
          mob.animTime += delta * 5;
          mob.mesh.userData.legL.rotation.x = Math.sin(mob.animTime) * 0.4;
          mob.mesh.userData.legR.rotation.x = -Math.sin(mob.animTime) * 0.4;

          if (distance < 3.6 && mob.attackCooldown <= 0) {
            mob.attackCooldown = 2.2;
            sounds.playGuardianSlam();
            mob.mesh.userData.armL.rotation.x = Math.PI;
            mob.mesh.userData.armR.rotation.x = Math.PI;
            setTimeout(() => {
              if (mob.mesh.userData.armL) {
                mob.mesh.userData.armL.rotation.x = 0;
                mob.mesh.userData.armR.rotation.x = 0;
              }
            }, 300);

            this.particles.spawnExplosion(mob.mesh.position.x, mob.mesh.position.y, mob.mesh.position.z);
            if (this.onPlayerDamage) this.onPlayerDamage(mob.isSkyBoss ? 26 : 22);
          }

        } else {
          // ZOMBI, ENDERMAN y CABALLERO DEL CIELO
          this.moveMobWithCollision(mob, dir.x, dir.z, mob.speed, delta);
          mob.animTime += delta * 9;
          mob.mesh.userData.legL.rotation.x = Math.sin(mob.animTime) * 0.6;
          mob.mesh.userData.legR.rotation.x = -Math.sin(mob.animTime) * 0.6;

          if (mob.type === 'SKY_KNIGHT' && mob.mesh.userData.armR) {
            mob.mesh.userData.armR.rotation.x = -0.6 + Math.sin(mob.animTime) * 0.35;
          }

          if (distance < 1.6 && mob.attackCooldown <= 0) {
            mob.attackCooldown = 1.1;
            const dmg = mob.type === 'ENDERMAN' ? 18 : mob.type === 'SKY_KNIGHT' ? 15 : 12;
            if (this.onPlayerDamage) this.onPlayerDamage(dmg);
          }
        }
      }
    }
  }
}
