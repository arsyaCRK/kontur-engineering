import { Cpu, Fan, Flame, Network, ShieldCheck, Video, Zap } from 'lucide-react';
import type { SystemDefinition } from '../../data/systems';

export interface SystemIconProps {
  name: SystemDefinition['iconName'];
  className?: string;
  color?: string;
}

const ICON_MAP = {
  'shield-check': ShieldCheck,
  video: Video,
  cpu: Cpu,
  fan: Fan,
  zap: Zap,
  network: Network,
  flame: Flame,
} as const;

export function SystemIcon({ name, className = 'h-4 w-4', color }: SystemIconProps) {
  const Icon = ICON_MAP[name];
  return (
    <Icon
      aria-hidden="true"
      className={className}
      style={color ? { color } : undefined}
    />
  );
}
