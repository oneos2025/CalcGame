import { ModuleId } from '../utils/metrics';
import { ModuleSvgEmblem } from './ModuleSvgEmblem';

interface ModuleCoverArtProps {
  moduleId: ModuleId;
  accentHex?: string;
  className?: string;
}

/**
 * Full-bleed illustrated key-art scene plates for modules that use procedural SVG scenes
 * (`cube-cascade`, `marble-labyrinth`) or serve as fallback if an image fails to load.
 */
export function ModuleCoverArt({
  moduleId,
  accentHex = '#F59E0B',
  className = '',
}: ModuleCoverArtProps) {
  if (moduleId === 'cube-cascade') {
    return (
      <svg
        viewBox="0 0 640 400"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={`w-full h-full block ${className}`}
      >
        <defs>
          <linearGradient id="hc-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#090D18" />
            <stop offset="55%" stopColor="#12162A" />
            <stop offset="100%" stopColor="#1C0F29" />
          </linearGradient>
          <radialGradient id="hc-glow-pink" cx="50%" cy="35%" r="55%">
            <stop offset="0%" stopColor="#EC4899" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#EC4899" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hc-glow-cyan" cx="50%" cy="85%" r="50%">
            <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hc-shaft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E293B" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#0F172A" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="hc-gem-a" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F472B6" />
            <stop offset="100%" stopColor="#DB2777" />
          </linearGradient>
          <linearGradient id="hc-gem-b" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
          <linearGradient id="hc-gem-c" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>
        </defs>

        <rect width="640" height="400" fill="url(#hc-bg)" />
        <rect width="640" height="400" fill="url(#hc-glow-pink)" />
        <rect width="640" height="400" fill="url(#hc-glow-cyan)" />

        {/* Subtle ambient perspective starfield / grid lines */}
        <g stroke="#38BDF8" strokeOpacity="0.14" strokeWidth="1">
          <line x1="0" y1="340" x2="640" y2="340" />
          <line x1="0" y1="365" x2="640" y2="365" />
          <line x1="0" y1="390" x2="640" y2="390" />
          <line x1="120" y1="320" x2="20" y2="400" />
          <line x1="520" y1="320" x2="620" y2="400" />
          <line x1="220" y1="320" x2="165" y2="400" />
          <line x1="420" y1="320" x2="475" y2="400" />
        </g>

        {/* Glass containment shaft */}
        <polygon
          points="190,26 450,26 490,342 150,342"
          fill="url(#hc-shaft)"
          stroke="#38BDF8"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
        {/* Inner shaft vertical glass ribs */}
        <g stroke="#94A3B8" strokeOpacity="0.24" strokeWidth="1.2">
          <line x1="255" y1="26" x2="235" y2="342" />
          <line x1="320" y1="26" x2="320" y2="342" />
          <line x1="385" y1="26" x2="405" y2="342" />
          <line x1="175" y1="140" x2="465" y2="140" strokeDasharray="5 5" />
          <line x1="164" y1="236" x2="476" y2="236" strokeDasharray="5 5" />
        </g>

        {/* Floor 4x4 containment plate */}
        <polygon
          points="150,342 490,342 528,376 112,376"
          fill="#0B1324"
          stroke="#22D3EE"
          strokeOpacity="0.7"
          strokeWidth="2"
        />
        <g stroke="#22D3EE" strokeOpacity="0.3" strokeWidth="1">
          <line x1="235" y1="342" x2="216" y2="376" />
          <line x1="320" y1="342" x2="320" y2="376" />
          <line x1="405" y1="342" x2="424" y2="376" />
          <line x1="132" y1="358" x2="508" y2="358" />
        </g>

        {/* Stacked Base Polycubes (glowing cyan + amber + violet isometric voxels) */}
        <g>
          {/* Left base stack */}
          <polygon points="184,296 246,296 266,280 204,280" fill="#38BDF8" />
          <polygon points="184,296 246,296 246,342 184,342" fill="url(#hc-gem-b)" />
          <polygon points="246,296 266,280 266,326 246,342" fill="#0369A1" />

          {/* Center lower cleared layer shimmer */}
          <polygon points="256,304 320,304 334,290 270,290" fill="#A78BFA" />
          <polygon points="256,304 320,304 320,342 256,342" fill="url(#hc-gem-c)" />
          <polygon points="320,304 334,290 334,328 320,342" fill="#4C1D95" />

          {/* Right stack */}
          <polygon points="342,272 414,272 436,256 364,256" fill="#FBBF24" />
          <polygon points="342,272 414,272 414,342 342,342" fill="#F59E0B" />
          <polygon points="414,272 436,256 436,326 414,342" fill="#B45309" />

          {/* Inner top accent block on right */}
          <polygon points="342,232 396,232 414,218 360,218" fill="#67E8F9" />
          <polygon points="342,232 396,232 396,272 342,272" fill="#06B6D4" />
          <polygon points="396,232 414,218 414,258 396,272" fill="#0E7490" />
        </g>

        {/* Active Falling Gemstone L-Polycube with Drop Target Guides */}
        <g stroke="#F472B6" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 5">
          <line x1="258" y1="186" x2="258" y2="304" />
          <line x1="358" y1="186" x2="358" y2="272" />
        </g>
        <g>
          {/* Upper segment */}
          <polygon points="258,86 308,86 328,70 278,70" fill="#FBCFE8" />
          <polygon points="258,86 308,86 308,136 258,136" fill="url(#hc-gem-a)" />
          <polygon points="308,86 328,70 328,120 308,136" fill="#9D174D" />
          {/* Lower horizontal L bar */}
          <polygon points="258,136 358,136 378,120 278,120" fill="#F9A8D4" />
          <polygon points="258,136 358,136 358,186 258,186" fill="url(#hc-gem-a)" />
          <polygon points="358,136 378,120 378,170 358,186" fill="#831843" />
          {/* Specular edge highlights */}
          <polyline
            points="258,186 258,86 308,86 308,136 358,136 358,186 258,186"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
        </g>
      </svg>
    );
  }

  if (moduleId === 'marble-labyrinth') {
    return (
      <svg
        viewBox="0 0 640 400"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={`w-full h-full block ${className}`}
      >
        <defs>
          <radialGradient id="ml-bg" cx="50%" cy="45%" r="70%">
            <stop offset="0%" stopColor="#2E2118" />
            <stop offset="58%" stopColor="#16110E" />
            <stop offset="100%" stopColor="#090A0F" />
          </radialGradient>
          <linearGradient id="ml-brass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="48%" stopColor="#D4A438" />
            <stop offset="100%" stopColor="#785113" />
          </linearGradient>
          <linearGradient id="ml-walnut" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5C3A21" />
            <stop offset="55%" stopColor="#3E2414" />
            <stop offset="100%" stopColor="#27160B" />
          </linearGradient>
          <radialGradient id="ml-chrome" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="30%" stopColor="#E2E8F0" />
            <stop offset="68%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#0F172A" />
          </radialGradient>
          <radialGradient id="ml-gem" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="55%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#065F46" />
          </radialGradient>
        </defs>

        <rect width="640" height="400" fill="url(#ml-bg)" />

        {/* Subtle mechanical blueprint concentric rings */}
        <g fill="none" stroke="#D4A438" strokeOpacity="0.16">
          <ellipse cx="320" cy="204" rx="286" ry="166" strokeWidth="1.5" />
          <ellipse cx="320" cy="204" rx="268" ry="154" strokeDasharray="8 6" strokeWidth="1" />
        </g>

        {/* Outer Brass Gimbal Frame */}
        <g transform="rotate(-4 320 202)">
          <rect
            x="92"
            y="48"
            width="456"
            height="304"
            rx="22"
            fill="#1D120B"
            stroke="url(#ml-brass)"
            strokeWidth="8"
          />
          {/* Gimbal hinge pins */}
          <rect x="76" y="186" width="22" height="32" rx="4" fill="url(#ml-brass)" />
          <rect x="542" y="186" width="22" height="32" rx="4" fill="url(#ml-brass)" />
          <rect x="304" y="34" width="32" height="20" rx="4" fill="url(#ml-brass)" />
          <rect x="304" y="350" width="32" height="20" rx="4" fill="url(#ml-brass)" />

          {/* Tilted Inner Walnut Maze Tray */}
          <rect
            x="118"
            y="70"
            width="404"
            height="260"
            rx="10"
            fill="url(#ml-walnut)"
            stroke="#926239"
            strokeWidth="2"
          />

          {/* Subtle inlaid wood lanes */}
          <g stroke="#7C4D2B" strokeOpacity="0.35" strokeWidth="1">
            <line x1="118" y1="135" x2="522" y2="135" />
            <line x1="118" y1="200" x2="522" y2="200" />
            <line x1="118" y1="265" x2="522" y2="265" />
            <line x1="219" y1="70" x2="219" y2="330" />
            <line x1="320" y1="70" x2="320" y2="330" />
            <line x1="421" y1="70" x2="421" y2="330" />
          </g>

          {/* Pitfalls with Brass Bezels */}
          <g>
            <circle cx="176" cy="264" r="19" fill="#070504" stroke="url(#ml-brass)" strokeWidth="3.5" />
            <circle cx="305" cy="118" r="19" fill="#070504" stroke="url(#ml-brass)" strokeWidth="3.5" />
            <circle cx="386" cy="272" r="19" fill="#070504" stroke="url(#ml-brass)" strokeWidth="3.5" />
            <circle cx="464" cy="138" r="19" fill="#070504" stroke="url(#ml-brass)" strokeWidth="3.5" />
          </g>

          {/* Raised Timber Maze Walls */}
          <g fill="#7C4D2B" stroke="#C5935A" strokeWidth="1.5">
            <rect x="206" y="70" width="16" height="145" rx="4" />
            <rect x="206" y="200" width="132" height="16" rx="4" />
            <rect x="336" y="132" width="16" height="156" rx="4" />
            <rect x="412" y="70" width="16" height="122" rx="4" />
            <rect x="412" y="220" width="110" height="16" rx="4" />
          </g>

          {/* Golden Vault Goal Ring */}
          <g>
            <circle cx="470" cy="284" r="24" fill="#1C1408" stroke="url(#ml-brass)" strokeWidth="4" />
            <circle cx="470" cy="284" r="12" fill="#FBBF24" fillOpacity="0.9" />
          </g>

          {/* Emerald Gem Collectibles */}
          <g>
            <polygon points="274,148 286,162 274,176 262,162" fill="url(#ml-gem)" stroke="#D1FAE5" strokeWidth="1.2" />
            <polygon points="378,108 390,122 378,136 366,122" fill="url(#ml-gem)" stroke="#D1FAE5" strokeWidth="1.2" />
          </g>

          {/* Mirror-Chrome Steel Sphere with Soft Drop Shadow */}
          <ellipse cx="170" cy="156" rx="22" ry="12" fill="#000000" fillOpacity="0.52" />
          <circle cx="164" cy="144" r="21" fill="url(#ml-chrome)" />
        </g>
      </svg>
    );
  }

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#0C121E] overflow-hidden">
      <div
        className="absolute inset-0 opacity-35"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${accentHex}, transparent 70%)`,
        }}
      />
      <div
        className="absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <ModuleSvgEmblem moduleId={moduleId} className="relative z-10 w-16 h-16 drop-shadow-lg" />
    </div>
  );
}
