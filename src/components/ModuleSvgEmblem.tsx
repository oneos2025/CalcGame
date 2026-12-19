import { ModuleId } from '../utils/metrics';

interface ModuleSvgEmblemProps {
  moduleId: ModuleId;
  className?: string;
}

export function ModuleSvgEmblem({ moduleId, className = 'w-14 h-14' }: ModuleSvgEmblemProps) {
  switch (moduleId) {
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
    case 'sky-ace':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="24" stroke="#38BDF8" strokeWidth="2" strokeDasharray="5 4" />
          <path d="M32 12L38 30L54 34L38 38L34 52L30 38L10 34L26 30L32 12Z" fill="#DC2626" stroke="#F8FAFC" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'dune-rally':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M12 40L18 24H42L52 34V42H12V40Z" fill="#F97316" stroke="#F8FAFC" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="20" cy="44" r="6" fill="#1E293B" stroke="#F59E0B" strokeWidth="2.5" />
          <circle cx="44" cy="44" r="6" fill="#1E293B" stroke="#F59E0B" strokeWidth="2.5" />
          <rect x="24" y="19" width="14" height="4" rx="1.5" fill="#38BDF8" />
        </svg>
      );
    case 'tunnel-rush-3d':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <polygon points="32,8 52,20 52,44 32,56 12,44 12,20" stroke="#06B6D4" strokeWidth="3" fill="#0B1528" />
          <polygon points="32,17 44,24 44,40 32,47 20,40 20,24" stroke="#F43F5E" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="5" fill="#22D3EE" />
        </svg>
      );
    case 'tank-bastion':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="12" y="34" width="40" height="14" rx="5" fill="#334155" stroke="#F59E0B" strokeWidth="2.5" />
          <rect x="20" y="22" width="20" height="12" rx="3" fill="#475569" stroke="#F8FAFC" strokeWidth="2" />
          <rect x="38" y="25" width="16" height="5" rx="1.5" fill="#F59E0B" />
        </svg>
      );
    case 'voxel-tower':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M18 52L22 24H42L46 52H18Z" fill="#334155" stroke="#A855F7" strokeWidth="2.5" />
          <path d="M32 10L41 20L32 28L23 20L32 10Z" fill="#38BDF8" stroke="#F8FAFC" strokeWidth="2" />
          <rect x="15" y="48" width="34" height="6" rx="2" fill="#475569" />
        </svg>
      );
    case 'golf-links':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <ellipse cx="32" cy="48" rx="20" ry="7" fill="#10B981" stroke="#064E3B" strokeWidth="2" />
          <path d="M34 12V46" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <path d="M34 13L50 19L34 25V13Z" fill="#EF4444" />
          <circle cx="24" cy="46" r="4" fill="#F8FAFC" />
        </svg>
      );
    case 'billiards-club':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="14" width="44" height="36" rx="6" fill="#065F46" stroke="#92400E" strokeWidth="3.5" />
          <circle cx="32" cy="32" r="10" fill="#111827" stroke="#F8FAFC" strokeWidth="2" />
          <circle cx="32" cy="32" r="4.5" fill="#F8FAFC" />
        </svg>
      );
    case 'bowling-alley':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M27 14C27 11 37 11 37 14L35 24L39 36C39 46 37 52 32 52C27 52 25 46 25 36L29 24L27 14Z" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
          <rect x="27" y="21" width="10" height="3.5" fill="#DC2626" />
          <circle cx="45" cy="44" r="9" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
        </svg>
      );
    case 'alpine-slalom':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M10 50L26 20L38 36L46 24L56 50H10Z" fill="#1E3A5F" stroke="#BAE6FD" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M18 14L14 48M42 14L46 48" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
          <rect x="17" y="16" width="26" height="7" rx="1.5" fill="#2563EB" />
        </svg>
      );
    case 'harbor-patrol':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M10 42C16 38 22 46 28 42C34 38 40 46 54 42" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
          <path d="M14 34L44 26L54 34H14Z" fill="#EF4444" stroke="#F8FAFC" strokeWidth="2" strokeLinejoin="round" />
          <path d="M26 28L34 22L40 28" stroke="#38BDF8" strokeWidth="2.5" />
        </svg>
      );
    case 'mech-arena':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="18" y="16" width="28" height="22" rx="4" fill="#334155" stroke="#22D3EE" strokeWidth="2.5" />
          <rect x="24" y="22" width="16" height="5" rx="2" fill="#22D3EE" />
          <path d="M22 38V52M42 38V52M12 20V34M52 20V34" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'cube-cascade':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 10L50 20V42L32 52L14 42V20L32 10Z" fill="#1E1B4B" stroke="#EC4899" strokeWidth="2.5" />
          <path d="M32 10V31M32 31L50 20M32 31L14 20" stroke="#F472B6" strokeWidth="2" />
        </svg>
      );
    case 'marble-labyrinth':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="12" y="12" width="40" height="40" rx="6" fill="#451A03" stroke="#D4A438" strokeWidth="2.5" />
          <path d="M24 14V38M40 24V50" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="30" r="6" fill="#E2E8F0" stroke="#0F172A" strokeWidth="2" />
        </svg>
      );
    case 'star-trench':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M12 12L26 32L12 52M52 12L38 32L52 52" stroke="#475569" strokeWidth="3" />
          <path d="M32 16L42 44L32 38L22 44L32 16Z" fill="#F97316" stroke="#F8FAFC" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'solaris-table':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="13" y="8" width="38" height="48" rx="8" fill="#1E1510" stroke="#D4A34A" strokeWidth="3" />
          <circle cx="26" cy="24" r="6" fill="#F59E0B" stroke="#FEF3C7" strokeWidth="2" />
          <circle cx="38" cy="24" r="6" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="2" />
          <circle cx="32" cy="34" r="4" fill="#F8FAFC" />
          <path d="M19 46L29 50M45 46L35 50" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'strata-breaker':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="10" y="14" width="13" height="8" rx="2" fill="#38BDF8" />
          <rect x="25.5" y="14" width="13" height="8" rx="2" fill="#F59E0B" />
          <rect x="41" y="14" width="13" height="8" rx="2" fill="#34D399" />
          <rect x="16" y="25" width="14" height="8" rx="2" fill="#94A3B8" />
          <rect x="34" y="25" width="14" height="8" rx="2" fill="#60A5FA" />
          <circle cx="32" cy="40" r="4.5" fill="#F8FAFC" stroke="#38BDF8" strokeWidth="2" />
          <rect x="18" y="49" width="28" height="6" rx="3" fill="#CBD5E1" stroke="#38BDF8" strokeWidth="1.5" />
        </svg>
      );
    case 'aether-relay':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M10 38H32V16H54" stroke="#34D399" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26 44L38 32" stroke="#D4A34A" strokeWidth="5" strokeLinecap="round" />
          <path d="M26 22L38 10" stroke="#D4A34A" strokeWidth="5" strokeLinecap="round" />
          <circle cx="10" cy="38" r="4.5" fill="#F59E0B" />
          <polygon points="54,10 59,16 54,22 49,16" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" />
        </svg>
      );
  }
}
