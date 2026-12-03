import { Scale } from 'lucide-react';
import { BRAND_NAME } from '../content/brand';

interface BrandLogoProps {
  subtitle: string;
  titleClassName?: string;
  subtitleClassName?: string;
  iconWrapperClassName?: string;
  className?: string;
}

export default function BrandLogo({
  subtitle,
  titleClassName,
  subtitleClassName,
  iconWrapperClassName,
  className,
}: BrandLogoProps) {
  return (
    <div className={['flex items-center gap-3', className].filter(Boolean).join(' ')}>
      <div
        className={[
          'w-11 h-11 rounded-2xl bg-[#301d55] flex items-center justify-center text-white shadow-lg shadow-blue-200',
          iconWrapperClassName,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <Scale size={18} />
      </div>
      <div>
        <div className={['text-sm font-black text-slate-900 tracking-tight', titleClassName].filter(Boolean).join(' ')}>
          {BRAND_NAME}
        </div>
        <div
          className={[
            'text-[10px] font-bold text-slate-400 uppercase tracking-[0.24em]',
            subtitleClassName,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {subtitle}
        </div>
      </div>
    </div>
  );
}
