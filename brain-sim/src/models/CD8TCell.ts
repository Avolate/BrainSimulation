import { ImmuneCell } from './ImmuneCell';
import { Brain } from './brain';
import { Neuron } from './neuron';

export class CD8TCell extends ImmuneCell {
  private attackTimer: number = 0;
  private targetNeuron: Neuron | null = null;
  private isAttacking: boolean = false;
  private treatmentsLeft: number = 5; 
  private directionTimer: number = 0;

  constructor(x: number, y: number, radius: number, speed: number) {
    super(x, y, radius, speed);
    this.directionTimer = 50 + Math.random() * 100;
  }

  update(canvasWidth: number, canvasHeight: number, brain: Brain, mods: any): void {
    if (!this.alive) return;

    const speedMod = mods.immuneSpeedBoost;
    const currentSpeed = this.speed * speedMod;

    if (this.isAttacking && this.targetNeuron) {
      if (this.targetNeuron.state !== 'infected') {
        this.isAttacking = false;
        this.targetNeuron = null;
        return;
      }
      brain.addHeat(0.0001);
      this.attackTimer--;
      if (this.attackTimer <= 0) {
        this.targetNeuron.reset();
        this.treatmentsLeft--;
        if (this.treatmentsLeft <= 0) {
          this.alive = false; 
        } else {
          this.isAttacking = false;
          this.targetNeuron = null;
        }
      }
      return;
    }

    let closestRed: Neuron | null = null;
    let minDist = Infinity;
    for (const neuron of brain.getNeurons()) {
      if (neuron.state === 'infected') {
        const dx = neuron.centerX - this.x;
        const dy = neuron.centerY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < minDist) {
          minDist = dist;
          closestRed = neuron;
        }
      }
    }

    if (closestRed) {
      const dx = closestRed.centerX - this.x;
      const dy = closestRed.centerY - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0) {
        this.vx = (dx / dist) * currentSpeed;
        this.vy = (dy / dist) * currentSpeed;
      }
      if (dist < this.radius + brain.cellSize / 2) {
        this.isAttacking = true;
        this.targetNeuron = closestRed;
        this.attackTimer = 40 + Math.floor(Math.random() * 11); 
      }
    } else {
      this.directionTimer--;
      if (this.directionTimer <= 0) {
        const angle = Math.random() * 2 * Math.PI;
        this.vx = Math.cos(angle) * currentSpeed;
        this.vy = Math.sin(angle) * currentSpeed;
        this.directionTimer = 50 + Math.random() * 100;
      }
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
    return '#FFA726';
  }
}