interface BpIconProps {
  size?: number;
  className?: string;
}

export function BpIcon({ size = 16, className = '' }: BpIconProps) {
  return (
    <span
      className={`inline-block align-middle font-display font-bold tracking-wider ${className}`}
      style={{ fontSize: size * 0.75, lineHeight: 1 }}
    >
      BP
    </span>
  );
}
