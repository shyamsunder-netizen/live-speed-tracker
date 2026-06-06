import type { Confidence } from '@/types/gps';

interface SpeedometerProps {
  speedKmh: number;
  maxKmh?: number;
  confidence: Confidence;
  isTracking: boolean;
  isReliable: boolean;
}

// ── Geometry ──────────────────────────────────────────────────────────────────
const CX = 150;
const CY = 160;       // push centre down so arc has headroom
const R_TRACK = 118;  // arc radius
const START_DEG = 135;
const SWEEP_DEG = 270;

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function point(deg: number, r: number) {
  return {
    x: CX + r * Math.cos(toRad(deg)),
    y: CY + r * Math.sin(toRad(deg)),
  };
}

function arcPath(startDeg: number, endDeg: number, r: number, sweep: 0 | 1 = 1) {
  const s = point(startDeg, r);
  const e = point(endDeg, r);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 ${large} ${sweep} ${e.x.toFixed(2)} ${e.y.toFixed(2)}`;
}

// ── Colour mapping ────────────────────────────────────────────────────────────
function accentColor(confidence: Confidence, isTracking: boolean, isReliable: boolean) {
  if (!isTracking) return 'hsl(220 15% 25%)';
  if (!isReliable) return 'hsl(0 70% 50%)';
  switch (confidence) {
    case 'HIGH':   return 'hsl(190 100% 50%)';
    case 'MEDIUM': return 'hsl(38 90% 55%)';
    case 'LOW':    return 'hsl(0 70% 50%)';
  }
}

function glowColor(confidence: Confidence, isTracking: boolean, isReliable: boolean) {
  if (!isTracking || !isReliable) return 'hsl(0 70% 50% / 0.4)';
  switch (confidence) {
    case 'HIGH':   return 'hsl(190 100% 50% / 0.4)';
    case 'MEDIUM': return 'hsl(38 90% 55% / 0.4)';
    case 'LOW':    return 'hsl(0 70% 50% / 0.4)';
  }
}

// ── Tick marks ────────────────────────────────────────────────────────────────
const MAJOR_TICKS_KMH = [0, 50, 100, 150, 200, 250, 300];
const MINOR_TICK_STEP = 10;

export default function Speedometer({
  speedKmh,
  maxKmh = 300,
  confidence,
  isTracking,
  isReliable,
}: SpeedometerProps) {
  const clamped = Math.min(Math.max(speedKmh, 0), maxKmh);
  const fraction = clamped / maxKmh;
  const activeDeg = START_DEG + fraction * SWEEP_DEG;

  const accent = accentColor(confidence, isTracking, isReliable);
  const glow   = glowColor(confidence, isTracking, isReliable);

  // Build minor ticks (skip where major ticks are)
  const minorTicks: number[] = [];
  for (let v = 0; v <= maxKmh; v += MINOR_TICK_STEP) {
    if (!MAJOR_TICKS_KMH.includes(v)) minorTicks.push(v);
  }

  const displaySpeed = !isTracking
    ? '---'
    : !isReliable
    ? '---'
    : speedKmh.toFixed(1);

  return (
    <svg
      viewBox="0 0 300 200"
      className="w-full max-w-[320px] mx-auto select-none"
      aria-label={`Speedometer reading ${displaySpeed} km/h`}
    >
      {/* Drop-shadow filter for glow effect */}
      <defs>
        <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feFlood floodColor={glow} result="color" />
          <feComposite in="color" in2="blur" operator="in" result="shadow" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="shadow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Track arc (background ring) */}
      <path
        d={arcPath(START_DEG, START_DEG + SWEEP_DEG, R_TRACK)}
        fill="none"
        stroke="hsl(220 20% 14%)"
        strokeWidth={18}
        strokeLinecap="round"
      />

      {/* Active arc */}
      {isTracking && fraction > 0 && (
        <path
          d={arcPath(START_DEG, activeDeg, R_TRACK)}
          fill="none"
          stroke={accent}
          strokeWidth={18}
          strokeLinecap="round"
          filter="url(#glow)"
        />
      )}

      {/* Minor tick marks */}
      {minorTicks.map((v) => {
        const deg = START_DEG + (v / maxKmh) * SWEEP_DEG;
        const outer = point(deg, R_TRACK + 9);
        const inner = point(deg, R_TRACK + 2);
        return (
          <line
            key={v}
            x1={outer.x} y1={outer.y}
            x2={inner.x} y2={inner.y}
            stroke="hsl(220 15% 30%)"
            strokeWidth={1}
          />
        );
      })}

      {/* Major tick marks + labels */}
      {MAJOR_TICKS_KMH.map((v) => {
        const deg = START_DEG + (v / maxKmh) * SWEEP_DEG;
        const outer = point(deg, R_TRACK + 9);
        const inner = point(deg, R_TRACK - 2);
        const label = point(deg, R_TRACK - 20);
        const isPassed = isTracking && v <= clamped;
        return (
          <g key={v}>
            <line
              x1={outer.x} y1={outer.y}
              x2={inner.x} y2={inner.y}
              stroke={isPassed ? accent : 'hsl(220 15% 40%)'}
              strokeWidth={2}
            />
            <text
              x={label.x}
              y={label.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={9}
              fontFamily="Arial, Roboto, sans-serif"
              fontWeight="600"
              fill={isPassed ? accent : 'hsl(220 10% 45%)'}
            >
              {v}
            </text>
          </g>
        );
      })}

      {/* Needle dot at centre */}
      <circle
        cx={CX}
        cy={CY}
        r={6}
        fill={isTracking ? accent : 'hsl(220 15% 25%)'}
        filter={isTracking ? 'url(#glow)' : undefined}
      />

      {/* Needle line */}
      {isTracking && (() => {
        const tip = point(activeDeg, R_TRACK - 10);
        return (
          <line
            x1={CX} y1={CY}
            x2={tip.x} y2={tip.y}
            stroke={accent}
            strokeWidth={2.5}
            strokeLinecap="round"
            filter="url(#glow)"
          />
        );
      })()}

      {/* Speed readout */}
      {isTracking && !isReliable ? (
        <text
          x={CX} y={CY - 22}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={13}
          fontFamily="Arial, Roboto, sans-serif"
          fontWeight="700"
          fill="hsl(0 70% 55%)"
          letterSpacing="0.5"
        >
          LOW GPS SIGNAL
        </text>
      ) : (
        <text
          x={CX} y={CY - 18}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={isTracking ? 42 : 32}
          fontFamily="Arial, Roboto, sans-serif"
          fontWeight="700"
          fill={isTracking ? 'hsl(210 30% 92%)' : 'hsl(220 15% 30%)'}
          letterSpacing="-1"
        >
          {displaySpeed}
        </text>
      )}

      {/* km/h label */}
      <text
        x={CX} y={CY + 12}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={11}
        fontFamily="Arial, Roboto, sans-serif"
        fontWeight="600"
        fill="hsl(220 10% 45%)"
        letterSpacing="2"
      >
        KM/H
      </text>
    </svg>
  );
}
