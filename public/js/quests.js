import { sounds } from './audio.js';

/**
 * SISTEMA AVANZADO DE MISIONES Y LOGROS (QUEST LOG & HUD)
 * - Misiones principales de aventura que culminan en "The End" (Fin del juego).
 * - Seguimiento de progreso, recompensas de XP, fanfarrias y eventos cinemáticos.
 */

export class QuestSystem {
  constructor(onQuestCompleted, onAllCompleted) {
    this.onQuestCompleted = onQuestCompleted;
    this.onAllCompleted = onAllCompleted;

    this.quests = [
      {
        id: 'mine_blocks',
        title: '⛏️ Minero Novato',
        desc: 'Destruye 5 bloques de cualquier material',
        current: 0,
        target: 5,
        xpReward: 100,
        completed: false
      },
      {
        id: 'place_blocks',
        title: '🧱 Constructor Creativo',
        desc: 'Coloca 5 bloques para construir un refugio',
        current: 0,
        target: 5,
        xpReward: 100,
        completed: false
      },
      {
        id: 'kill_mobs',
        title: '⚔️ Cazador de la Noche',
        desc: 'Derrota a 3 monstruos nocturnos',
        current: 0,
        target: 3,
        xpReward: 200,
        completed: false
      },
      {
        id: 'enter_portal',
        title: '🌌 Viajero Dimensional',
        desc: 'Cruza el portal de Obsidiana hacia el Nether/Void',
        current: 0,
        target: 1,
        xpReward: 250,
        completed: false
      },
      {
        id: 'kill_boss',
        title: '👑 El Gran Desafío',
        desc: 'Derrota al Guardián Titánico del Portal',
        current: 0,
        target: 1,
        xpReward: 500,
        completed: false
      },
      {
        id: 'reach_the_end',
        title: '🏆 Conquistador del Fin',
        desc: 'Completa todas las hazañas y alcanza el Fin',
        current: 0,
        target: 1,
        xpReward: 1000,
        completed: false
      }
    ];
  }

  // Registra progreso en una misión
  recordProgress(questId, amount = 1) {
    const quest = this.quests.find((q) => q.id === questId);
    if (!quest || quest.completed) return;

    quest.current = Math.min(quest.target, quest.current + amount);

    if (quest.current >= quest.target) {
      quest.completed = true;
      sounds.playQuestComplete();

      if (this.onQuestCompleted) {
        this.onQuestCompleted({
          quest,
          message: `🏆 ¡MISIÓN COMPLETADA! "${quest.title}" (+${quest.xpReward} XP)`
        });
      }

      // Comprobar si todas las misiones previas se completaron para desbloquear/completar "reach_the_end"
      const prevQuests = this.quests.filter((q) => q.id !== 'reach_the_end');
      const allPrevDone = prevQuests.every((q) => q.completed);

      if (allPrevDone) {
        const endQuest = this.quests.find((q) => q.id === 'reach_the_end');
        if (endQuest && !endQuest.completed) {
          endQuest.current = 1;
          endQuest.completed = true;
          sounds.playBossVictory();

          if (this.onQuestCompleted) {
            this.onQuestCompleted({
              quest: endQuest,
              message: `🌟 ¡HAS COMPLETADO TODAS LAS MISIONES! (+1000 XP)`
            });
          }

          if (this.onAllCompleted) {
            setTimeout(() => {
              this.onAllCompleted();
            }, 1800);
          }
        }
      }
    }
  }
}
