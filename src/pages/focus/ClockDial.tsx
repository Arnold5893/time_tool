interface Props {
  totalSeconds: number
  elapsed: number
  mode: 'countdown' | 'countup'
}

export default function ClockDial({ totalSeconds, elapsed, mode }: Props) {
  const SIZE = 260
  const R = 108
  const CX = SIZE / 2
  const CY = SIZE / 2
  const STROKE = 14

  // White arc = remaining (countdown) or elapsed (countup)
  const fraction = mode === 'countdown'
    ? 1 - elapsed / totalSeconds
    : elapsed / totalSeconds

  const circumference = 2 * Math.PI * R
  const dashOffset = circumference * (1 - fraction)

  // Needle angle: 0 = top, clockwise
  const angle = fraction * 360 - 90

  const remaining = mode === 'countdown' ? totalSeconds - elapsed : elapsed
  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60
  const display = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`

  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
      {/* Background circle (light red) */}
      <circle
        cx={CX} cy={CY} r={R}
        fill="#fde8e4"
        stroke="#2a2a2a"
        strokeWidth={2}
      />

      {/* Progress arc (white fill, sweeps clockwise) */}
      <circle
        cx={CX} cy={CY} r={R}
        fill="none"
        stroke="white"
        strokeWidth={STROKE * 2}
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        strokeLinecap="butt"
        transform={`rotate(-90 ${CX} ${CY})`}
      />

      {/* Outer ring */}
      <circle
        cx={CX} cy={CY} r={R}
        fill="none"
        stroke="#2a2a2a"
        strokeWidth={2}
      />

      {/* Tick marks */}
      {Array.from({ length: 60 }).map((_, i) => {
        const a = (i / 60) * 2 * Math.PI - Math.PI / 2
        const isMajor = i % 5 === 0
        const inner = R - (isMajor ? 12 : 6)
        const outer = R - 2
        return (
          <line
            key={i}
            x1={CX + inner * Math.cos(a)}
            y1={CY + inner * Math.sin(a)}
            x2={CX + outer * Math.cos(a)}
            y2={CY + outer * Math.sin(a)}
            stroke="#2a2a2a"
            strokeWidth={isMajor ? 2 : 1}
          />
        )
      })}

      {/* Needle */}
      {(() => {
        const rad = (angle * Math.PI) / 180
        const len = R - 16
        return (
          <line
            x1={CX} y1={CY}
            x2={CX + len * Math.cos(rad)}
            y2={CY + len * Math.sin(rad)}
            stroke="#2a2a2a"
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        )
      })()}

      {/* Center dot */}
      <circle cx={CX} cy={CY} r={5} fill="#2a2a2a" />

      {/* Time display */}
      <text
        x={CX} y={CY + 42}
        textAnchor="middle"
        fontSize={32}
        fontFamily="'Caveat', cursive"
        fontWeight={600}
        fill="#1a1a1a"
      >
        {display}
      </text>
    </svg>
  )
}
