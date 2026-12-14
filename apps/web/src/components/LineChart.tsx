const WIDTH = 100;
const HEIGHT = 40;

export interface Series {
  id: string;
  points: number[];
}

function toPolyline(points: number[], min: number, max: number): string {
  const span = max - min || 1;
  const step = points.length > 1 ? WIDTH / (points.length - 1) : 0;
  return points.map((p, i) => `${(i * step).toFixed(2)},${(HEIGHT - ((p - min) / span) * HEIGHT).toFixed(2)}`).join(" ");
}

/** Small inline SVG line chart; each series is coloured by a design token via dashboard.css. */
export function LineChart({ label, series }: { label: string; series: Series[] }) {
  const all = series.flatMap((s) => s.points);
  const min = Math.min(...all);
  const max = Math.max(...all);
  return (
    <svg
      className="line-chart"
      role="img"
      aria-label={label}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
    >
      {series.map((s, i) => (
        <polyline
          key={s.id}
          data-series={s.id}
          className={`chart-line chart-line-${i + 1}`}
          points={toPolyline(s.points, min, max)}
        />
      ))}
    </svg>
  );
}
