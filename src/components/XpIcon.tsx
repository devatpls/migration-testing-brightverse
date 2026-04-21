interface XpIconProps {
  size?: number;
  className?: string;
}

export function XpIcon({ size = 16, className = '' }: XpIconProps) {
  return (
    <span
      className={`inline-block align-middle font-display font-bold tracking-wider ${className}`}
      style={{ fontSize: size * 0.75, lineHeight: 1 }}
    >
      XP
    </span>
  );
}
