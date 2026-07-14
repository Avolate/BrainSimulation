import { Neuron } from './neuron';
import { Virus } from './virus';
import { Microglia } from './Microglia';
import { NKCell } from './NKCell';
import { CD8TCell } from './CD8TCell';

export interface BrainParams {
  initialVirusesCount: number;
  virusInfectChance: number;
  immuneMultiplier: number;
  cd8Delay: number;
}

export class Brain {
  private static instance: Brain | null = null;

  private neurons: Neuron[] = [];
  private viruses: Virus[] = [];
  private microglia: Microglia[] = [];
  private nkCells: NKCell[] = [];
  private cd8Cells: CD8TCell[] = [];

  public rows: number;
  public cols: number;
  public cellSize: number;
  public canvasWidth: number;
  public canvasHeight: number;

  public initialVirusesCount: number;
  public virusInfectChance: number;
  public immuneMultiplier: number;
  public cd8Delay: number;

  private frameCounter: number = 0;
  private firstRedFrame: number | null = null;
  private cd8Activated: boolean = false;
  private cd8SpawnCounter: number = 0;
  private actualCd8Delay: number = 0;
  private hasRed: boolean = false;
  private framesWithoutRed: number = 0;
  private readonly resetThreshold: number = 60;

  private antibioticEffects: { x: number; y: number; currentRadius: number; maxRadius: number; progress: number; duration: number; active: boolean }[] = [];

  public currentTemperature: number = 36.6;
  private targetTemperature: number = 36.6;
  private readonly baseTemperature: number = 36.6;
  private readonly maxTemperature: number = 42.5;
  private readonly heatUpdateSpeed: number = 0.05;

  private isBrainDead: boolean = false;
  private readonly brainDeathThreshold: number = 0.1; // 10% здоровых

  private constructor(rows: number, cols: number, cellSize: number, params: BrainParams) {
    this.rows = rows;
    this.cols = cols;
    this.cellSize = cellSize;
    this.canvasWidth = cols * cellSize;
    this.canvasHeight = rows * cellSize;

    this.initialVirusesCount = params.initialVirusesCount;
    this.virusInfectChance = params.virusInfectChance;
    this.immuneMultiplier = params.immuneMultiplier;
    this.cd8Delay = params.cd8Delay;
    this.actualCd8Delay = this.cd8Delay * (0.8 + Math.random() * 0.4);

    this.initNeurons();
    this.spawnInitialImmuneCells();
  }

  public static getInstance(rows?: number, cols?: number, cellSize?: number, params?: BrainParams): Brain {
    if (!Brain.instance) {
      if (rows === undefined || cols === undefined || cellSize === undefined || params === undefined) {
        throw new Error('Все параметры обязательны при первом вызове');
      }
      Brain.instance = new Brain(rows, cols, cellSize, params);
    }
    return Brain.instance;
  }

  public static reset(rows: number, cols: number, cellSize: number, params: BrainParams): void {
    Brain.instance = new Brain(rows, cols, cellSize, params);
  }

  private initNeurons(): void {
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x = c * this.cellSize;
        const y = r * this.cellSize;
        this.neurons.push(new Neuron(x, y, this.cellSize));
      }
    }
  }

  private spawnInitialImmuneCells(): void {
    const total = this.neurons.length;
    let microgliaCount = Math.floor(total * (0.05 + Math.random() * 0.05) * this.immuneMultiplier);
    let nkCount = Math.floor(microgliaCount / 2);

    const mRadius = this.cellSize * 0.3;
    const mSpeed = 1.5;
    for (let i = 0; i < microgliaCount; i++) {
      const x = mRadius + Math.random() * (this.canvasWidth - 2 * mRadius);
      const y = mRadius + Math.random() * (this.canvasHeight - 2 * mRadius);
      this.microglia.push(new Microglia(x, y, mRadius, mSpeed, this.cellSize));
    }

    const nkRadius = this.cellSize * 0.35;
    const nkSpeed = 1.8;
    for (let i = 0; i < nkCount; i++) {
      const x = nkRadius + Math.random() * (this.canvasWidth - 2 * nkRadius);
      const y = nkRadius + Math.random() * (this.canvasHeight - 2 * nkRadius);
      this.nkCells.push(new NKCell(x, y, nkRadius, nkSpeed, this.cellSize));
    }
  }


