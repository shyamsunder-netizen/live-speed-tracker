import { useMemo } from 'react';
import { motion } from 'framer-motion';

interface SpeedometerProps {
  speedDisplay: number;
  maxSpeedDisplay?: number;
  isTracking: boolean;
  isReliable: boolean;
  unitLabel: string;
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

// ── Speed Zones ───────────────────────────────────────────────────────────────
const ZONES = [
  { threshold: 0,   color: 'hsl(var(--speed-zone-0))', glow: 'hsl(var(--speed-zone-0) / 0.5)' },
  { threshold: 40,  color: 'hsl(var(--speed-zone-40))', glow: 'hsl(var(--speed-zone-40) / 0.5)' },
  { threshold: 80,  color: 'hsl(var(--speed-zone-80))', glow: 'hsl(var(--speed-zone-80) / 0.5)' },
  { threshold: 120, color: 'hsl(var(--speed-zone-120))', glow: 'hsl(var(--speed-zone-120) / 0.5)' },
  { threshold: 180, color: 'hsl(var(--speed-zone-180))', glow: 'hsl(var(--speed-zone-180) / 0.5)' },
];

function getZoneStyles(speed: number) {
  let activeZone = ZONES[0];
  for (let i = ZONES.length - 1; i >= 0; i--) {
    if (speed >= ZONES[i].threshold) {
      activeZone = ZONES[i];
      break;
    }
  }
  return activeZone;
}

export default function Speedometer({
  speedDisplay,
  maxSpeedDisplay = 300, // this max could scale based on unit (e.g. 180 for mph), but keeping simple
  isTracking,
  isReliable,
  unitLabel
}: SpeedometerProps) {
  const clamped = Math.min(Math.max(speedDisplay, 0), maxSpeedDisplay);
  const fraction = clamped / maxSpeedDisplay;
  const activeDeg = START_DEG + fraction * SWEEP_DEG;

  const { color: accent, glow } = useMemo(() => {
    if (!isTracking) return { color: 'hsl(220 15% 25%)', glow: 'transparent' };
    if (!isReliable) return { color: 'hsl(220 15% 40%)', glow: 'transparent' };
    return getZoneStyles(speedDisplay);
  }, [speedDisplay, isTracking, isReliable]);

  const displayString = !isTracking || !isReliable ? '---' : speedDisplay.toFixed(1);
  const msg = !isTracking ? "Waiting for Reliable GPS Signal" : !isReliable ? "Waiting for Reliable GPS Signal" : "";

  // Minor ticks array
  const minorTicks = [];
  const MAJOR_TICKS = [0, 50, 100, 150, 200, 250, 300];
  for (let v = 0; v <= maxSpeedDisplay; v += 10) {
    if (!MAJOR_TICKS.includes(v)) minorTicks.push(v);
  }

  // Pre-calculate full track path length for framer-motion dasharray
  const r = R_TRACK;
  const pathLength = 2 * Math.PI * r * (SWEEP_DEG / 360);

  return (
    <svg
      viewBox="0 0 300 200"
      className="w-full max-w-[320px] mx-auto select-none overflow-visible"
      aria-label={`Speedometer reading ${displayString} ${unitLabel}`}
    >
      <defs>
        <filter id="glow-filter" x="-50%" y="-50%" width="200%" height="200%">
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

      {/* Track background */}
      <path
        d={arcPath(START_DEG, START_DEG + SWEEP_DEG, R_TRACK)}
        fill="none"
        stroke="hsl(220 20% 14%)"
        strokeWidth={18}
        strokeLinecap="round"
      />

      {/* Animated Active Arc */}
      {isTracking && (
        <motion.path
          d={arcPath(START_DEG, START_DEG + SWEEP_DEG, R_TRACK)}
          fill="none"
          stroke={accent}
          strokeWidth={18}
          strokeLinecap="round"
          filter={isReliable ? "url(#glow-filter)" : undefined}
          strokeDasharray={pathLength}
          initial={{ strokeDashoffset: pathLength }}
          animate={{ strokeDashoffset: pathLength - pathLength * fraction }}
          transition={{ type: "spring", stiffness: 60, damping: 15 }}
        />
      )}

      {/* Minor Ticks */}
      {minorTicks.map((v) => {
        const deg = START_DEG + (v / maxSpeedDisplay) * SWEEP_DEG;
        const outer = point(deg, R_TRACK + 9);
        const inner = point(deg, R_TRACK + 2);
        return (
          <line
            key={`minor-${v}`}
            x1={outer.x} y1={outer.y}
            x2={inner.x} y2={inner.y}
            stroke="hsl(220 15% 30%)"
            strokeWidth={1}
          />
        );
      })}

      {/* Major Ticks */}
      {MAJOR_TICKS.map((v) => {
        const deg = START_DEG + (v / maxSpeedDisplay) * SWEEP_DEG;
        const outer = point(deg, R_TRACK + 9);
        const inner = point(deg, R_TRACK - 2);
        const label = point(deg, R_TRACK - 20);
        const isPassed = isTracking && v <= clamped;
        return (
          <g key={`major-${v}`}>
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
              fontFamily="var(--app-font-sans)"
              fontWeight="600"
              fill={isPassed ? accent : 'hsl(220 10% 45%)'}
            >
              {v}
            </text>
          </g>
        );
      })}

      {/* Needle Dot */}
      <circle
        cx={CX}
        cy={CY}
        r={6}
        fill={isTracking ? accent : 'hsl(220 15% 25%)'}
        filter={isTracking && isReliable ? "url(#glow-filter)" : undefined}
      />

      {/* Animated Needle Line */}
      {isTracking && (
        <motion.line
          x1={CX} y1={CY}
          x2={CX} y2={CY - (R_TRACK - 10)}
          stroke={accent}
          strokeWidth={3}
          strokeLinecap="round"
          filter={isReliable ? "url(#glow-filter)" : undefined}
          style={{ originX: "50%", originY: "100%" }}
          initial={{ rotate: START_DEG - 90 }}
          animate={{ rotate: activeDeg - 90 }}
          transition={{ type: "spring", stiffness: 60, damping: 15 }}
        />
      )}

      {/* Value Readout */}
      <text
        x={CX} y={CY - 20}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={isTracking && isReliable ? 46 : 38}
        fontFamily="var(--app-font-sans)"
        fontWeight="700"
        fill={isTracking && isReliable ? 'hsl(210 40% 98%)' : 'hsl(220 15% 40%)'}
        letterSpacing="-1"
      >
        {displayString}
      </text>
      
      {/* Msg / Unit Readout */}
      {msg ? (
        <text
          x={CX} y={CY + 18}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={10}
          fontFamily="var(--app-font-sans)"
          fontWeight="600"
          fill="hsl(0 70% 55%)"
          letterSpacing="0.5"
        >
          {msg.toUpperCase()}
        </text>
      ) : (
        <text
          x={CX} y={CY + 18}
          textAnchor="middle"
          dominantBaseline="middle"
          fontSize={12}
          fontFamily="var(--app-font-sans)"
          fontWeight="600"
          fill="hsl(220 10% 45%)"
          letterSpacing="2"
        >
          {unitLabel.toUpperCase()}
        </text>
      )}
    </svg>
  );
}
