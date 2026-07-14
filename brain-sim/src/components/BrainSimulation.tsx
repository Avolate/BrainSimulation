import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Brain } from '../models/brain';
import { Virus } from '../models/virus';
import PieChart from './PieChart';
import TemperatureDisplay from './TemperatureDisplay';

const BrainSimulation: React.FC = () => {
  const [rows, setRows] = useState<number>(20);
  const [cols, setCols] = useState<number>(20);
  const [cellSize, setCellSize] = useState<number>(25);
  
  const [initialViruses, setInitialViruses] = useState<number>(7);
  const [virusInfectChance, setVirusInfectChance] = useState<number>(0.007);
  const [immuneMultiplier, setImmuneMultiplier] = useState<number>(1.0);
  const [cd8Delay, setCd8Delay] = useState<number>(2600);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(1);
  const [neuronCounts, setNeuronCounts] = useState({ healthy: 0, latent: 0, infected: 0, dead: 0 });
  const [temperature, setTemperature] = useState<number>(36.6);

  const isRunningRef = useRef(isRunning);
  const speedRef = useRef(speed);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const brainRef = useRef<Brain | null>(null);
  const animationIdRef = useRef<number | null>(null);

  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const initBrain = useCallback(() => {
    Brain.reset(rows, cols, cellSize, {
      initialVirusesCount: initialViruses,
      virusInfectChance: virusInfectChance,
      immuneMultiplier: immuneMultiplier,
      cd8Delay: cd8Delay
    });
    brainRef.current = Brain.getInstance();
  }, [rows, cols, cellSize, initialViruses, virusInfectChance, immuneMultiplier, cd8Delay]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const brain = brainRef.current;
    if (!canvas || !brain) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    brain.draw(ctx);
  }, []);

  const step = useCallback(() => {
    const brain = brainRef.current;
    if (!brain) return;
    brain.updateNeurons();
    if (isRunningRef.current) {
      brain.updateViruses();
      brain.updateImmuneCells();
    }
  }, []);

  const update = useCallback(() => {
    const count = speedRef.current;
    for (let i = 0; i < count; i++) {
      step();
    }
    const brain = brainRef.current;
    if (brain) {
      setNeuronCounts(brain.getNeuronCounts());
      setTemperature(brain.getTemperature());
    }
  }, [step]);

  const gameLoop = useCallback(() => {
    update();
    draw();
    animationIdRef.current = requestAnimationFrame(gameLoop);
  }, [update, draw]);

  useEffect(() => {
    if (animationIdRef.current) {
      cancelAnimationFrame(animationIdRef.current);
      animationIdRef.current = null;
    }
    initBrain();
    const brain = brainRef.current;
    if (brain) {
      setNeuronCounts(brain.getNeuronCounts());
      setTemperature(brain.getTemperature());
    }
    gameLoop();
    return () => {
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
        animationIdRef.current = null;
      }
    };
  }, [initBrain, gameLoop]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isRunningRef.current) return;
    const brain = brainRef.current;
    if (!brain) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    const virusRadius = cellSize * 0.2;
    const speedVal = 1.5;
    const clampedX = Math.max(virusRadius, Math.min(brain.canvasWidth - virusRadius, mouseX));
    const clampedY = Math.max(virusRadius, Math.min(brain.canvasHeight - virusRadius, mouseY));

    const virus = new Virus(clampedX, clampedY, virusRadius, speedVal);
    brain.addVirus(virus);
  };

  const handleCanvasContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    if (!isRunningRef.current) return;
    const brain = brainRef.current;
    if (!brain) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mouseX = (e.clientX - rect.left) * scaleX;
    const mouseY = (e.clientY - rect.top) * scaleY;

    const radiusInCells = 3;
    brain.createAntibioticEffect(mouseX, mouseY, radiusInCells);
  };

  const handleRowsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val)) setRows(val);
  };
  const handleColsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val)) setCols(val);
  };
  const handleCellSizeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value, 10);
    if (!isNaN(val)) setCellSize(val);
  };
  const handleInitialVirusesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInitialViruses(parseInt(e.target.value, 10));
  };
  const handleVirusInfectChanceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setVirusInfectChance(parseFloat(e.target.value));
  };
  const handleImmuneMultiplierChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImmuneMultiplier(parseFloat(e.target.value));
  };
  const handleCd8DelayChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCd8Delay(parseInt(e.target.value, 10));
  };

  const handleStart = () => {
    const brain = brainRef.current;
    if (!brain) return;
    const numViruses = brain.getInitialVirusesCount();
    const virusRadius = cellSize * 0.2;
    const speedVal = 1.5;
    for (let i = 0; i < numViruses; i++) {
      const x = Math.random() * (brain.canvasWidth - 2 * virusRadius) + virusRadius;
      const y = Math.random() * (brain.canvasHeight - 2 * virusRadius) + virusRadius;
      const virus = new Virus(x, y, virusRadius, speedVal);
      brain.addVirus(virus);
    }
    setSpeed(1);
    setIsRunning(true);
    if (brain) {
      setNeuronCounts(brain.getNeuronCounts());
      setTemperature(brain.getTemperature());
    }
  };

  const handleReset = () => {
    Brain.reset(rows, cols, cellSize, {
      initialVirusesCount: initialViruses,
      virusInfectChance: virusInfectChance,
      immuneMultiplier: immuneMultiplier,
      cd8Delay: cd8Delay
    });
    brainRef.current = Brain.getInstance();
    setSpeed(1);
    setIsRunning(false);
    const brain = brainRef.current;
    if (brain) {
      setNeuronCounts(brain.getNeuronCounts());
      setTemperature(brain.getTemperature());
    }
  };

  const setSpeedFactor = (factor: number) => {
    setSpeed(factor);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
      {!isRunning ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <label>Строк: <input type="number" value={rows} onChange={handleRowsChange} min={5} max={50} style={{ width: '60px', marginLeft: '5px' }} /></label>
            <label>Столбцов: <input type="number" value={cols} onChange={handleColsChange} min={5} max={50} style={{ width: '60px', marginLeft: '5px' }} /></label>
            <label>Размер клетки: <input type="number" value={cellSize} onChange={handleCellSizeChange} min={10} max={60} style={{ width: '60px', marginLeft: '5px' }} /></label>
          </div>
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <label>Начальных вирусов: {initialViruses} <input type="range" min="1" max="20" value={initialViruses} onChange={handleInitialVirusesChange} step="1" /></label>
            <label>Шанс заражения: {(virusInfectChance * 100).toFixed(1)}% <input type="range" min="0.001" max="0.02" value={virusInfectChance} onChange={handleVirusInfectChanceChange} step="0.001" /></label>
            <label>Множитель иммунных: {immuneMultiplier.toFixed(1)} <input type="range" min="0.5" max="2.0" value={immuneMultiplier} onChange={handleImmuneMultiplierChange} step="0.1" /></label>
            <label>Задержка CD8: {cd8Delay} кадров <input type="range" min="500" max="4000" value={cd8Delay} onChange={handleCd8DelayChange} step="100" /></label>
          </div>
          <button onClick={handleStart}>Запустить симуляцию</button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
          <button onClick={handleReset}>Сбросить</button>
          <button onClick={() => setSpeedFactor(1)} style={{ fontWeight: speed === 1 ? 'bold' : 'normal' }}>×1</button>
          <button onClick={() => setSpeedFactor(2)} style={{ fontWeight: speed === 2 ? 'bold' : 'normal' }}>×2</button>
          <button onClick={() => setSpeedFactor(4)} style={{ fontWeight: speed === 4 ? 'bold' : 'normal' }}>×4</button>
          <button onClick={() => setSpeedFactor(16)} style={{ fontWeight: speed === 16 ? 'bold' : 'normal' }}>×16</button>
          <span style={{ fontSize: '14px', color: '#555' }}>Скорость: {speed}×</span>
        </div>
      )}
      <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
        <canvas
          ref={canvasRef}
          width={cols * cellSize}
          height={rows * cellSize}
          style={{ border: '1px solid #ccc', background: '#f5f5f5', cursor: 'crosshair' }}
          onClick={handleCanvasClick}
          onContextMenu={handleCanvasContextMenu}
        />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <PieChart data={neuronCounts} size={180} />
          <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>Состояния нейронов</div>
        </div>
        <TemperatureDisplay temperature={temperature} />
      </div>
      {isRunning && (
        <div style={{ fontSize: '12px', color: '#666' }}>
          ЛКМ – создать вирус | ПКМ – антибиотик (радиус 3 клетки) | Скорость: {speed}×
        </div>
      )}
    </div>
  );
};

export default BrainSimulation;