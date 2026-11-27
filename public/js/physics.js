import * as THREE from 'three';

/**
 * SISTEMA DE FÍSICAS Y COLISIONES AABB FLUIDAS CONTRA VÓXELES
 * - Caja de colisión (AABB) del jugador: 0.6m ancho x 1.8m alto.
 * - Resolución secuencial por ejes (X, Z, Y) para evitar atascos y permitir deslizamiento en paredes.
 * - Detección precisa de suelo, techos y paredes con respuesta de rebote cero.
 */

export class PlayerPhysics {
  constructor(world, cameraObject) {
    this.world = world;
    this.player = cameraObject;

    // Dimensiones del jugador
    this.radius = 0.3;         // Radio en XZ (caja de 0.6m x 0.6m)
    this.eyeHeight = 1.62;      // Distancia de los pies a la cámara
    this.headOffset = 0.18;     // Distancia de la cámara a la parte superior de la cabeza
    this.totalHeight = 1.80;    // Altura total del jugador

    // Estado físico
    this.velocity = new THREE.Vector3();
    this.onGround = false;
    this.canJump = false;
    this.inWater = false;

    // Constantes de calibración
    this.GRAVITY = 32.0;
    this.JUMP_FORCE = 10.5;
    this.WALK_SPEED = 7.5;
    this.SPRINT_SPEED = 12.0;
  }

  // Reinicia por completo el estado físico del jugador (al morir o volver al menú)
  reset() {
    this.velocity.set(0, 0, 0);
    this.onGround = false;
    this.canJump = false;
    this.inWater = false;
  }

  // Obtener la caja AABB actual del jugador
  getPlayerAABB(pos = this.player.position) {
    return {
      minX: pos.x - this.radius,
      maxX: pos.x + this.radius,
      minY: pos.y - this.eyeHeight,
      maxY: pos.y + this.headOffset,
      minZ: pos.z - this.radius,
      maxZ: pos.z + this.radius
    };
  }

  // Comprueba si dos cajas AABB se solapan
  intersects(boxA, boxB) {
    return (
      boxA.minX < boxB.maxX &&
      boxA.maxX > boxB.minX &&
      boxA.minY < boxB.maxY &&
      boxA.maxY > boxB.minY &&
      boxA.minZ < boxB.maxZ &&
      boxA.maxZ > boxB.minZ
    );
  }

  // Aplica el salto si el jugador está en el suelo o nada en el agua
  jump() {
    if (this.inWater) {
      this.velocity.y = 6.5;
      return;
    }
    if (this.onGround) {
      this.velocity.y = this.JUMP_FORCE;
      this.onGround = false;
      this.canJump = false;
    }
  }

  /**
   * Actualización física por frame con sub-pasos para mantener la misma velocidad
   * a 30, 60 o 144 FPS y evitar atravesar bloques tras tirones de rendimiento.
   */
  update(delta, keys, controls) {
    const safeDelta = Math.min(delta, 0.05);
    const subSteps = safeDelta > 0.02 ? 2 : 1;
    const stepDelta = safeDelta / subSteps;

    for (let s = 0; s < subSteps; s++) {
      this.stepPhysics(stepDelta, keys, controls);
    }
  }

