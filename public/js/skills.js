import { sounds } from './audio.js';

/**
 * SISTEMA DE ÁRBOL DE HABILIDADES Y PROGRESIÓN (SKILL TREE - TECLA 'K')
 * - Experiencia (XP), Niveles y Puntos de Habilidad acumulables.
 * - Mejoras permanentes: Velocidad Sónica, Minería Exprés, Super Salto y Regeneración Vital.
 * - Conexión directa a las físicas del jugador y regeneración continua de salud.
 */

export class SkillSystem {
  constructor(physics, onSkillUpgraded) {
    this.physics = physics;
    this.onSkillUpgraded = onSkillUpgraded;

    this.xp = 0;
    this.level = 1;
    this.skillPoints = 1; // 1 punto de habilidad inicial de cortesía
    this.xpNeeded = 100;

    // Estado del árbol de habilidades
    this.skills = {
      speed: {
        id: 'speed',
        name: '🏃‍♂️ Velocidad Sónica',
        desc: 'Aumenta la velocidad de desplazamiento y sprint (+20% por nivel)',
        level: 0,
        maxLevel: 4
      },
      mining: {
        id: 'mining',
        name: '⛏️ Minería Exprés',
        desc: 'Incrementa el alcance de la mirilla y velocidad de minado (+1m alcance)',
        level: 0,
        maxLevel: 4
      },
      jump: {
        id: 'jump',
        name: '🦘 Super Salto',
        desc: 'Potencia el impulso vertical de los saltos (+25% de altura)',
        level: 0,
        maxLevel: 4
      },
      regen: {
        id: 'regen',
        name: '❤️ Regeneración Vital',
        desc: 'Regenera salud pasivamente de forma continua (+4 HP/segundo)',
        level: 0,
        maxLevel: 4
      }
    };

    this.applySkillEffects();
    this.renderUI();
  }

  // Añade experiencia al jugador y sube de nivel automáticamente
  addXP(amount) {
    this.xp += amount;

    while (this.xp >= this.xpNeeded) {
      this.xp -= this.xpNeeded;
      this.level++;
      this.skillPoints++;
      this.xpNeeded = Math.floor(this.xpNeeded * 1.4);
      sounds.playSkillUpgrade();

      if (this.onSkillUpgraded) {
        this.onSkillUpgraded({
          type: 'LEVEL_UP',
          message: `⭐ ¡SUBIDA DE NIVEL! Ahora eres Nivel ${this.level}. ¡Tienes ${this.skillPoints} punto(s) de habilidad!`
        });
      }
    }

    this.renderUI();
  }

  // Mejorar una habilidad con un punto acumulado
  upgradeSkill(skillId) {
    const skill = this.skills[skillId];
    if (!skill || skill.level >= skill.maxLevel || this.skillPoints <= 0) return false;

    this.skillPoints--;
    skill.level++;
    sounds.playSkillUpgrade();

    this.applySkillEffects();
    this.renderUI();

    if (this.onSkillUpgraded) {
      this.onSkillUpgraded({
        type: 'SKILL_UPGRADE',
        message: `✨ Habilidad mejorada: ${skill.name} (Nivel ${skill.level}/${skill.maxLevel})`
      });
    }

    return true;
  }

  // Aplica los multiplicadores directamente a las físicas del jugador
  applySkillEffects() {
    // 1. Velocidad
    const speedBonus = 1.0 + (this.skills.speed.level * 0.20);
    this.physics.WALK_SPEED = 7.5 * speedBonus;
    this.physics.SPRINT_SPEED = 12.0 * speedBonus;

    // 2. Salto
    const jumpBonus = 1.0 + (this.skills.jump.level * 0.22);
    this.physics.JUMP_FORCE = 10.5 * jumpBonus;
  }

  // Regeneración continua de salud por segundo
  getRegenPerSecond() {
    return this.skills.regen.level * 4.0;
  }

  // Alcance adicional del raycaster
  getReachBonus() {
    return this.skills.mining.level * 1.0;
  }

  renderUI() {
    // Actualizar barras de XP y nivel en HUD
    const levelDisplay = document.getElementById('level-display');
    const xpFill = document.getElementById('xp-bar-fill');
    const pointsDisplay = document.getElementById('skill-points-display');

    if (levelDisplay) levelDisplay.textContent = `${this.level}`;
    if (xpFill) xpFill.style.width = `${Math.min(100, (this.xp / this.xpNeeded) * 100)}%`;
    if (pointsDisplay) pointsDisplay.textContent = `${this.skillPoints} Puntos Disponibles`;

    // Renderizar tarjetas de habilidades en el modal
    const container = document.getElementById('skills-container');
    if (!container) return;

    container.innerHTML = '';
    Object.values(this.skills).forEach((s) => {
      const card = document.createElement('div');
      card.className = 'skill-card';
      card.innerHTML = `
        <div class="skill-header">
          <div class="skill-name">${s.name}</div>
          <div class="skill-lvl">Nvl ${s.level} / ${s.maxLevel}</div>
        </div>
        <div class="skill-desc">${s.desc}</div>
        <button class="upgrade-btn ${this.skillPoints > 0 && s.level < s.maxLevel ? 'active' : 'disabled'}" data-skill="${s.id}">
          ${s.level >= s.maxLevel ? 'AL MÁXIMO' : 'MEJORAR (+1 Pto)'}
        </button>
      `;

      const btn = card.querySelector('.upgrade-btn');
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.upgradeSkill(s.id);
      });

      container.appendChild(card);
    });
  }
}
