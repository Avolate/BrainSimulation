import { Brain } from './brain';

export abstract class ImmuneCell {
  x: number;
  y: number;
  radius: number;
  speed: number;
  vx: number;
  vy: number;
  alive: boolean = true;

  constructor(x: number, y: number, radius: number, speed: number) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.speed = speed;
    const angle = Math.random() * 2 * Math.PI;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
  }

  abstract update(canvasWidth: number, canvasHeight: number, brain: Brain, mods?: any): void;

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.alive) return;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.getColor();
    ctx.fill();
    ctx.closePath();
  }

  protected abstract getColor(): string;
}