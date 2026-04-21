interface CircularGaugeProps {
  value: number;
  label: string;
  icon: React.ReactNode;
  fillRatio?: number;
}

export function CircularGauge({ value, label, icon, fillRatio = 0.65 }: CircularGaugeProps) {
  const safeId = label.replace(/\s+/g, '-');
  // Outer circle: 160px, stroke 4
  const outerStroke = 4;
  const outerR = (160 - outerStroke) / 2; // 78

  // Inner circle: 136px, stroke 2
  const innerStroke = 2;
  const innerR = (136 - innerStroke) / 2; // 67

  // Canvas big enough for glow
  const canvasSize = 200;
  const cx = canvasSize / 2;
  const cy = canvasSize / 2;

  // Dot sizes – blue larger than red
  const blueDotR = 5.5;
  const redDotR = 3.5;

  // Circular arc paths for animateMotion (must start at 0,0 origin)
  const outerPath = `M ${outerR},0 A ${outerR},${outerR} 0 1,1 ${-outerR},0 A ${outerR},${outerR} 0 1,1 ${outerR},0`;
  const innerPath = `M ${-innerR},0 A ${innerR},${innerR} 0 1,0 ${innerR},0 A ${innerR},${innerR} 0 1,0 ${-innerR},0`;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: canvasSize, height: canvasSize }}>
        <svg
          width={canvasSize}
          height={canvasSize}
          viewBox={`0 0 ${canvasSize} ${canvasSize}`}
          className="relative"
          style={{ overflow: 'visible' }}
        >
          <defs>
            {/* Gradient: #076BDD (blue) → #FF0000 (red) */}
            <linearGradient id={`ringGrad-${safeId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#076BDD" />
              <stop offset="100%" stopColor="#FF0000" />
            </linearGradient>
            {/* Glow filter for orbiting dots */}
            <filter id={`dotGlow-${safeId}`} x="-200%" y="-200%" width="500%" height="500%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer ring – 203px, stroke 5, with drop-shadow glow */}
          <circle
            cx={cx}
            cy={cy}
            r={outerR}
            fill="none"
            stroke={`url(#ringGrad-${safeId})`}
            strokeWidth={outerStroke}
            style={{
              filter: 'drop-shadow(0px 0px 20px #076BDD) drop-shadow(0px 0px 50px #FF0000)',
            }}
          />

          {/* Inner ring – 175px, stroke 2 */}
          <circle
            cx={cx}
            cy={cy}
            r={innerR}
            fill="none"
            stroke={`url(#ringGrad-${safeId})`}
            strokeWidth={innerStroke}
          />

          {/* Blue dot orbiting the OUTER ring (larger dot) */}
          <g transform={`translate(${cx}, ${cy})`}>
            <circle r={blueDotR} fill="#076BDD" filter={`url(#dotGlow-${safeId})`}>
              <animateMotion
                dur="8s"
                repeatCount="indefinite"
                path={outerPath}
              />
            </circle>
          </g>

          {/* Red dot orbiting the INNER ring (smaller dot, opposite direction) */}
          <g transform={`translate(${cx}, ${cy})`}>
            <circle r={redDotR} fill="#FF0000" filter={`url(#dotGlow-${safeId})`}>
              <animateMotion
                dur="10s"
                repeatCount="indefinite"
                path={innerPath}
              />
            </circle>
          </g>
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-white/70 mb-1">{icon}</div>
          <p className="font-display text-4xl text-white tracking-wider">{value.toLocaleString()}</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground mt-1">{label}</p>
    </div>
  );
}
