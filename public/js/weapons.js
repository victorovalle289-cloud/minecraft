import * as THREE from 'three';
import { sounds } from './audio.js';

/**
 * SISTEMA COMPLETO DE ARMAS DE FUEGO EN PRIMERA PERSONA (FASE B)
 * Catálogo de 5 armas balanceadas:
 * 1. Pistola Táctica (semiautomática, precisa)
 * 2. Rifle de Asalto (automático, cadencia alta)
 * 3. Escopeta de Combate (7 perdigones en abanico, brutal de cerca)
 * 4. Rifle Francotirador (daño extremo, mira con zoom en clic derecho)
 * 5. Lanzacohetes RPG (proyectil recto explosivo en área, respeta obsidiana)
 */

export const WEAPONS_CATALOG = [
  {
    id: 'PISTOL',
    name: 'Pistola Táctica',
    icon: '🔫',
    damage: 1.5,
    headshotMultiplier: 2.0,
    fireRate: 0.25,
    magSize: 12,
    reserveAmmo: 48,
    maxReserve: 144,
    reloadTime: 1.15,
    recoil: 0.038,
    spread: 0.005,
    range: 48,
    mode: 'semi',
    sound: 'pistol',
    pellets: 1,
    canZoom: false,
    isProjectile: false
  },
  {
    id: 'RIFLE',
    name: 'Rifle de Asalto',
    icon: '🪖',
    damage: 1.05,
    headshotMultiplier: 1.9,
    fireRate: 0.11,
    magSize: 30,
    reserveAmmo: 90,
    maxReserve: 240,
    reloadTime: 1.75,
    recoil: 0.055,
    spread: 0.018,
    range: 65,
    mode: 'auto',
    sound: 'rifle',
    pellets: 1,
    canZoom: false,
    isProjectile: false
  },
  {
    id: 'SHOTGUN',
    name: 'Escopeta',
    icon: '💥',
    damage: 0.95,         // Hasta ~6.6 de cerca si impactan todos los perdigones
    headshotMultiplier: 1.5,
    fireRate: 0.78,
    magSize: 6,
    reserveAmmo: 24,
    maxReserve: 72,
    reloadTime: 2.25,
    recoil: 0.115,
    spread: 0.085,
    falloffStart: 7,
    range: 22,
    mode: 'semi',
    sound: 'shotgun',
    pellets: 7,
    canZoom: false,
    isProjectile: false
  },
  {
    id: 'SNIPER',
    name: 'Francotirador',
    icon: '🎯',
    damage: 5.5,          // 11.0 en cabeza: letal para enemigos normales
    headshotMultiplier: 2.0,
    fireRate: 1.2,
    magSize: 5,
    reserveAmmo: 20,
    maxReserve: 50,
    reloadTime: 2.2,
    recoil: 0.13,
    spread: 0.035,        // 0.0 cuando está con zoom activo
    range: 145,
    mode: 'semi',
    sound: 'sniper',
    pellets: 1,
    canZoom: true,
    isProjectile: false
  },
  {
    id: 'ROCKET',
    name: 'Lanzacohetes',
    icon: '🚀',
    damage: 7.0,          // Daño máximo en centro de explosión
    headshotMultiplier: 1.0,
    fireRate: 1.35,
    magSize: 1,
    reserveAmmo: 6,
    maxReserve: 18,
    reloadTime: 2.55,
    recoil: 0.145,
    spread: 0.003,
    range: 110,
    splashRadius: 4.0,
    mode: 'semi',
    sound: 'rocket',
    pellets: 1,
    canZoom: false,
    isProjectile: true
  }
];

