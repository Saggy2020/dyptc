import {
  BrickWall,
  Zap,
  Droplets,
  Hammer,
  PaintRoller,
  Flame,
  Armchair,
  HardHat,
  Grid2x2,
  ShieldCheck,
  Snowflake,
  Layers,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const TRADE_STYLE_MAP: Record<
  string,
  { Icon: typeof Hammer; bg: string; fg: string }
> = {
  mason: { Icon: BrickWall, bg: 'bg-amber-100', fg: 'text-amber-800' },
  electrician: { Icon: Zap, bg: 'bg-saffron-100', fg: 'text-saffron-700' },
  plumber: { Icon: Droplets, bg: 'bg-sky-100', fg: 'text-sky-800' },
  carpenter: { Icon: Hammer, bg: 'bg-orange-100', fg: 'text-orange-800' },
  painter: { Icon: PaintRoller, bg: 'bg-rose-100', fg: 'text-rose-800' },
  welder: { Icon: Flame, bg: 'bg-red-100', fg: 'text-red-800' },
  furniture: { Icon: Armchair, bg: 'bg-yellow-100', fg: 'text-yellow-800' },
  labourer: { Icon: HardHat, bg: 'bg-stone-200', fg: 'text-stone-800' },
  tile: { Icon: Grid2x2, bg: 'bg-teal-100', fg: 'text-teal-800' },
  waterproofing: { Icon: ShieldCheck, bg: 'bg-indigo-100', fg: 'text-indigo-800' },
  ac: { Icon: Snowflake, bg: 'bg-cyan-100', fg: 'text-cyan-800' },
  ceiling: { Icon: Layers, bg: 'bg-navy-100', fg: 'text-navy-800' },
};

interface TradeIconProps {
  iconKey: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function TradeIcon({ iconKey, size = 'md', className }: TradeIconProps) {
  const entry = TRADE_STYLE_MAP[iconKey] ?? TRADE_STYLE_MAP.mason!;
  const { Icon, bg, fg } = entry;
  const dims =
    size === 'sm' ? 'h-9 w-9 rounded-xl' : size === 'lg' ? 'h-14 w-14 rounded-2xl' : 'h-11 w-11 rounded-xl';
  const iconDims = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-7 w-7' : 'h-5 w-5';

  return (
    <div
      aria-hidden="true"
      className={cn('inline-flex shrink-0 items-center justify-center', bg, fg, dims, className)}
    >
      <Icon className={iconDims} />
    </div>
  );
}
