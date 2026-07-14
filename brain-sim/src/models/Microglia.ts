import { ImmuneCell } from './ImmuneCell';
import { Brain } from './brain';

export class Microglia extends ImmuneCell {
  private digestionTimer: number = 0;
  private readonly baseDigestionTime: number = 100;
  private readonly scanRadius: number;

  constructor(x: number, y: number, radius: number, speed: number, cellSize: number) {
    super(x, y, radius, speed);
    this.scanRadius = cellSize * 3;
  }

  update(canvasWidth: number, canvasHeight: number, brain: Brain, mods: any): void {
    if (!this.alive) return;

    const digestionDuration = this.baseDigestionTime * mods.microgliaDigestionSpeed;
    if (this.digestionTimer > 0) this.digestionTimer--;

    const speedMod = mods.immuneSpeedBoost;
    const currentSpeed = this.speed * speedMod;

    let closestVirus: any = null;
    let minDist = Infinity;
    for (const virus of brain.getViruses()) {
      if (virus.isDead) continue;
      const dx = virus.x - this.x;
      const dy = virus.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < this.scanRadius && dist < minDist) {
        minDist = dist;
        closestVirus = virus;
      }
    }

    if (closestVirus) {
      const dx = closestVirus.x - this.x;
      const dy = closestVirus.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 0) {
        const speedFactor = this.digestionTimer > 0 ? 0.2 : 1.0;
        const finalSpeed = currentSpeed * speedFactor;
        this.vx = (dx / dist) * finalSpeed;
        this.vy = (dy / dist) * finalSpeed;
      }
      this.x += this.vx;
      this.y += this.vy;

      if (minDist < this.radius + closestVirus.radius) {
        brain.removeVirus(closestVirus);
        brain.addHeat(0.01);
        this.digestionTimer = digestionDuration;
      }
    } else {
      if (Math.random() < 0.02) {
        const angle = Math.random() * 2 * Math.PI;
        const speedFactor = this.digestionTimer > 0 ? 0.2 : 1.0;
        const finalSpeed = currentSpeed * speedFactor;
        this.vx = Math.cos(angle) * finalSpeed;
        this.vy = Math.sin(angle) * finalSpeed;
      }
      this.x += this.vx;
      this.y += this.vy;
    }

    this.bounce(canvasWidth, canvasHeight);
  }

  private bounce(canvasWidth: number, canvasHeight: number): void {
    if (this.x < this.radius) { this.x = this.radius; this.vx = -this.vx; }
    if (this.x > canvasWidth - this.radius) { this.x = canvasWidth - this.radius; this.vx = -this.vx; }
    if (this.y < this.radius) { this.y = this.radius; this.vy = -this.vy; }
    if (this.y > canvasHeight - this.radius) { this.y = canvasHeight - this.radius; this.vy = -this.vy; }
  }

  protected getColor(): string {
    return '#66BB6A'; 
  }
}