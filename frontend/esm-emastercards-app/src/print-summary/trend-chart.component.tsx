import React from 'react';
import dayjs from 'dayjs';
import { type DatedValue } from './print-summary.resource';
import styles from './print-summary.scss';

const width = 480;
const height = 200;
const pad = { top: 12, right: 16, bottom: 28, left: 44 };

/**
 * A line chart of values over time, drawn as SVG so it prints as sharply as the text around it. It stands in for the
 * legacy summaries' weight and seizure graphs.
 */
const TrendChart: React.FC<{ points: Array<DatedValue>; label: string; unit?: string }> = ({ points, label, unit }) => {
  const data = points
    .map((p) => ({ time: dayjs(p.date).valueOf(), value: Number(p.value) }))
    .filter((p) => Number.isFinite(p.value) && Number.isFinite(p.time))
    .sort((a, b) => a.time - b.time);
  if (data.length === 0) {
    return null;
  }

  const minTime = data[0].time;
  const maxTime = data[data.length - 1].time;
  const values = data.map((p) => p.value);
  const minValue = Math.floor(Math.min(...values));
  const maxValue = Math.ceil(Math.max(...values));
  const timeSpan = maxTime - minTime || 1;
  const valueSpan = maxValue - minValue || 1;
  const innerWidth = width - pad.left - pad.right;
  const innerHeight = height - pad.top - pad.bottom;
  const x = (time: number) =>
    pad.left + (data.length === 1 ? innerWidth / 2 : ((time - minTime) / timeSpan) * innerWidth);
  const y = (value: number) => pad.top + innerHeight - ((value - minValue) / valueSpan) * innerHeight;
  const yTicks = minValue === maxValue ? [minValue] : [minValue, Math.round((minValue + maxValue) / 2), maxValue];

  return (
    <svg
      className={styles.chart}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`${label}: ${data.length} values from ${dayjs(minTime).format('DD-MMM-YYYY')} to ${dayjs(maxTime).format('DD-MMM-YYYY')}`}>
      <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + innerHeight} className={styles.axis} />
      <line
        x1={pad.left}
        y1={pad.top + innerHeight}
        x2={pad.left + innerWidth}
        y2={pad.top + innerHeight}
        className={styles.axis}
      />
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={pad.left} y1={y(v)} x2={pad.left + innerWidth} y2={y(v)} className={styles.gridLine} />
          <text x={pad.left - 6} y={y(v) + 4} textAnchor="end" className={styles.tick}>
            {v}
          </text>
        </g>
      ))}
      <text x={pad.left} y={height - 8} className={styles.tick}>
        {dayjs(minTime).format('MMM YYYY')}
      </text>
      {data.length > 1 && (
        <text x={pad.left + innerWidth} y={height - 8} textAnchor="end" className={styles.tick}>
          {dayjs(maxTime).format('MMM YYYY')}
        </text>
      )}
      {unit && (
        <text x={4} y={pad.top + 4} className={styles.tick}>
          {unit}
        </text>
      )}
      <polyline className={styles.line} points={data.map((p) => `${x(p.time)},${y(p.value)}`).join(' ')} />
      {data.map((p) => (
        <circle key={`${p.time}-${p.value}`} cx={x(p.time)} cy={y(p.value)} r={3} className={styles.point} />
      ))}
    </svg>
  );
};

export default TrendChart;