  stepPhysics(delta, keys, controls) {
    const pos = this.player.position;
    this.inWater = typeof this.world.isWater === 'function' && (
      this.world.isWater(Math.floor(pos.x), Math.floor(pos.y - 1.2), Math.floor(pos.z)) ||
      this.world.isWater(Math.floor(pos.x), Math.floor(pos.y - 0.3), Math.floor(pos.z))
    );

    // 1. Aplicar aceleración gravitatoria (reducida si está nadando en agua)
    if (this.inWater) {
      this.velocity.y -= (this.GRAVITY * 0.25) * delta;
      if (keys.jump) {
        this.velocity.y = Math.min(6.5, this.velocity.y + 22.0 * delta);
      } else if (keys.sprint) {
        // Permite sumergirse suavemente al mantener Shift en el agua
        this.velocity.y = Math.max(-6.0, this.velocity.y - 10.0 * delta);
      }
      this.velocity.y = Math.max(-5.0, this.velocity.y);
    } else {
      this.velocity.y -= this.GRAVITY * delta;
    }

    // 2. Determinar velocidad objetivo según Sprint/Caminar/Agua
    let speed = keys.sprint ? this.SPRINT_SPEED : this.WALK_SPEED;
    if (this.inWater) speed *= 0.6;

    // 3. Dirección de entrada según el teclado
    const moveZ = Number(keys.forward) - Number(keys.backward);
    const moveX = Number(keys.right) - Number(keys.left);

    const inputDir = new THREE.Vector3(moveX, 0, -moveZ);
    const hasInput = inputDir.lengthSq() > 0;
    if (hasInput) {
      inputDir.normalize();
    }

    // Transformar dirección relativa a la orientación de la cámara
    const forward = new THREE.Vector3();
    controls.getDirection(forward);
    forward.y = 0;
    if (forward.lengthSq() > 0.0001) {
      forward.normalize();
    } else {
      forward.set(0, 0, -1);
    }

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    const targetVelocity = new THREE.Vector3();
    targetVelocity.addScaledVector(forward, -inputDir.z * speed);
    targetVelocity.addScaledVector(right, inputDir.x * speed);

    // Fricción y frenado suave: frena más rápido cuando se sueltan las teclas para no deslizarse de más
    const friction = this.inWater ? 6.0 : (this.onGround ? (hasInput ? 12.0 : 18.0) : 4.5);
    const blend = Math.min(1.0, friction * delta);
    this.velocity.x += (targetVelocity.x - this.velocity.x) * blend;
    this.velocity.z += (targetVelocity.z - this.velocity.z) * blend;

    if (!hasInput && this.onGround) {
      if (Math.abs(this.velocity.x) < 0.04) this.velocity.x = 0;
      if (Math.abs(this.velocity.z) < 0.04) this.velocity.z = 0;
    }

    // ==========================================
    // 4. RESOLUCIÓN DE COLISIONES POR EJES
    // ==========================================

    // --- EJE X ---
    this.player.position.x += this.velocity.x * delta;
    this.resolveCollisionAxis('x');

    // --- EJE Z ---
    this.player.position.z += this.velocity.z * delta;
    this.resolveCollisionAxis('z');

    // --- EJE Y ---
    this.onGround = false;
    this.player.position.y += this.velocity.y * delta;
    this.resolveCollisionAxis('y');

    // Suelo de seguridad solo en dimensiones con fondo sólido (no en islas aéreas sobre el vacío)
    const isVoidDimension = this.world.currentBiome === 'CRYSTAL_ISLES' || this.world.currentBiome === 'SKY_ISLANDS';
    if (!isVoidDimension && this.player.position.y < this.eyeHeight) {
      this.player.position.y = this.eyeHeight;
      this.velocity.y = 0;
      this.onGround = true;
      this.canJump = true;
    }
  }

  // Verifica y corrige colisiones en un eje específico
  resolveCollisionAxis(axis) {
    const aabb = this.getPlayerAABB();

    // Rango de bloques voxel que podrían intersectar la caja (con epsilon para evitar atascos en bordes)
    const minBlockX = Math.floor(aabb.minX + 0.0001);
    const maxBlockX = Math.floor(aabb.maxX - 0.0001);
    const minBlockY = Math.floor(aabb.minY + 0.0001);
    const maxBlockY = Math.floor(aabb.maxY - 0.0001);
    const minBlockZ = Math.floor(aabb.minZ + 0.0001);
    const maxBlockZ = Math.floor(aabb.maxZ - 0.0001);

    for (let bx = minBlockX; bx <= maxBlockX; bx++) {
      for (let by = minBlockY; by <= maxBlockY; by++) {
        for (let bz = minBlockZ; bz <= maxBlockZ; bz++) {
          if (!this.world.isSolid(bx, by, bz)) continue;

          const blockBox = {
            minX: bx,
            maxX: bx + 1,
            minY: by,
            maxY: by + 1,
            minZ: bz,
            maxZ: bz + 1
          };

          if (this.intersects(aabb, blockBox)) {
            if (axis === 'x') {
              if (this.velocity.x > 0) {
                this.player.position.x = blockBox.minX - this.radius - 0.001;
              } else if (this.velocity.x < 0) {
                this.player.position.x = blockBox.maxX + this.radius + 0.001;
              }
              this.velocity.x = 0;
            } else if (axis === 'z') {
              if (this.velocity.z > 0) {
                this.player.position.z = blockBox.minZ - this.radius - 0.001;
              } else if (this.velocity.z < 0) {
                this.player.position.z = blockBox.maxZ + this.radius + 0.001;
              }
              this.velocity.z = 0;
            } else if (axis === 'y') {
              if (this.velocity.y < 0) {
                // Cayendo sobre el bloque (pisa suelo)
                this.player.position.y = blockBox.maxY + this.eyeHeight;
                this.velocity.y = 0;
                this.onGround = true;
                this.canJump = true;
              } else if (this.velocity.y > 0) {
                // Golpeando techo
                this.player.position.y = blockBox.minY - this.headOffset - 0.001;
                this.velocity.y = 0;
              }
            }
          }
        }
      }
    }
  }
}
