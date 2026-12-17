import {
  Cpu,
  Fan,
  Flame,
  Network,
  ShieldCheck,
  Video,
  Zap,
  type LucideProps,
} from 'lucide-react';
import type { SystemDefinition } from '../../data/systems';

export function TwinSystemIcon({
  name,
  className = 'w-4 h-4',
  color,
}: {
  name: SystemDefinition['iconName'];
  className?: string;
  color?: string;
}) {
  const props: LucideProps = {
    className,
    color,
    'aria-hidden': true,
    strokeWidth: 1.9,
  };

  switch (name) {
    case 'zap':
      return <Zap {...props} />;
    case 'fan':
      return <Fan {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'shield-check':
      return <ShieldCheck {...props} />;
    case 'video':
      return <Video {...props} />;
    case 'network':
      return <Network {...props} />;
    case 'flame':
      return <Flame {...props} />;
  }
}
