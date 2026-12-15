import { GameId } from '../utils/scores';

interface GameSvgEmblemProps {
  gameId: GameId;
  className?: string;
}

export function GameSvgEmblem({ gameId, className = 'w-14 h-14' }: GameSvgEmblemProps) {
  switch (gameId) {
    case 'iron-orbit':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="26" stroke="#334155" strokeWidth="2.5" strokeDasharray="6 4" />
          <circle cx="32" cy="32" r="18" stroke="#F59E0B" strokeWidth="2" strokeOpacity="0.6" />
          <path
            d="M32 10L44 46L32 39L20 46L32 10Z"
            fill="#F3F4F6"
            stroke="#0E1117"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path d="M32 22L36 35L32 33L28 35L32 22Z" fill="#F59E0B" />
        </svg>
      );
    case 'cinder-leap':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M8 50L22 36H38L56 50H8Z" fill="#1E293B" stroke="#475569" strokeWidth="2" />
          <circle cx="44" cy="20" r="8" fill="#FB923C" stroke="#0E1117" strokeWidth="2.5" />
          <circle cx="44" cy="20" r="3" fill="#FEF3C7" />
          <path
            d="M22 36L28 20L36 26L30 36"
            stroke="#F3F4F6"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M14 28L25 22" stroke="#FB923C" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'tilesmith':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="8" fill="#BBADA0" stroke="#8F7A66" strokeWidth="2.5" />
          <rect x="15" y="15" width="15" height="15" rx="3" fill="#EEE4DA" />
          <rect x="34" y="15" width="15" height="15" rx="3" fill="#F2B179" />
          <rect x="15" y="34" width="15" height="15" rx="3" fill="#F59563" />
          <rect x="34" y="34" width="15" height="15" rx="3" fill="#EDC22E" />
        </svg>
      );
    case 'four-line':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="12" width="44" height="40" rx="6" fill="#1E293B" stroke="#475569" strokeWidth="2.5" />
          <circle cx="21" cy="41" r="5" fill="#F3F4F6" />
          <circle cx="32" cy="41" r="5" fill="#F59E0B" />
          <circle cx="43" cy="41" r="5" fill="#F3F4F6" />
          <circle cx="21" cy="28" r="5" fill="#10B981" />
          <circle cx="32" cy="28" r="5" fill="#F3F4F6" />
          <circle cx="43" cy="28" r="5" fill="#F59E0B" />
        </svg>
      );
    case 'apex-circuit':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect
            x="10"
            y="14"
            width="44"
            height="36"
            rx="16"
            fill="#151A23"
            stroke="#334155"
            strokeWidth="3"
          />
          <rect
            x="18"
            y="22"
            width="28"
            height="20"
            rx="8"
            stroke="#F97316"
            strokeWidth="2.5"
            strokeDasharray="5 3"
          />
          <rect x="29" y="11" width="6" height="8" rx="1.5" fill="#F8FAFC" />
          <path d="M29 15H35" stroke="#0E1117" strokeWidth="2" />
          <circle cx="46" cy="32" r="4" fill="#38BDF8" stroke="#0E1117" strokeWidth="1.5" />
        </svg>
      );
    case 'prism-pop':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="24" cy="22" r="9" fill="#0EA5E9" stroke="#0E1117" strokeWidth="2.5" />
          <circle cx="40" cy="22" r="9" fill="#F59E0B" stroke="#0E1117" strokeWidth="2.5" />
          <circle cx="32" cy="36" r="9" fill="#10B981" stroke="#0E1117" strokeWidth="2.5" />
          <circle cx="21" cy="19" r="2.5" fill="#E0F2FE" />
          <circle cx="37" cy="19" r="2.5" fill="#FEF3C7" />
          <circle cx="29" cy="33" r="2.5" fill="#D1FAE5" />
          <path d="M26 54L32 46L38 54H26Z" fill="#F59E0B" stroke="#0E1117" strokeWidth="2" />
        </svg>
      );
    case 'serpent':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="8" fill="#111621" stroke="#334155" strokeWidth="2.5" />
          <path
            d="M18 40H32V24H44"
            stroke="#10B981"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="45" cy="24" r="4.5" fill="#34D399" />
          <circle cx="22" cy="22" r="4.5" fill="#F43F5E" />
        </svg>
      );
    case 'word-vault':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="8" fill="#151A23" stroke="#334155" strokeWidth="2.5" />
          <rect x="15" y="18" width="10" height="12" rx="2" fill="#10B981" />
          <rect x="27" y="18" width="10" height="12" rx="2" fill="#F59E0B" />
          <rect x="39" y="18" width="10" height="12" rx="2" fill="#334155" />
          <rect x="15" y="34" width="10" height="12" rx="2" fill="#10B981" />
          <rect x="27" y="34" width="10" height="12" rx="2" fill="#10B981" />
          <rect x="39" y="34" width="10" height="12" rx="2" fill="#10B981" />
        </svg>
      );
    case 'pulse-dash':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="8" y="48" width="48" height="6" rx="2" fill="#06B6D4" />
          <path d="M40 48L46 33L52 48H40Z" fill="#EC4899" stroke="#0E1117" strokeWidth="2" />
          <rect x="14" y="16" width="22" height="22" rx="4" fill="#0E1729" stroke="#06B6D4" strokeWidth="3" />
          <rect x="19" y="22" width="4" height="4" fill="#F8FAFC" />
          <rect x="27" y="22" width="4" height="4" fill="#F8FAFC" />
          <rect x="19" y="30" width="12" height="3" fill="#06B6D4" />
        </svg>
      );
    case 'grand-chess':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="6" fill="#3B2416" stroke="#D4A438" strokeWidth="2.5" />
          <path d="M32 15V22M28.5 18.5H35.5" stroke="#F4ECDD" strokeWidth="3" strokeLinecap="round" />
          <path d="M25 25H39L36 42H28L25 25Z" fill="#F4ECDD" />
          <rect x="22" y="42" width="20" height="5" rx="2" fill="#D4A438" />
        </svg>
      );
  }
}
