import React, { useRef, useEffect } from 'react';

interface PieChartProps {
  data: { healthy: number; latent: number; infected: number; dead: number };
  size?: number;
}

const COLORS = {
  healthy: '#4FC3F7',
  latent: '#FF80AB',
  infected: '#F44336',
  dead: '#BDBDBD',
};

const LABELS = {
  healthy: 'Здоровые',
  latent: 'Латентные',
  infected: 'Инфицированные',
  dead: 'Мёртвые',
};

const PieChart: React.FC<PieChartProps> = ({ data, size = 180 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const total = data.healthy + data.latent + data.infected + data.dead;
  const healthyPercent = total > 0 ? (data.healthy / total) * 100 : 0;

  let statusText = '';
  let statusColor = '';
  if (total === 0) {
    statusText = 'Нет данных';
    statusColor = '#888';
  } else if (healthyPercent > 60) {
    statusText = '🧠 Мозг здоров';
    statusColor = '#4CAF50';
  } else if (healthyPercent >= 30 && healthyPercent <= 60) {
    statusText = '🧠 Когнитивные искажения';
    statusColor = '#FF9800';
  } else if (healthyPercent >= 10 && healthyPercent < 30) {
    statusText = '🧠 Мозг погибает, инвалид';
    statusColor = '#E65100';
  } else {
    statusText = '🧠 Мозг погиб';
    statusColor = '#D32F2F';
  }

  const percentages = {
    healthy: total > 0 ? (data.healthy / total) * 100 : 0,
    latent: total > 0 ? (data.latent / total) * 100 : 0,
    infected: total > 0 ? (data.infected / total) * 100 : 0,
    dead: total > 0 ? (data.dead / total) * 100 : 0,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { healthy, latent, infected, dead } = data;
    const total = healthy + latent + infected + dead;

    ctx.clearRect(0, 0, size, size);

    if (total === 0) {
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2 - 10, 0, Math.PI * 2);
      ctx.strokeStyle = '#ccc';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#eee';
      ctx.fill();
      ctx.fillStyle = '#888';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Нет данных', size / 2, size / 2);
      return;
    }

    const angles: [number, number][] = [];
    let startAngle = -Math.PI / 2;
    const segments = [
      { value: healthy, color: COLORS.healthy },
      { value: latent, color: COLORS.latent },
      { value: infected, color: COLORS.infected },
      { value: dead, color: COLORS.dead },
    ];

    for (const seg of segments) {
      const sliceAngle = (seg.value / total) * Math.PI * 2;
      angles.push([startAngle, startAngle + sliceAngle]);
      startAngle += sliceAngle;
    }

    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2 - 10;

    for (let i = 0; i < segments.length; i++) {
      const [start, end] = angles[i];
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = segments[i].color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }, [data, size]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <canvas
          ref={canvasRef}
          width={size}
          height={size}
          style={{ border: '1px solid #ddd', borderRadius: '8px' }}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '20px 1fr 50px', gap: '6px 8px', alignItems: 'center', width: '160px' }}>
          {(['healthy', 'latent', 'infected', 'dead'] as const).map((key) => (
            <React.Fragment key={key}>
              <span
                style={{
                  display: 'inline-block',
                  width: 14,
                  height: 14,
                  backgroundColor: COLORS[key],
                  borderRadius: '3px',
                  justifySelf: 'center',
                }}
              />
              <span style={{ fontSize: '13px', color: '#333' }}>{LABELS[key]}</span>
              <span
                style={{
                  fontSize: '13px',
                  fontWeight: 'bold',
                  color: '#222',
                  textAlign: 'right',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {percentages[key].toFixed(1)}%
              </span>
            </React.Fragment>
          ))}
        </div>
      </div>
      <div
        style={{
          marginTop: '10px',
          fontSize: '16px',
          fontWeight: 'bold',
          color: statusColor,
          textAlign: 'center',
          whiteSpace: 'nowrap',
        }}
      >
        {statusText}
      </div>
    </div>
  );
};

export default PieChart;