import { ImmuneCell } from './ImmuneCell';
import { Brain } from './brain';
import { Neuron } from './neuron';

export class NKCell extends ImmuneCell {
  private state: 'idle' | 'chasing' | 'attacking' = 'idle';
  private directionTimer: number = 0;
  private attackTimer: number = 0;
  private targetNeuron: Neuron | null = null;
  private killsLeft: number = 5;
  private readonly scanRadius: number;
  private readonly attackDuration: number = 200;

  constructor(x: number, y: number, radius: number, speed: number, cellSize: number) {
    super(x, y, radius, speed);
    this.scanRadius = cellSize * 3;
    this.directionTimer = 100;
  }

  update(canvasWidth: number, canvasHeight: number, brain: Brain, mods: any): void {
    if (!this.alive) return;

    const speedMod = mods.immuneSpeedBoost;
    const currentSpeed = this.speed * speedMod;

    if (this.state === 'attacking') {
      if (!this.targetNeuron || this.targetNeuron.state !== 'infected') {
        this.state = 'idle';
        this.targetNeuron = null;
        this.directionTimer = 0;
      } else {
        brain.addHeat(0.0001);
        this.attackTimer--;
        if (this.attackTimer <= 0) {
          this.targetNeuron.die(brain);
          this.killsLeft--;
          if (this.killsLeft <= 0) {
            this.alive = false;
          } else {
            this.state = 'idle';
            this.targetNeuron = null;
            this.directionTimer = 0;
          }
        }
      }
      return;
    }

    if (this.state === 'chasing') {
      if (!this.targetNeuron || this.targetNeuron.state !== 'infected') {
        this.state = 'idle';
        this.targetNeuron = null;
        this.directionTimer = 0;
      } else {
        const dx = this.targetNeuron.centerX - this.x;
        const dy = this.targetNeuron.centerY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < this.radius + brain.cellSize / 2) {
          this.state = 'attacking';
          this.attackTimer = this.attackDuration;
          return;
        }
        if (dist > 0) {
          this.vx = (dx / dist) * currentSpeed;
          this.vy = (dy / dist) * currentSpeed;
        }
        this.x += this.vx;
        this.y += this.vy;
        this.bounce(canvasWidth, canvasHeight);
        return;
      }
    }

    let closestRed: Neuron | null = null;
    let closestDist = Infinity;
    for (const neuron of brain.getNeurons()) {
      if (neuron.state === 'infected') {
        const dx = neuron.centerX - this.x;
        const dy = neuron.centerY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < this.scanRadius && dist < closestDist) {
          closestDist = dist;
          closestRed = neuron;
        }
      }
    }

    if (closestRed) {
      this.targetNeuron = closestRed;
      this.state = 'chasing';
      return;
    }

    this.directionTimer--;
    if (this.directionTimer <= 0) {
      const angle = Math.random() * 2 * Math.PI;
      this.vx = Math.cos(angle) * currentSpeed;
      this.vy = Math.sin(angle) * currentSpeed;
      this.directionTimer = 100;
    }
    this.x += this.vx;
    this.y += this.vy;
    this.bounce(canvasWidth, canvasHeight);
  }

  private bounce(canvasWidth: number, canvasHeight: number): void {
    if (this.x < this.radius) { this.x = this.radius; this.vx = -this.vx; }
    if (this.x > canvasWidth - this.radius) { this.x = canvasWidth - this.radius; this.vx = -this.vx; }
    if (this.y < this.radius) { this.y = this.radius; this.vy = -this.vy; }
    if (this.y > canvasHeight - this.radius) { this.y = canvasHeight - this.radius; this.vy = -this.vy; }
  }

  protected getColor(): string {
    return '#AB47BC';
  }
}