export class WeaponSystem {
  constructor(camera, scene, onWeaponStateChange, onZoomChange) {
    this.camera = camera;
    this.scene = scene;
    this.onWeaponStateChange = onWeaponStateChange;
    this.onZoomChange = onZoomChange;

    this.weapons = WEAPONS_CATALOG.map((cfg) => ({
      ...cfg,
      ammoInMag: cfg.magSize,
      reserve: cfg.reserveAmmo
    }));

    this.currentIndex = 0;
    this.fireCooldown = 0;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.isZoomed = false;
    this.isVisible = false;

    this.recoilKick = 0;
    this.bobTimer = 0;
    this.flashTimer = 0;

    this.raycaster = new THREE.Raycaster();
    this.rockets = [];
    this.casings = [];

    // Geometrías/materiales compartidos para cohetes y casquillos
    this.rocketGeo = new THREE.BoxGeometry(0.18, 0.18, 0.55);
    this.rocketMat = new THREE.MeshLambertMaterial({ color: 0xdc2626, emissive: 0x7f1d1d });
    this.casingGeo = new THREE.BoxGeometry(0.03, 0.03, 0.07);
    this.casingMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });

    // Grupo raíz visible en primera persona
    this.weaponGroup = new THREE.Group();
    this.weaponGroup.visible = false;
    this.restPosition = new THREE.Vector3(0.32, -0.26, -0.48);
    this.restRotation = new THREE.Euler(0, 0, 0);
    this.weaponGroup.position.copy(this.restPosition);
    this.camera.add(this.weaponGroup);

    this.models = {};
    this.buildWeaponModels();
    this.createMuzzleFlash();
    this.selectWeapon(0, false);
  }

  // Construye los modelos 3D voxel de las 5 armas
  buildWeaponModels() {
    const darkMetal = new THREE.MeshLambertMaterial({ color: 0x1f2937 });
    const lightMetal = new THREE.MeshLambertMaterial({ color: 0x4b5563 });
    const gripMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const oliveMat = new THREE.MeshLambertMaterial({ color: 0x365314 });
    const accentMat = new THREE.MeshLambertMaterial({ color: 0x64748b });

    // 1. PISTOLA
    const pistol = new THREE.Group();
    const pSlide = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.28), lightMetal);
    pSlide.position.set(0, 0.04, -0.04);
    const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.04, 0.24), darkMetal);
    pFrame.position.set(0, -0.01, -0.02);
    const pBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.06), darkMetal);
    pBarrel.position.set(0, 0.04, -0.20);
    const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.08), gripMat);
    pGrip.position.set(0, -0.09, 0.05);
    pGrip.rotation.x = 0.22;
    pistol.add(pSlide, pFrame, pBarrel, pGrip);
    this.weaponGroup.add(pistol);
    this.models.PISTOL = pistol;

    // 2. RIFLE DE ASALTO
    const rifle = new THREE.Group();
    const rRec = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.10, 0.36), darkMetal);
    rRec.position.set(0, 0.02, 0);
    const rBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.34), gripMat);
    rBarrel.position.set(0, 0.03, -0.34);
    const rGuard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.20), accentMat);
    rGuard.position.set(0, 0.02, -0.24);
    const rStock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.10, 0.20), gripMat);
    rStock.position.set(0, 0, 0.24);
    const rMag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 0.07), lightMetal);
    rMag.position.set(0, -0.10, -0.06);
    rMag.rotation.x = -0.2;
    const rGrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.065), gripMat);
    rGrip.position.set(0, -0.09, 0.08);
    rGrip.rotation.x = 0.25;
    const rSight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.05), accentMat);
    rSight.position.set(0, 0.09, -0.02);
    rifle.add(rRec, rBarrel, rGuard, rStock, rMag, rGrip, rSight);
    this.weaponGroup.add(rifle);
    this.models.RIFLE = rifle;

    // 3. ESCOPETA
    const shotgun = new THREE.Group();
    const sRec = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.095, 0.30), darkMetal);
    sRec.position.set(0, 0.02, 0.02);
    const sBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.42), lightMetal);
    sBarrel.position.set(0, 0.05, -0.32);
    const sTube = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.36), darkMetal);
    sTube.position.set(0, 0.0, -0.28);
    const sPump = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.18), woodMat);
    sPump.position.set(0, -0.01, -0.22);
    const sStock = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.11, 0.24), woodMat);
    sStock.position.set(0, -0.02, 0.24);
    sStock.rotation.x = -0.08;
    shotgun.add(sRec, sBarrel, sTube, sPump, sStock);
    this.weaponGroup.add(shotgun);
    this.models.SHOTGUN = shotgun;

    // 4. FRANCOTIRADOR (con mira telescópica)
    const sniper = new THREE.Group();
    const snRec = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.09, 0.38), oliveMat);
    snRec.position.set(0, 0.01, 0);
    const snBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.038, 0.56), gripMat);
    snBarrel.position.set(0, 0.03, -0.46);
    const snStock = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.26), oliveMat);
    snStock.position.set(0, -0.01, 0.28);
    const snScope = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.26), darkMetal);
    snScope.position.set(0, 0.10, -0.04);
    const snLens = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.03), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    snLens.position.set(0, 0.10, -0.17);
    const snGrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.13, 0.06), gripMat);
    snGrip.position.set(0, -0.09, 0.09);
    snGrip.rotation.x = 0.22;
    sniper.add(snRec, snBarrel, snStock, snScope, snLens, snGrip);
    this.weaponGroup.add(sniper);
    this.models.SNIPER = sniper;

    // 5. LANZACOHETES
    const rocket = new THREE.Group();
    const rlTube = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.78), oliveMat);
    rlTube.position.set(0, 0.05, -0.12);
    const rlMuzzle = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.19, 0.08), darkMetal);
    rlMuzzle.position.set(0, 0.05, -0.52);
    const rlWarhead = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshLambertMaterial({ color: 0xdc2626 }));
    rlWarhead.position.set(0, 0.05, -0.57);
    const rlGrip = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.16, 0.07), gripMat);
    rlGrip.position.set(0, -0.09, -0.02);
    rocket.add(rlTube, rlMuzzle, rlWarhead, rlGrip);
    this.weaponGroup.add(rocket);
    this.models.ROCKET = rocket;
  }

  createMuzzleFlash() {
    const flashGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    this.muzzleFlashMesh = new THREE.Mesh(flashGeo, flashMat);
    this.muzzleFlashMesh.visible = false;
    this.weaponGroup.add(this.muzzleFlashMesh);

    this.muzzleLight = new THREE.PointLight(0xfbbf24, 0, 12);
    this.weaponGroup.add(this.muzzleLight);
  }

  getCurrentWeapon() {
    return this.weapons[this.currentIndex];
  }

  setZoom(zoomed) {
    const w = this.getCurrentWeapon();
    const nextZoom = Boolean(zoomed && w.canZoom && !this.isReloading && this.isVisible);
    if (this.isZoomed === nextZoom) return;

    this.isZoomed = nextZoom;
    this.weaponGroup.visible = this.isVisible && !this.isZoomed;
    if (this.onZoomChange) {
      this.onZoomChange(this.isZoomed);
    }
  }

  setVisible(visible) {
    this.isVisible = visible;
    if (!visible) {
      this.setZoom(false);
      this.muzzleFlashMesh.visible = false;
      this.muzzleLight.intensity = 0;
    }
    this.weaponGroup.visible = visible && !this.isZoomed;
  }

  selectWeapon(index, playSound = true) {
    const safeIdx = ((index % this.weapons.length) + this.weapons.length) % this.weapons.length;
    if (safeIdx === this.currentIndex && playSound) return;

    this.setZoom(false);
    this.isReloading = false;
    this.reloadTimer = 0;
    this.currentIndex = safeIdx;

    const current = this.getCurrentWeapon();
    Object.keys(this.models).forEach((id) => {
      this.models[id].visible = (id === current.id);
    });

    const muzzleZMap = {
      PISTOL: -0.26,
      RIFLE: -0.54,
      SHOTGUN: -0.56,
      SNIPER: -0.76,
      ROCKET: -0.62
    };
    const muzzleZ = muzzleZMap[current.id] || -0.4;
    this.muzzleFlashMesh.position.set(0, 0.04, muzzleZ);
    this.muzzleLight.position.set(0, 0.04, muzzleZ);

    if (playSound) sounds.playSwitchSound();
    this.notifyState();
  }

  cycleWeapon(dir = 1) {
    this.selectWeapon(this.currentIndex + dir, true);
  }

  startReload() {
    const w = this.getCurrentWeapon();
    if (this.isReloading) return false;
    if (w.ammoInMag >= w.magSize || w.reserve <= 0) return false;

    this.setZoom(false);
    this.isReloading = true;
    this.reloadTimer = w.reloadTime;
    sounds.playReloadSound();
    this.notifyState();
    return true;
  }

  // Añade munición proporcional al tipo de cada arma
  addAmmo(baseAmount) {
    const scaleMap = {
      PISTOL: 1.0,
      RIFLE: 1.5,
      SHOTGUN: 0.5,
      SNIPER: 0.4,
      ROCKET: 0.15
    };
    this.weapons.forEach((w) => {
      const gained = Math.max(1, Math.round(baseAmount * (scaleMap[w.id] || 1)));
      w.reserve = Math.min(w.maxReserve, w.reserve + gained);
    });
    this.notifyState();
  }

  reset() {
    this.setZoom(false);
    this.isReloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.recoilKick = 0;
    this.flashTimer = 0;

    // Limpiar cohetes y casquillos activos
    this.rockets.forEach((r) => this.scene.remove(r.mesh));
    this.rockets.length = 0;
    this.casings.forEach((c) => this.scene.remove(c.mesh));
    this.casings.length = 0;

    this.weapons.forEach((w) => {
      w.ammoInMag = w.magSize;
      w.reserve = w.reserveAmmo;
    });
    this.selectWeapon(0, false);
  }

  notifyState() {
    if (this.onWeaponStateChange) {
      const w = this.getCurrentWeapon();
      this.onWeaponStateChange({
        id: w.id,
        name: w.name,
        icon: w.icon,
        ammoInMag: w.ammoInMag,
        magSize: w.magSize,
        reserve: w.reserve,
        isReloading: this.isReloading,
        mode: w.mode,
        index: this.currentIndex
      });
    }
  }

  // Expulsa un casquillo físico desde el arma al disparar
  spawnShellCasing() {
    if (this.isZoomed) return;
    const mesh = new THREE.Mesh(this.casingGeo, this.casingMat);
    const startPos = new THREE.Vector3(0.36, -0.22, -0.45).applyMatrix4(this.camera.matrixWorld);
    mesh.position.copy(startPos);

    const right = new THREE.Vector3(1, 0.6, 0.1).applyQuaternion(this.camera.quaternion).normalize();
    const vel = right.multiplyScalar(2.4 + Math.random() * 1.2);
    vel.y += 1.6;

    this.scene.add(mesh);
    this.casings.push({ mesh, velocity: vel, age: 0, maxAge: 1.1 });
  }

  // Lanza un cohete visible recto desde la cámara
  spawnRocket(weapon) {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);

    const mesh = new THREE.Mesh(this.rocketGeo, this.rocketMat);
    mesh.position.copy(this.camera.position).addScaledVector(dir, 0.9);
    mesh.lookAt(mesh.position.clone().add(dir));

    this.scene.add(mesh);
    this.rockets.push({
      mesh,
      velocity: dir.multiplyScalar(34.0),
      damage: weapon.damage,
      splashRadius: weapon.splashRadius || 4.0,
      age: 0,
      maxAge: 4.0,
      smokeTimer: 0
    });
  }

  detonateRocket(pos, radius, maxDamage, world, mobs, particles, onHit) {
    sounds.playExplosionSound();
    particles.spawnExplosion(Math.floor(pos.x), Math.floor(pos.y), Math.floor(pos.z));

    // Destrucción de bloques en área (la obsidiana es inmune)
    const cx = Math.floor(pos.x);
    const cy = Math.floor(pos.y);
    const cz = Math.floor(pos.z);
    const rCeil = Math.ceil(radius * 0.7);

    for (let dx = -rCeil; dx <= rCeil; dx++) {
      for (let dy = -rCeil; dy <= rCeil; dy++) {
        for (let dz = -rCeil; dz <= rCeil; dz++) {
          if (dx * dx + dy * dy + dz * dz <= (radius * 0.7) * (radius * 0.7)) {
            const t = world.getBlock(cx + dx, cy + dy, cz + dz);
            if (t !== 7 && t !== 0) { // 7 = OBSIDIAN
              world.destroyBlock(cx + dx, cy + dy, cz + dz);
            }
          }
        }
      }
    }

    // Daño en área a enemigos
    let hitAny = false;
    for (let i = mobs.mobs.length - 1; i >= 0; i--) {
      const mob = mobs.mobs[i];
      const dist = mob.mesh.position.distanceTo(pos);
      if (dist <= radius) {
        const falloff = Math.max(0.35, 1 - dist / (radius + 0.5));
        const dmg = Number((maxDamage * falloff).toFixed(1));
        mobs.damageMob(i, dmg, pos);
        hitAny = true;
      }
    }

    if (hitAny) {
      sounds.playHitmarkerSound(false);
      if (onHit) onHit({ hitMob: true, headshot: false, damage: maxDamage, recoil: 0 });
    }
  }

  fire(world, mobs, particles, onHit) {
    const w = this.getCurrentWeapon();
    if (this.isReloading || this.fireCooldown > 0) return false;

    if (w.ammoInMag <= 0) {
      this.fireCooldown = 0.25;
      sounds.playEmptyClipSound();
      if (w.reserve > 0) this.startReload();
      return false;
    }

    w.ammoInMag--;
    this.fireCooldown = w.fireRate;
    this.recoilKick = w.recoil;
    this.flashTimer = 0.055;
    this.muzzleFlashMesh.visible = !this.isZoomed;
    this.muzzleFlashMesh.rotation.z = Math.random() * Math.PI;
    this.muzzleLight.intensity = 3.2;

    if (w.sound === 'rifle') sounds.playRifleShot();
    else if (w.sound === 'shotgun') sounds.playShotgunShot();
    else if (w.sound === 'sniper') sounds.playSniperShot();
    else if (w.sound === 'rocket') sounds.playRocketLaunch();
    else sounds.playPistolShot();

    if (w.isProjectile) {
      this.spawnRocket(w);
      if (onHit) onHit({ hitMob: false, headshot: false, damage: 0, recoil: w.recoil });
      this.notifyState();
      return true;
    }

    this.spawnShellCasing();

    const activeSpread = this.isZoomed ? 0 : w.spread;
    const pellets = w.pellets || 1;
    const blockMeshes = world.getIntersectableMeshes();

    let anyMobHit = false;
    let anyHeadshot = false;
    let totalDamage = 0;

    // Acumular daño por mob para múltiples perdigones de escopeta
    const mobDamageMap = new Map();

    for (let p = 0; p < pellets; p++) {
      const sx = (Math.random() - 0.5) * activeSpread;
      const sy = (Math.random() - 0.5) * activeSpread;
      this.raycaster.far = w.range;
      this.raycaster.setFromCamera(new THREE.Vector2(sx, sy), this.camera);

      const blockHits = this.raycaster.intersectObjects(blockMeshes, false);
      const closestBlock = blockHits.length > 0 ? blockHits[0] : null;
      const blockDist = closestBlock ? closestBlock.distance : Infinity;

      let closestMobHit = null;
      let closestMobIdx = -1;
      let closestMobDist = Infinity;

      for (let i = 0; i < mobs.mobs.length; i++) {
        const hits = this.raycaster.intersectObject(mobs.mobs[i].mesh, true);
        if (hits.length > 0 && hits[0].distance < closestMobDist) {
          closestMobDist = hits[0].distance;
          closestMobHit = hits[0];
          closestMobIdx = i;
        }
      }

      if (closestMobHit && closestMobDist < blockDist) {
        const targetMob = mobs.mobs[closestMobIdx];
        const headObj = targetMob.mesh.userData && targetMob.mesh.userData.head;
        const isHeadshot = headObj
          ? (closestMobHit.object === headObj)
          : (closestMobHit.point.y >= targetMob.mesh.position.y + 1.25);

        let dmg = w.damage;
        if (w.falloffStart && closestMobDist > w.falloffStart) {
          const factor = Math.max(0.2, 1 - (closestMobDist - w.falloffStart) / (w.range - w.falloffStart));
          dmg *= factor;
        }
        if (isHeadshot) dmg *= w.headshotMultiplier;

        const prev = mobDamageMap.get(targetMob) || { dmg: 0, headshot: false, point: closestMobHit.point };
        prev.dmg += dmg;
        prev.headshot = prev.headshot || isHeadshot;
        mobDamageMap.set(targetMob, prev);

        anyMobHit = true;
        anyHeadshot = anyHeadshot || isHeadshot;
      } else if (closestBlock) {
        const hp = closestBlock.point;
        const voxel = world.getVoxelFromIntersection(closestBlock);
        const impactColor = voxel ? world.getColorForType(voxel.blockType) : 0x9ca3af;
        particles.spawnBlockDebris(hp.x - 0.5, hp.y - 0.5, hp.z - 0.5, impactColor);
      }
    }

    // Aplicar daño acumulado a cada mob impactado
    for (const [mobRef, info] of mobDamageMap.entries()) {
      const idx = mobs.mobs.indexOf(mobRef);
      if (idx === -1) continue;
      const finalDmg = Number(info.dmg.toFixed(1));
      totalDamage += finalDmg;
      particles.spawnBlockDebris(
        info.point.x - 0.5,
        info.point.y - 0.5,
        info.point.z - 0.5,
        info.headshot ? 0xfacc15 : 0xef4444
      );
      mobs.damageMob(idx, finalDmg, this.camera.position);
    }

    if (anyMobHit) {
      sounds.playHitmarkerSound(anyHeadshot);
    }

    if (onHit) {
      onHit({ hitMob: anyMobHit, headshot: anyHeadshot, damage: totalDamage, recoil: w.recoil });
    }

    this.notifyState();
    return true;
  }

  update(delta, isMoving, isSprinting, world = null, mobs = null, particles = null, onRocketHit = null) {
    if (this.fireCooldown > 0) {
      this.fireCooldown = Math.max(0, this.fireCooldown - delta);
    }

    if (this.flashTimer > 0) {
      this.flashTimer -= delta;
      if (this.flashTimer <= 0) {
        this.muzzleFlashMesh.visible = false;
        this.muzzleLight.intensity = 0;
      }
    }

    // Actualizar cohetes en vuelo
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.age += delta;
      r.smokeTimer += delta;
      r.mesh.position.addScaledVector(r.velocity, delta);

      if (particles && r.smokeTimer >= 0.04) {
        r.smokeTimer = 0;
        particles.spawnBlockDebris(r.mesh.position.x - 0.5, r.mesh.position.y - 0.5, r.mesh.position.z - 0.5, 0x9ca3af);
      }

      let hit = r.age >= r.maxAge || r.mesh.position.y < -25;
      if (!hit && world) {
        if (world.isSolid(Math.floor(r.mesh.position.x), Math.floor(r.mesh.position.y), Math.floor(r.mesh.position.z))) {
          hit = true;
        }
      }
      if (!hit && mobs) {
        for (let m = 0; m < mobs.mobs.length; m++) {
          if (mobs.mobs[m].mesh.position.distanceTo(r.mesh.position) < 1.35) {
            hit = true;
            break;
          }
        }
      }

      if (hit) {
        if (world && mobs && particles) {
          this.detonateRocket(r.mesh.position, r.splashRadius, r.damage, world, mobs, particles, onRocketHit);
        }
        this.scene.remove(r.mesh);
        this.rockets.splice(i, 1);
      }
    }

    // Actualizar casquillos expulsados
    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i];
      c.age += delta;
      c.velocity.y -= 14.0 * delta;
      c.mesh.position.addScaledVector(c.velocity, delta);
      c.mesh.rotation.x += delta * 12;
      c.mesh.rotation.z += delta * 10;
      if (c.age >= c.maxAge) {
        this.scene.remove(c.mesh);
        this.casings.splice(i, 1);
      }
    }

    // Progreso de recarga
    if (this.isReloading) {
      this.reloadTimer -= delta;
      if (this.reloadTimer <= 0) {
        const w = this.getCurrentWeapon();
        const needed = w.magSize - w.ammoInMag;
        const transfer = Math.min(needed, w.reserve);
        w.ammoInMag += transfer;
        w.reserve -= transfer;
        this.isReloading = false;
        this.reloadTimer = 0;
        this.notifyState();
      }
    }

    // Recuperación de retroceso
    this.recoilKick = Math.max(0, this.recoilKick - delta * 0.25);

    if (isMoving) {
      this.bobTimer += delta * (isSprinting ? 14 : 8.5);
    } else {
      this.bobTimer += delta * 1.5;
    }

    const bobX = Math.cos(this.bobTimer * 0.5) * (isMoving ? (isSprinting ? 0.018 : 0.011) : 0.002);
    const bobY = Math.abs(Math.sin(this.bobTimer)) * (isMoving ? (isSprinting ? 0.022 : 0.014) : 0.003);

    let reloadDrop = 0;
    let reloadTilt = 0;
    if (this.isReloading) {
      const w = this.getCurrentWeapon();
      const progress = 1 - (this.reloadTimer / w.reloadTime);
      const curve = Math.sin(progress * Math.PI);
      reloadDrop = curve * 0.18;
      reloadTilt = curve * 0.65;
    }

    this.weaponGroup.position.set(
      this.restPosition.x + bobX,
      this.restPosition.y + bobY - reloadDrop,
      this.restPosition.z + this.recoilKick * 1.4
    );
    this.weaponGroup.rotation.set(
      this.restRotation.x + this.recoilKick * 2.4 - reloadTilt,
      this.restRotation.y + reloadTilt * 0.4,
      this.restRotation.z
    );
  }
}
