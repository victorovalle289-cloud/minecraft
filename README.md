# 🎮 Minecraft 3D Voxel Sandbox & Battle Royale FPS (Pro V3)

Videojuego 3D de vóxeles y combate FPS desarrollado con **Node.js, Express y Three.js** con calidad de producción profesional (cero mocks).

---

## 🌟 Nuevas Características Avanzadas (Pro V3)

### 1. 🌌 Sistema de Dimensiones y Portales Interdimensionales (`dimensions.js`)
- **Portal de Obsidiana**: Marco monumental de Obsidiana con vórtice etéreo morado animado y luz de resonancia cuántica.
- **Transición Dinámica (Overworld $\leftrightarrow$ Nether/Void)**:
  - **Nether/Void**: Niebla abisal morada, cielo cósmico oscuro, pozas de magma incandescente (`BLOCK.MAGMA`) y columnas volcánicas de basalto/obsidiana.
  - **Gravedad Reducida**: Física adaptativa ($16\,\text{m/s}^2$ en Nether vs $32\,\text{m/s}^2$ en Overworld) que permite grandes saltos espaciales.
  - Teletransporte bidireccional con distorsión de pantalla (*Warp Effect*) y sonido procedimental envolvente.

### 2. 🧟 Monstruos Nocturnos con IA Agresiva (`mobs.js`)
- **Entidades Voxel 3D**: Cabeza, torso, ojos rojos brillantes, brazos en guardia y piernas animadas al caminar.
- **IA de Persecución**: Detección en 360° en un radio de hasta 35 bloques, orientación visual hacia el jugador y escalado automático de bloques de 1 piso.
- **Combate y Daño al Jugador**: Atacan cuerpo a cuerpo infligiendo 15 puntos de daño (con sacudida roja en pantalla y gruñidos guturales).
- **Eliminación**: Mueren de 3 golpes o de 1 impacto directo con el **TNT Blaster**. Al caer derrotados, otorgan **+50 XP** y cuentan para las misiones.

### 3. 📜 Sistema de Misiones en Tiempo Real (`quests.js`)
- Panel flotante HUD con progreso en vivo:
  - ⛏️ **Minero Novato**: Pica 5 bloques (+100 XP).
  - 🧱 **Constructor Creativo**: Coloca 5 bloques en el mundo (+100 XP).
  - ⚔️ **Cazador de la Noche**: Elimina 3 monstruos nocturnos (+200 XP).
  - 🌌 **Viajero Dimensional**: Cruza el portal hacia el Nether/Void (+250 XP).
- Notificaciones de victoria con fanfarrias sonoras y entrega automática de XP.

### 4. ⚡ Árbol de Habilidades Pasivas (`skills.js` - Tecla 'K')
- Menú accesible con la **Tecla K**:
  - 🏃‍♂️ **Velocidad Sónica**: Aumenta la velocidad de caminata y sprint (+20% por nivel).
  - ⛏️ **Minería Exprés**: Aumenta el alcance de la mirilla (+1m por nivel).
  - 🦘 **Super Salto**: Incrementa el impulso de salto vertical (+22% por nivel).
  - ❤️ **Regeneración Vital**: Recupera salud pasivamente de forma continua (+4 HP/s).
- Barra superior de Salud (HP) y Experiencia (XP) con subida de nivel automática.

### 5. ⚡ Rendimiento Extremo con `InstancedMesh`
- Decenas de miles de cubos procesados en GPU en solo **10 llamadas de dibujado (Draw Calls)**.
- Descarte del 100% de bloques subterráneos ocluidos para mantener **60+ FPS estables**.

---

## 🕹️ Guía de Controles Completa

| Tecla / Control | Función |
| :--- | :--- |
| **$W, A, S, D$** | Movimiento tridimensional |
| **$Shift$** | Correr rápido con zancadas |
| **$Espacio$** | Saltar (más alto en gravedad reducida del Nether) |
| **$Ratón$** | Mirar libremente en 360° |
| **$1\ a\ 7$** | Selector de materiales de la Hotbar |
| **$E$** | **Abrir / Cerrar Inventario Gráfico** |
| **$K$** | **Abrir Árbol de Habilidades** |
| **$R$** | **Invocar Airdrop de Suministros** |
| **$F$** | **Disparo Balístico Rápido de TNT** |
| **$Clic\ Izquierdo$** | Minar / Atacar monstruos cuerpo a cuerpo / Disparar |
| **$Clic\ Derecho$** | Colocar bloques seleccionados |
| **$Rueda\ Ratón$** | Ciclar fluidamente ítems de la Hotbar |
| **$Botón\ ⛶$** | Alternar Pantalla Completa |
| **$Esc$** | Pausar y liberar el cursor del ratón |
