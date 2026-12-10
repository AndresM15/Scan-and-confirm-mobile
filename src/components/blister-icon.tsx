import Svg, { Circle, Rect } from 'react-native-svg';

// Blíster de pastillas (2 × 3) con el mismo trazo fino de los iconos de lucide
export function BlisterIcon({
  size = 24,
  color,
  strokeWidth = 1.5,
}: {
  size?: number;
  color: string;
  strokeWidth?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth}>
      <Rect x={5} y={2} width={14} height={20} rx={2.5} />
      {[6.5, 12, 17.5].map((cy) =>
        [9.25, 14.75].map((cx) => <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1.9} />),
      )}
    </Svg>
  );
}
