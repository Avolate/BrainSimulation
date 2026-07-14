export type NeuronState = 'healthy' | 'latent' | 'infected' | 'dead';

export const BASE_LATENT_DURATION = 180;
export const BASE_INFECTED_DURATION = 300;
export const VIRUS_GENERATION_INTERVAL = 60;

export class Neuron {
  public x: number;
  public y: number;
  public size: number;
  public state: NeuronState = 'healthy';
  public centerX: number;
  public centerY: number;

  private stateTimer: number = 0;
  private generationTimer: number = 0;

  constructor(x: number, y: number, size: number) {
    this.x = x;
    this.y = y;
    this.size = size;
    this.centerX = x + size / 2;
    this.centerY = y + size / 2;
  }

  public setLatent(): void {
    if (this.state === 'healthy') {
      this.state = 'latent';
      this.stateTimer = 0;
      this.generationTimer = 0;
    }
  }

  public reset(): void {
    this.state = 'healthy';
    this.stateTimer = 0;
    this.generationTimer = 0;
  }

  public update(brain: any): void {
    const mods = brain.getModifiers();
    let latentDur = Math.max(30, BASE_LATENT_DURATION - mods.latentDurationReduction);
    let infectedDur = Math.max(50, BASE_INFECTED_DURATION - mods.infectedDurationReduction);

    switch (this.state) {
      case 'latent':
        this.stateTimer++;
        if (this.stateTimer >= latentDur) {
          this.state = 'infected';
          this.stateTimer = 0;
          this.generationTimer = 0;
        }
        break;

      case 'infected':
        this.stateTimer++;
        this.generationTimer++;
        brain.addHeat(0.0001);
        if (this.generationTimer >= VIRUS_GENERATION_INTERVAL) {
          this.generationTimer = 0;
          this.spawnVirus(brain);
        }
        if (this.stateTimer >= infectedDur) {
          this.die(brain);
        }
        break;

      case 'dead':
        break;
    }
  }

  public die(brain: any): void {
    this.state = 'dead';
    this.releaseViruses(brain);
  }

  public dieWithoutRelease(): void {
    this.state = 'dead';
  }

  private spawnVirus(brain: any): void {
    const virusRadius = this.size * 0.175;
    const speed = 1.5;
    const margin = virusRadius + 2;
    const x = this.x + margin + Math.random() * (this.size - 2 * margin);
    const y = this.y + margin + Math.random() * (this.size - 2 * margin);
    brain.createVirus(x, y, virusRadius, speed);
  }

  private releaseViruses(brain: any): void {
    const viruses = brain.getViruses();
    const inside: any[] = [];
    for (const v of viruses) {
      if (v.x >= this.x && v.x <= this.x + this.size &&
          v.y >= this.y && v.y <= this.y + this.size) {
        inside.push(v);
      }
    }

    const margin = 10;
    for (const v of inside) {
      const x = this.x - margin + Math.random() * (this.size + 2 * margin);
      const y = this.y - margin + Math.random() * (this.size + 2 * margin);
      const clampedX = Math.max(v.radius, Math.min(brain.canvasWidth - v.radius, x));
      const clampedY = Math.max(v.radius, Math.min(brain.canvasHeight - v.radius, y));
      v.x = clampedX;
      v.y = clampedY;
    }

    const minRelease = 2;
    const extra = Math.max(0, minRelease - inside.length);
    const virusRadius = this.size * 0.175;
    const speed = 1.5;
    for (let i = 0; i < extra; i++) {
      const x = this.x - margin + Math.random() * (this.size + 2 * margin);
      const y = this.y - margin + Math.random() * (this.size + 2 * margin);
      brain.createVirus(x, y, virusRadius, speed);
    }
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    let color: string;
    switch (this.state) {
      case 'healthy': color = '#4FC3F7'; break;
      case 'latent':  color = '#FF80AB'; break;
      case 'infected': color = '#F44336'; break;
      case 'dead':    color = '#BDBDBD'; break;
      default:        color = '#4FC3F7';
    }
    ctx.fillStyle = color;
    ctx.fillRect(this.x, this.y, this.size, this.size);
    ctx.strokeStyle = '#B3E5FC';
    ctx.strokeRect(this.x, this.y, this.size, this.size);
  }
}