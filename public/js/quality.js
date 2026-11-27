import * as THREE from 'three';
import { sounds } from './audio.js';

/**
 * GESTOR DE CALIDAD GRÁFICA Y ESCALADO DE HARDWARE (ANTI-LAG)
 * - Niveles: ALTA, MEDIA y BAJA.
 * - Ajuste dinámico de sombras, pixelRatio y distancias de renderizado.
 * - Detección automática de caídas de FPS para garantizar 60 FPS estables en cualquier equipo.
 */

export class QualityManager {
  constructor(renderer, scene, dirLight, onQualityChanged) {
    this.renderer = renderer;
    this.scene = scene;
    this.dirLight = dirLight;
    this.onQualityChanged = onQualityChanged;

    this.qualities = ['ALTA', 'MEDIA', 'BAJA'];
    this.currentIndex = 0; // Inicia en ALTA

    this.fpsHistory = [];
    this.autoAdjustEnabled = true;

    this.applyQuality('ALTA', false);
  }

  cycleQuality() {
    this.currentIndex = (this.currentIndex + 1) % this.qualities.length;
    const newQuality = this.qualities[this.currentIndex];
    this.applyQuality(newQuality, true);
    sounds.playQualitySwitch();
    return newQuality;
  }

  applyQuality(level, notify = true) {
    if (level === 'ALTA') {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.dirLight.castShadow = true;
      if (this.dirLight.shadow) {
        this.dirLight.shadow.mapSize.set(2048, 2048);
      }
      if (this.scene.fog && this.scene.fog.far) {
        this.scene.fog.far = 280;
      }
    } else if (level === 'MEDIA') {
      this.renderer.setPixelRatio(1.0);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.BasicShadowMap;
      this.dirLight.castShadow = true;
      if (this.dirLight.shadow) {
        this.dirLight.shadow.mapSize.set(1024, 1024);
      }
      if (this.scene.fog && this.scene.fog.far) {
        this.scene.fog.far = 210;
      }
    } else {
      // BAJA: Rendimiento extremo para equipos modestos / móviles
      this.renderer.setPixelRatio(0.85);
      this.renderer.shadowMap.enabled = false;
      this.dirLight.castShadow = false;
      if (this.scene.fog && this.scene.fog.far) {
        this.scene.fog.far = 160;
      }
    }

    if (notify && this.onQualityChanged) {
      this.onQualityChanged(level);
    }
  }

  // Monitor continuo de rendimiento para degradar calidad si los FPS caen de 40
  trackPerformance(currentFps) {
    if (!this.autoAdjustEnabled) return;

    this.fpsHistory.push(currentFps);
    if (this.fpsHistory.length > 80) {
      this.fpsHistory.shift();

      const avgFps = this.fpsHistory.reduce((a, b) => a + b, 0) / this.fpsHistory.length;
      if (avgFps < 42 && this.currentIndex < 2) {
        // Degradar calidad automáticamente para salvar rendimiento
        this.currentIndex++;
        const newLevel = this.qualities[this.currentIndex];
        this.applyQuality(newLevel, true);
        this.fpsHistory.length = 0; // Limpiar histórico
      }
    }
  }
}
