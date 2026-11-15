import { Clock, Crown } from 'lucide-react';

export default function TrialBanner({
  isTrialActive,
  hours,
  minutes,
  seconds,
  onUpgrade,
  className = '',
}) {
  if (!isTrialActive) return null;

  const urgent = hours < 1;
  const label = urgent
    ? `${minutes}m ${String(seconds).padStart(2, '0')}s left`
    : `${hours}h ${String(minutes).padStart(2, '0')}m left`;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center justify-between gap-3 rounded-full border px-3 py-1.5 text-sm backdrop-blur-sm transition-colors ${
        urgent
          ? 'border-amber-400/50 bg-amber-500/10 text-amber-200'
          : 'border-[#B89A5A]/40 bg-[#B89A5A]/10 text-[#E6D5A8]'
      } ${className}`}
    >
      <span className="flex items-center gap-2 font-medium">
        <Clock
          className={`h-4 w-4 ${urgent ? 'animate-pulse text-amber-300' : 'text-[#B89A5A]'}`}
          aria-hidden="true"
        />
        <span>
          Free Trial: <span className="tabular-nums">{label}</span>
        </span>
      </span>

      <button
        type="button"
        onClick={onUpgrade}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#B89A5A] px-3 py-1 text-xs font-semibold text-[#0B0D0D] transition hover:bg-[#cfb06c] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B89A5A]/60"
      >
        <Crown className="h-3.5 w-3.5" aria-hidden="true" />
        Upgrade
      </button>
    </div>
  );
}