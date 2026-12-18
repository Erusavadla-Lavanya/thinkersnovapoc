import { Play, Square } from 'lucide-react';

interface Props {
  isCheckedIn: boolean;
  onCheckIn: () => void;
  onCheckOut: () => void;
  onDark?: boolean;
}

export default function ClockButton({ isCheckedIn, onCheckIn, onCheckOut, onDark = false }: Props) {
  return isCheckedIn ? (
    <button
      onClick={onCheckOut}
      className={
        onDark
          ? 'inline-flex items-center gap-2 rounded-[10px] border border-white/25 bg-white/15 px-[18px] py-2 text-[13.5px] font-semibold text-white transition hover:bg-white/25'
          : 'inline-flex items-center gap-2 rounded-[10px] bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700'
      }
    >
      {!onDark && <Square size={15} />}
      Check Out
    </button>
  ) : (
    <button
      onClick={onCheckIn}
      className={
        onDark
          ? 'inline-flex items-center gap-2 rounded-[10px] bg-white px-5 py-2.5 text-sm font-semibold text-primary transition hover:bg-blue-50'
          : 'inline-flex items-center gap-2 rounded-[10px] bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700'
      }
    >
      <Play size={15} />
      Check In
    </button>
  );
}