private spawnNKFromParent(): void {
  const aliveNK = this.nkCells.filter(nk => nk.alive);
  if (aliveNK.length === 0) {
    return; 
  }

  const parent = aliveNK[Math.floor(Math.random() * aliveNK.length)];

  const distance = this.cellSize * (1.5 + Math.random() * 1.5);
  const angle = Math.random() * 2 * Math.PI;

  let newX = parent.x + Math.cos(angle) * distance;
  let newY = parent.y + Math.sin(angle) * distance;

  const radius = this.cellSize * 0.35;
  newX = Math.max(radius, Math.min(this.canvasWidth - radius, newX));
  newY = Math.max(radius, Math.min(this.canvasHeight - radius, newY));

  const speed = 1.8;
  this.nkCells.push(new NKCell(newX, newY, radius, speed, this.cellSize));
}

  private spawnCD8Group(): void {
    const groupSize = 3 + Math.floor(Math.random() * 3);
    const radius = this.cellSize * 0.3;
    const speed = 2.0;
    for (let i = 0; i < groupSize; i++) {
      const side = Math.floor(Math.random() * 4);
      let x, y;
      if (side === 0) { x = Math.random() * this.canvasWidth; y = radius; }
      else if (side === 1) { x = this.canvasWidth - radius; y = Math.random() * this.canvasHeight; }
      else if (side === 2) { x = Math.random() * this.canvasWidth; y = this.canvasHeight - radius; }
      else { x = radius; y = Math.random() * this.canvasHeight; }
      this.cd8Cells.push(new CD8TCell(x, y, radius, speed));
    }
  }

  public getRandomHealthyNeuron(): Neuron | null {
    const healthy = this.neurons.filter(n => n.state === 'healthy');
    if (healthy.length === 0) return null;
    const idx = Math.floor(Math.random() * healthy.length);
    return healthy[idx];
  }

  public infectNeuron(neuron: Neuron): void {
    if (neuron.state === 'healthy') {
      neuron.setLatent();
    }
  }

  public resetNeurons(): void {
    this.neurons.forEach(n => n.reset());
  }

  public getNeurons(): readonly Neuron[] {
    return this.neurons;
  }

  public getNeuronCounts(): { healthy: number; latent: number; infected: number; dead: number } {
    let healthy = 0, latent = 0, infected = 0, dead = 0;
    for (const n of this.neurons) {
      switch (n.state) {
        case 'healthy': healthy++; break;
        case 'latent': latent++; break;
        case 'infected': infected++; break;
        case 'dead': dead++; break;
      }
    }
    return { healthy, latent, infected, dead };
  }

  public addVirus(virus: Virus): void {
    this.viruses.push(virus);
  }

  public removeVirus(virus: Virus): void {
    const idx = this.viruses.indexOf(virus);
    if (idx !== -1) this.viruses.splice(idx, 1);
  }

  public clearViruses(): void {
    this.viruses = [];
  }

  public createVirus(x: number, y: number, radius: number, speed: number): void {
    this.viruses.push(new Virus(x, y, radius, speed));
  }

  public getViruses(): readonly Virus[] {
    return this.viruses;
  }

  public getInitialVirusesCount(): number {
    return this.initialVirusesCount;
  }

  public createAntibioticEffect(x: number, y: number, radiusInCells: number): void {
    const maxRadius = radiusInCells * this.cellSize;
    this.antibioticEffects.push({
      x,
      y,
      currentRadius: 0,
      maxRadius,
      progress: 0,
      duration: 20,
      active: true
    });
  }

  private updateAntibioticEffects(): void {
    for (const effect of this.antibioticEffects) {
      if (!effect.active) continue;
      effect.progress++;
      const t = effect.progress / effect.duration;
      effect.currentRadius = effect.maxRadius * Math.min(t, 1);
      if (t >= 1) {
        this.applyAntibioticEffect(effect.x, effect.y, effect.maxRadius / this.cellSize);
        effect.active = false;
      }
    }
    this.antibioticEffects = this.antibioticEffects.filter(e => e.active);
  }

  private applyAntibioticEffect(centerX: number, centerY: number, radiusInCells: number): void {
    const radiusPx = radiusInCells * this.cellSize;

    const virusesToRemove: Virus[] = [];
    for (const v of this.viruses) {
      const dx = v.x - centerX;
      const dy = v.y - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < radiusPx) virusesToRemove.push(v);
    }
    for (const v of virusesToRemove) this.removeVirus(v);

    for (const n of this.neurons) {
      const dx = n.centerX - centerX;
      const dy = n.centerY - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < radiusPx) {
        if (n.state === 'infected') n.dieWithoutRelease();
        else if (n.state === 'latent') n.reset();
      }
    }
  }

  private drawAntibioticEffects(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const effect of this.antibioticEffects) {
      if (!effect.active) continue;
      const t = effect.progress / effect.duration;
      const alpha = 0.6 * (1 - t);
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, effect.currentRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(0, 255, 100, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, effect.currentRadius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 255, 100, ${alpha * 0.2})`;
      ctx.fill();
    }
    ctx.restore();
  }

  public addHeat(amount: number): void {
    if (this.isBrainDead) return;
    this.targetTemperature = Math.min(this.targetTemperature + amount, this.maxTemperature);
  }

  public getTemperature(): number {
    return this.currentTemperature;
  }

  public getModifiers() {
    const delta = this.currentTemperature - this.baseTemperature;
    const virusSpeed = Math.max(0.1, 1 - delta * 0.08);
    const virusInfectChance = Math.max(0.1, 1 - delta * 0.06);
    const infectedDurationReduction = Math.max(0, delta * 50);
    const latentDurationReduction = Math.max(0, delta * 20);
    const immuneSpeedBoost = 1 + delta * 0.05;
    const microgliaDigestionSpeed = Math.max(0.1, 1 - delta * 0.04);
    return {
      virusSpeed,
      virusInfectChance,
      infectedDurationReduction,
      latentDurationReduction,
      immuneSpeedBoost,
      microgliaDigestionSpeed,
    };
  }

  private updateTemperature(): void {
    if (this.isBrainDead) {
      if (this.currentTemperature > 30) {
        this.currentTemperature -= 0.02;
        if (this.currentTemperature < 30) this.currentTemperature = 30;
      } else if (this.currentTemperature < 30) {
        this.currentTemperature += 0.02;
        if (this.currentTemperature > 30) this.currentTemperature = 30;
      }
      this.targetTemperature = 30;
      return;
    }

    if (!this.hasRed) {
      if (this.currentTemperature > this.baseTemperature) {
        this.currentTemperature -= 0.01;
        if (this.currentTemperature < this.baseTemperature) this.currentTemperature = this.baseTemperature;
      }
      if (this.targetTemperature > this.baseTemperature) {
        this.targetTemperature -= 0.005;
        if (this.targetTemperature < this.baseTemperature) this.targetTemperature = this.baseTemperature;
      }
    } else {
      if (this.currentTemperature < this.targetTemperature) {
        this.currentTemperature += this.heatUpdateSpeed;
        if (this.currentTemperature > this.targetTemperature) this.currentTemperature = this.targetTemperature;
      } else if (this.currentTemperature > this.targetTemperature) {
        this.currentTemperature -= this.heatUpdateSpeed;
        if (this.currentTemperature < this.targetTemperature) this.currentTemperature = this.targetTemperature;
      }
    }
  }

  private applyHighTemperatureEffects(): void {
    if (this.currentTemperature > 40) {
      if (Math.random() < 0.01) {
        const nonDead = this.neurons.filter(n => n.state !== 'dead');
        if (nonDead.length > 0) {
          const victim = nonDead[Math.floor(Math.random() * nonDead.length)];
          victim.dieWithoutRelease();
        }
      }
      if (Math.random() < 0.005) {
        const immuneCells = [...this.microglia, ...this.nkCells, ...this.cd8Cells].filter(c => c.alive);
        if (immuneCells.length > 0) {
          const victim = immuneCells[Math.floor(Math.random() * immuneCells.length)];
          victim.alive = false;
        }
      }
    }
  }

  private checkBrainDeath(): void {
    if (this.isBrainDead) return;
    const total = this.neurons.length;
    if (total === 0) return;
    const healthy = this.neurons.filter(n => n.state === 'healthy').length;
    const healthyPercent = healthy / total;
    if (healthyPercent < this.brainDeathThreshold) {
      this.isBrainDead = true;
      this.targetTemperature = 30;
    }
  }

  public updateNeurons(): void {
    this.hasRed = false;
    for (const n of this.neurons) {
      n.update(this);
      if (n.state === 'infected') this.hasRed = true;
    }
    if (this.hasRed) {
      this.framesWithoutRed = 0;
      if (!this.cd8Activated && this.firstRedFrame === null) {
        this.firstRedFrame = this.frameCounter;
      }
    }
    this.checkBrainDeath();
  }

  public updateViruses(): void {
    const mods = this.getModifiers();
    for (const v of this.viruses) {
      v.update(this.canvasWidth, this.canvasHeight, this, mods);
    }
    this.viruses = this.viruses.filter(v => !v.isDead);
  }

public updateImmuneCells(): void {

  this.frameCounter++;

  this.updateTemperature();
  this.applyHighTemperatureEffects();

  if (!this.hasRed) {
    this.framesWithoutRed++;
  } else {
    this.framesWithoutRed = 0;
  }

  if (this.framesWithoutRed > this.resetThreshold) {
    if (this.cd8Activated) {
      this.cd8Activated = false;
      this.cd8SpawnCounter = 0;
      this.firstRedFrame = null;
    }
    if (this.firstRedFrame !== null && !this.cd8Activated) {
      this.firstRedFrame = null;
    }
  }

  if (this.frameCounter % 500 === 0 && (this.viruses.length > 0 || this.hasRed) && !this.isBrainDead) {
    this.spawnNKFromParent();
  }

  const mods = this.getModifiers();
  for (const m of this.microglia) {
    m.update(this.canvasWidth, this.canvasHeight, this, mods);
  }
  this.microglia = this.microglia.filter(m => m.alive);

  for (const nk of this.nkCells) {
    nk.update(this.canvasWidth, this.canvasHeight, this, mods);
  }
  this.nkCells = this.nkCells.filter(nk => nk.alive);

  if (!this.cd8Activated && this.firstRedFrame !== null) {
    if (this.frameCounter - this.firstRedFrame >= this.actualCd8Delay) {
      this.cd8Activated = true;
      this.cd8SpawnCounter = 0;
    }
  }

  if (this.cd8Activated) {
    this.cd8SpawnCounter++;
    if (this.cd8SpawnCounter >= 200) {
      this.cd8SpawnCounter = 0;
      this.spawnCD8Group();
    }
  }

  for (const cd8 of this.cd8Cells) {
    cd8.update(this.canvasWidth, this.canvasHeight, this, mods);
  }
  this.cd8Cells = this.cd8Cells.filter(cd8 => cd8.alive);
  this.updateAntibioticEffects();

  if (this.isBrainDead) {
    if (Math.random() < 0.05) {
      const nonDead = this.neurons.filter(n => n.state !== 'dead');
      if (nonDead.length > 0) {
        const victim = nonDead[Math.floor(Math.random() * nonDead.length)];
        victim.dieWithoutRelease(); 
      }
    }

    if (Math.random() < 0.03) {
      const immuneCells = [...this.microglia, ...this.nkCells, ...this.cd8Cells].filter(c => c.alive);
      if (immuneCells.length > 0) {
        const victim = immuneCells[Math.floor(Math.random() * immuneCells.length)];
        victim.alive = false; 
      }
    }
  }
}

  public draw(ctx: CanvasRenderingContext2D): void {
    ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

    for (const n of this.neurons) n.draw(ctx);
    for (const v of this.viruses) v.draw(ctx);
    for (const m of this.microglia) m.draw(ctx);
    for (const nk of this.nkCells) nk.draw(ctx);
    for (const cd8 of this.cd8Cells) cd8.draw(ctx);

    this.drawAntibioticEffects(ctx);
  }
}