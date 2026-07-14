import { Brain } from './brain';
import { Neuron } from './neuron';

export class Virus {
  x: number;
  y: number;
  radius: number;
  speed: number;
  vx: number;
  vy: number;
  private targetNeuron: Neuron | null = null;
  private isMovingToTarget: boolean = false;
  public isDead: boolean = false;
  private directionChangeTimer: number = 0;

  constructor(x: number, y: number, radius: number, speed: number) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.speed = speed;
    const angle = Math.random() * 2 * Math.PI;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.directionChangeTimer = 20 + Math.random() * 80;
  }

  update(canvasWidth: number, canvasHeight: number, brain: Brain, mods: any) {
    if (this.isDead) return;

    const speedMod = mods.virusSpeed;
    const currentSpeed = this.speed * Math.max(0.1, speedMod);
    this.avoidMicroglia(brain, currentSpeed);
    this.handleTargetSelection(brain, mods, currentSpeed);
    this.moveAndBounce(canvasWidth, canvasHeight, currentSpeed);
    this.tryInfectTarget(brain);
  }

  private avoidMicroglia(brain: Brain, currentSpeed: number): void {
    const microgliaList = (brain as any).microglia;
    if (!microgliaList) return;

    const dangerRadius = brain.cellSize * 3;
    let avoidX = 0;
    let avoidY = 0;

    for (const microglia of microgliaList) {
      if (!microglia.alive) continue;
      const dx = this.x - microglia.x;
      const dy = this.y - microglia.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < dangerRadius && dist > 0) {
        const strength = 1 / (dist + 1);
        avoidX += (dx / dist) * strength;
        avoidY += (dy / dist) * strength;
      }
    }

    if (avoidX !== 0 || avoidY !== 0) {
      const len = Math.sqrt(avoidX * avoidX + avoidY * avoidY);
      if (len > 0) {
        const influence = this.isMovingToTarget ? 0.4 : 1.0;
        const baseStrength = currentSpeed * 0.3;
        this.vx += (avoidX / len) * baseStrength * influence;
        this.vy += (avoidY / len) * baseStrength * influence;

        const currentSpeedMagnitude = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        const maxSpeed = currentSpeed * 1.8;
        if (currentSpeedMagnitude > maxSpeed) {
          this.vx = (this.vx / currentSpeedMagnitude) * maxSpeed;
          this.vy = (this.vy / currentSpeedMagnitude) * maxSpeed;
        }
      }
    }
  }

  private handleTargetSelection(brain: Brain, mods: any, currentSpeed: number): void {
    if (this.isMovingToTarget && this.targetNeuron) {
      if (this.targetNeuron.state !== 'healthy') {
        this.targetNeuron = null;
        this.isMovingToTarget = false;
        const angle = Math.random() * 2 * Math.PI;
        this.vx = Math.cos(angle) * currentSpeed;
        this.vy = Math.sin(angle) * currentSpeed;
      }
      return;
    }

    if (!this.isMovingToTarget && !this.targetNeuron) {
      const actualChance = brain.virusInfectChance * mods.virusInfectChance;
      if (Math.random() < actualChance) {
        const target = this.findHealthyNeuronNearby(brain);
        if (target) {
          this.targetNeuron = target;
          this.isMovingToTarget = true;
          const dx = target.centerX - this.x;
          const dy = target.centerY - this.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist > 0) {
            this.vx = (dx / dist) * currentSpeed;
            this.vy = (dy / dist) * currentSpeed;
          }
        }
      }
    }
  }

  private findHealthyNeuronNearby(brain: Brain): Neuron | null {
    const searchRadius = brain.cellSize * 5;
    let closest: Neuron | null = null;
    let closestDist = Infinity;

    for (const neuron of brain.getNeurons()) {
      if (neuron.state !== 'healthy') continue;
      const dx = neuron.centerX - this.x;
      const dy = neuron.centerY - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < searchRadius && dist < closestDist) {
        closestDist = dist;
        closest = neuron;
      }
    }
    return closest;
  }

  private moveAndBounce(canvasWidth: number, canvasHeight: number, currentSpeed: number): void {
    if (!this.isMovingToTarget) {
      this.directionChangeTimer--;
      if (this.directionChangeTimer <= 0) {
        const angle = Math.random() * 2 * Math.PI;
        this.vx = Math.cos(angle) * currentSpeed;
        this.vy = Math.sin(angle) * currentSpeed;
        this.directionChangeTimer = 20 + Math.random() * 80;
      }
    }

    this.x += this.vx;
    this.y += this.vy;

    if (this.x < this.radius) { this.x = this.radius; this.vx = -this.vx; }
    if (this.x > canvasWidth - this.radius) { this.x = canvasWidth - this.radius; this.vx = -this.vx; }
    if (this.y < this.radius) { this.y = this.radius; this.vy = -this.vy; }
    if (this.y > canvasHeight - this.radius) { this.y = canvasHeight - this.radius; this.vy = -this.vy; }
  }

  private tryInfectTarget(brain: Brain): void {
    if (!this.isMovingToTarget || !this.targetNeuron) return;

    const target = this.targetNeuron;
    if (target.state !== 'healthy') {
      this.targetNeuron = null;
      this.isMovingToTarget = false;
      return;
    }

    const dx = target.centerX - this.x;
    const dy = target.centerY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < this.radius) {
      brain.infectNeuron(target);
      this.isDead = true;
      this.targetNeuron = null;
      this.isMovingToTarget = false;
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    if (this.isDead) return;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#FF1744';
    ctx.fill();
    ctx.closePath();
  }
}