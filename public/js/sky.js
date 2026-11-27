import * as THREE from 'three';

/**
 * SISTEMA DE CICLO DE DÍA Y NOCHE DINÁMICO CON ILUMINACIÓN ATMOSFÉRICA
 * - Rotación orbital sincronizada del Sol y la Luna.
 * - Interpolación cromática del cielo: Día radiante -> Atardecer dorado -> Noche estrellada.
 * - Bóveda celeste con 900 estrellas procedimentales que brillan en la oscuridad.
 * - Niebla volumétrica sincronizada con el horizonte.
 */

export class DayNightCycle {
  constructor(scene, dirLight, hemiLight) {
    this.scene = scene;
    this.dirLight = dirLight;
    this.hemiLight = hemiLight;

    // Duración de un día completo en segundos (ej. 120 segundos para un ciclo fluido visible)
    this.dayDuration = 140.0;
    this.time = 0.25; // Iniciar al mediodía (0.0 = medianoche, 0.25 = amanecer/mañana, 0.5 = mediodía, 0.75 = atardecer)

    // Paletas de color atmosféricas
    this.dayColor = new THREE.Color(0x7ec0ee);      // Azul cielo
    this.sunsetColor = new THREE.Color(0xf97316);   // Naranja crepúsculo
    this.duskColor = new THREE.Color(0x7c2d12);     // Rojo cobrizo
    this.nightColor = new THREE.Color(0x060913);    // Azul oscuro cósmico

    this.currentSkyColor = new THREE.Color().copy(this.dayColor);

    // 1. Sol Voxel
    const sunGeo = new THREE.BoxGeometry(7, 7, 7);
    const sunMat = new THREE.MeshBasicMaterial({ color: 0xfffaed });
    this.sunMesh = new THREE.Mesh(sunGeo, sunMat);
    this.scene.add(this.sunMesh);

    // 2. Luna Voxel
    const moonGeo = new THREE.BoxGeometry(5, 5, 5);
    const moonMat = new THREE.MeshBasicMaterial({ color: 0xe0e7ff });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.scene.add(this.moonMesh);

    // 3. Campo de Estrellas Procedural (900 estrellas)
    this.createStarfield();

    // 4. Nubes Voxel Flotantes
    this.createClouds();
  }

  createClouds() {
    this.cloudGroup = new THREE.Group();
    const cloudGeo = new THREE.BoxGeometry(1, 1, 1);
    const cloudMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85
    });

    for (let i = 0; i < 18; i++) {
      const cluster = new THREE.Group();
      const parts = 2 + Math.floor(Math.random() * 3);
      for (let p = 0; p < parts; p++) {
        const w = 5 + Math.random() * 7;
        const d = 4 + Math.random() * 6;
        const m = new THREE.Mesh(cloudGeo, cloudMat);
        m.scale.set(w, 1.3 + Math.random() * 0.8, d);
        m.position.set((p - 1) * 3.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 2.5);
        m.frustumCulled = false;
        cluster.add(m);
      }
      cluster.position.set(
        (Math.random() - 0.5) * 180,
        42 + Math.random() * 14,
        (Math.random() - 0.5) * 180
      );
      cluster.userData = { speed: 0.8 + Math.random() * 1.1 };
      this.cloudGroup.add(cluster);
    }
    this.scene.add(this.cloudGroup);
  }

  createStarfield() {
    const starCount = 900;
    const starGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(starCount * 3);

    for (let i = 0; i < starCount; i++) {
      // Distribución en cúpula semiesférica alta
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const r = 220.0;

      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 15; // Mantener sobre el horizonte
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }

    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    this.starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.5,
      transparent: true,
      opacity: 0.0
    });

    this.stars = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.stars);
  }

  update(delta, currentDimension = 'OVERWORLD') {
    this.time = (this.time + (delta / this.dayDuration)) % 1.0;

    // Movimiento lento de nubes voxel
    if (this.cloudGroup) {
      this.cloudGroup.visible = (currentDimension === 'OVERWORLD' || currentDimension === 'SKY_ISLANDS' || currentDimension === 'DESERT');
      this.cloudGroup.children.forEach((cluster) => {
        cluster.position.x += cluster.userData.speed * delta;
        if (cluster.position.x > 100) cluster.position.x = -100;
      });
    }

    // Las dimensiones subterráneas/cósmicas mantienen su atmósfera propia
    if (currentDimension === 'VOLCANIC' || currentDimension === 'CRYSTAL_ISLES') {
      this.sunMesh.visible = false;
      this.moonMesh.visible = false;
      this.starMat.opacity = currentDimension === 'CRYSTAL_ISLES' ? 0.95 : 0.25;
      this.dirLight.intensity = currentDimension === 'VOLCANIC' ? 0.65 : 0.85;
      this.hemiLight.intensity = 0.45;
      return;
    }

    this.sunMesh.visible = true;
    this.moonMesh.visible = true;

    // Ángulo solar (0 a 2*PI)
    const angle = this.time * Math.PI * 2;
    const distance = 160;

    // Posición orbital del Sol
    const sunX = Math.cos(angle) * distance;
    const sunY = Math.sin(angle) * distance;
    const sunZ = Math.sin(angle * 0.4) * 50;

    this.sunMesh.position.set(sunX, sunY, sunZ);
    this.dirLight.position.set(sunX, Math.max(sunY, 10), sunZ);

    // Posición orbital opuesta de la Luna
    this.moonMesh.position.set(-sunX, -sunY, -sunZ);

    // Altura normalizada del Sol (-1.0 a 1.0)
    const sunHeight = Math.sin(angle);

    // Transición de color del cielo y niebla
    if (sunHeight > 0.2) {
      // Pleno Día
      this.currentSkyColor.lerp(this.dayColor, 0.06);
      this.dirLight.intensity = 1.3;
      this.hemiLight.intensity = 0.65;
      this.starMat.opacity = 0.0;
    } else if (sunHeight > -0.15) {
      // Amanecer / Atardecer
      this.currentSkyColor.lerp(this.sunsetColor, 0.08);
      this.dirLight.intensity = 0.7;
      this.hemiLight.intensity = 0.35;
      this.starMat.opacity = Math.max(0, -sunHeight * 4.0);
    } else {
      // Noche
      this.currentSkyColor.lerp(this.nightColor, 0.06);
      this.dirLight.intensity = 0.15; // Luz plateada tenue de luna
      this.hemiLight.intensity = 0.12;
      this.starMat.opacity = 0.95;
    }

    this.scene.background = this.currentSkyColor;
    if (this.scene.fog) {
      this.scene.fog.color.copy(this.currentSkyColor);
    }
  }

  // Retorna etiqueta de hora para el HUD (ej. "14:30 - Día")
  getTimeString() {
    const totalMinutes = Math.floor(this.time * 24 * 60);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const pad = (n) => (n < 10 ? '0' + n : n);

    let phase = 'Día';
    if (hours >= 5 && hours < 8) phase = 'Amanecer';
    else if (hours >= 8 && hours < 18) phase = 'Día ☀️';
    else if (hours >= 18 && hours < 21) phase = 'Atardecer 🌇';
    else phase = 'Noche 🌙';

    return `${pad(hours)}:${pad(minutes)} (${phase})`;
  }
}
