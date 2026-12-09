/**
 * 等待小游戏的实体插画：透明泡泡薄膜高光/折皱与雕花哑光木鱼（非通用图标，lucide / band-icons 无对应图形）。
 * 所有 `<defs>` id 均带实例前缀，避免同页同时挂主区与对话两张小游戏时互相覆盖。
 */

export function BubbleOpticalDefs({ prefix }: { prefix: string }) {
  return (
    <svg width="0" height="0" className="band-wait-game-defs" aria-hidden="true">
      <defs>
        <filter id={`${prefix}-spec`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="0.65" />
        </filter>
        <filter id={`${prefix}-caustic`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
        <linearGradient id={`${prefix}-spec-grad`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--wg-spec-hi)" stopOpacity="0.96" />
          <stop offset="60%" stopColor="var(--wg-spec-hi)" stopOpacity="0.65" />
          <stop offset="100%" stopColor="var(--wg-spec-hi)" stopOpacity="0.18" />
        </linearGradient>
        <radialGradient id={`${prefix}-bloom`} cx="32%" cy="28%" r="48%">
          <stop offset="0%" stopColor="var(--wg-spec-hi)" stopOpacity="0.36" />
          <stop offset="55%" stopColor="var(--wg-spec-hi)" stopOpacity="0.08" />
          <stop offset="100%" stopColor="var(--wg-spec-hi)" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function BubbleGlint({ prefix }: { prefix: string }) {
  return (
    <svg className="band-wait-game-glint" viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill={`url(#${prefix}-bloom)`} />
      <path
        d="M9.6,19.8 C10.4,12.2 16.0,8.4 24.0,8.8 C21.2,11.2 15.4,14.2 13.0,20.5 C11.8,21.4 9.9,21.0 9.6,19.8 Z"
        fill={`url(#${prefix}-spec-grad)`}
        filter={`url(#${prefix}-spec)`}
      />
      <path
        d="M11.0,17.2 C12.0,12.8 15.8,10.2 20.6,10.1"
        stroke="var(--wg-spec-hi)"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.88"
      />
      <circle
        cx="27.4"
        cy="10.6"
        r="1.4"
        fill="var(--wg-spec-hi)"
        filter={`url(#${prefix}-spec)`}
        opacity="0.85"
      />
      <path
        d="M34.2,23.5 C33.8,30.6 28.4,35.2 20.8,35.6"
        stroke="var(--wg-caustic)"
        strokeWidth="2.8"
        strokeLinecap="round"
        filter={`url(#${prefix}-caustic)`}
        opacity="0.85"
      />
      <path
        d="M33.2,25.2 C32.5,30.4 28.0,34.0 22.4,34.5"
        stroke="var(--wg-spec-hi)"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

export function BubbleCrinkle({ variant }: { variant: number }) {
  const kind = variant % 3;
  return (
    <svg className="band-wait-game-crinkle" viewBox="0 0 40 40" fill="none" aria-hidden="true">
      {kind === 0 && (
        <>
          <path
            d="M8,18 C13,15 17,22 22,20 C27,18 30,13 33,16"
            stroke="var(--wg-crease-stroke)"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <path
            d="M9,19.3 C14,16.4 17.5,23.2 22.5,21.2 C27,19.3 30,14.4 32.5,17"
            stroke="var(--wg-crease-hi)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <path
            d="M14,29 C16,24 21,23 27,27"
            stroke="var(--wg-crease-stroke)"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
          <path
            d="M15,28 C17,23.8 21.5,23 26.5,26.2"
            stroke="var(--wg-crease-hi)"
            strokeWidth="0.75"
            strokeLinecap="round"
          />
          <ellipse
            cx="20"
            cy="20"
            rx="12.5"
            ry="11"
            stroke="var(--wg-crease-stroke)"
            strokeWidth="0.65"
            strokeDasharray="6 4 9 5"
            opacity="0.75"
          />
        </>
      )}
      {kind === 1 && (
        <>
          <path
            d="M10,14 C16,17 18,24 26,26 C29,27 31,25 32,23"
            stroke="var(--wg-crease-stroke)"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <path
            d="M10.8,15.3 C16.5,18.2 18.4,25.2 26.2,27.1"
            stroke="var(--wg-crease-hi)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <path
            d="M12,26 C15,22 21,17 28,13"
            stroke="var(--wg-crease-stroke)"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path
            d="M16,11 C20,12 24,11 27,15"
            stroke="var(--wg-crease-hi)"
            strokeWidth="0.85"
            strokeLinecap="round"
          />
          <ellipse
            cx="19.5"
            cy="20.5"
            rx="11.5"
            ry="12.5"
            stroke="var(--wg-crease-stroke)"
            strokeWidth="0.65"
            strokeDasharray="8 5 6 4"
            opacity="0.7"
          />
        </>
      )}
      {kind === 2 && (
        <>
          <path
            d="M9,22 C14,25 19,17 25,18 C29,18.5 31,21 32,22"
            stroke="var(--wg-crease-stroke)"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <path
            d="M9.6,23.2 C14.5,26 19.3,18.2 25.2,19.2"
            stroke="var(--wg-crease-hi)"
            strokeWidth="0.9"
            strokeLinecap="round"
          />
          <path
            d="M15,11 C17,16 15,23 19,30"
            stroke="var(--wg-crease-stroke)"
            strokeWidth="1"
            strokeLinecap="round"
            opacity="0.78"
          />
          <path
            d="M24,29 C26,25 29,24 31,25"
            stroke="var(--wg-crease-hi)"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
          <ellipse
            cx="20.5"
            cy="19.5"
            rx="12"
            ry="11.5"
            stroke="var(--wg-crease-stroke)"
            strokeWidth="0.65"
            strokeDasharray="5 5 10 4"
            opacity="0.72"
          />
        </>
      )}
    </svg>
  );
}

export function WoodenFishIllustration({ prefix, hit }: { prefix: string; hit: number }) {
  return (
    <svg className="band-wait-game-fish-svg" viewBox="0 0 240 190" aria-hidden="true">
      <defs>
        <radialGradient id={`${prefix}-wood`} cx="36%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#9a6b44" />
          <stop offset="34%" stopColor="#7a4f2e" />
          <stop offset="72%" stopColor="#54331c" />
          <stop offset="100%" stopColor="#351d0e" />
        </radialGradient>
        <linearGradient id={`${prefix}-satin`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#d8b58c" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#d8b58c" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${prefix}-slot`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#140903" />
          <stop offset="100%" stopColor="#2c1508" />
        </linearGradient>
        <linearGradient id={`${prefix}-stick`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8b623f" />
          <stop offset="100%" stopColor="#472a15" />
        </linearGradient>
        <radialGradient id={`${prefix}-head`} cx="35%" cy="32%" r="70%">
          <stop offset="0%" stopColor="#d8cbb8" />
          <stop offset="65%" stopColor="#b7a790" />
          <stop offset="100%" stopColor="#877763" />
        </radialGradient>
        <clipPath id={`${prefix}-clip`}>
          <path d="M44,112 C42,68 74,45 114,47 C148,49 175,68 184,96 C191,100 194,112 186,122 C178,138 152,152 114,152 C74,152 46,138 44,112 Z" />
        </clipPath>
        <filter id={`${prefix}-grain`} x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.025 0.16"
            numOctaves="3"
            seed="7"
            result="noise"
          />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.16  0 0 0 0 0.08  0 0 0 0 0.03  0 0 0 0.24 0"
            in="noise"
            result="grain"
          />
        </filter>
        <filter id={`${prefix}-shadow`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="7" stdDeviation="5.5" floodColor="#1a0f07" floodOpacity="0.32" />
        </filter>
      </defs>

      {/* 编织麻布垫 */}
      <ellipse cx="116" cy="156" rx="76" ry="15" fill="var(--wg-cushion-edge)" opacity="0.9" />
      <ellipse cx="116" cy="152" rx="73" ry="13" fill="var(--wg-cushion-top)" />
      <ellipse
        cx="116"
        cy="152"
        rx="58"
        ry="8.5"
        fill="none"
        stroke="rgba(95,70,45,0.22)"
        strokeWidth="1"
        strokeDasharray="3 3"
      />

      {/* 3/4 侧面哑光红木雕花木鱼 */}
      <g
        key={`w${hit}`}
        className="band-wait-game-wood"
        data-hit={hit > 0 || undefined}
        filter={`url(#${prefix}-shadow)`}
      >
        <path
          d="M44,112 C42,68 74,45 114,47 C148,49 175,68 184,96 C191,100 194,112 186,122 C178,138 152,152 114,152 C74,152 46,138 44,112 Z"
          fill={`url(#${prefix}-wood)`}
        />
        <rect
          x="40"
          y="42"
          width="156"
          height="114"
          clipPath={`url(#${prefix}-clip)`}
          filter={`url(#${prefix}-grain)`}
          opacity="0.85"
        />
        <path
          d="M56,82 Q108,60 164,80"
          fill="none"
          stroke="rgba(26,11,3,0.22)"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M50,95 Q106,74 168,94"
          fill="none"
          stroke="rgba(220,175,130,0.11)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M52,102 Q108,82 166,101"
          fill="none"
          stroke="rgba(26,11,3,0.18)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <path
          d="M62,135 Q114,145 164,133"
          fill="none"
          stroke="rgba(20,8,2,0.28)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M168,86 C181,88 187,102 178,113 C172,120 162,118 162,110 C162,104 168,101 172,105"
          fill="none"
          stroke="rgba(28,11,3,0.42)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d="M167,85 C179,87 185,100 177,111"
          fill="none"
          stroke="rgba(215,175,130,0.16)"
          strokeWidth="1.0"
          strokeLinecap="round"
        />
        <path
          d="M56,112 C78,107 116,108 144,115 C148,116 147,124 142,124 C115,119 78,118 57,121 C51,121 51,113 56,112 Z"
          fill={`url(#${prefix}-slot)`}
        />
        <circle cx="143" cy="119" r="7.5" fill="#160802" />
        <circle
          cx="143"
          cy="119"
          r="7.5"
          fill="none"
          stroke="rgba(210,168,125,0.14)"
          strokeWidth="1"
        />
        <path
          d="M74,65 C84,59 96,60 104,65 M104,65 C115,59 128,60 138,67"
          fill="none"
          stroke="rgba(28,11,3,0.28)"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <ellipse
          cx="96"
          cy="68"
          rx="34"
          ry="12"
          fill={`url(#${prefix}-satin)`}
          transform="rotate(-10 96 68)"
        />
        <path
          d="M62,122 C86,119 114,120 134,124"
          fill="none"
          stroke="rgba(210,168,125,0.18)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </g>

      {/* 包布木槌 */}
      <g key={`m${hit}`} className="band-wait-game-mallet" data-hit={hit > 0 || undefined}>
        <path
          d="M164,58 L216,124"
          stroke={`url(#${prefix}-stick)`}
          strokeWidth="8.5"
          strokeLinecap="round"
        />
        <ellipse
          cx="159"
          cy="52"
          rx="16.5"
          ry="11.5"
          fill={`url(#${prefix}-head)`}
          transform="rotate(-38 159 52)"
          stroke="rgba(60,42,26,0.24)"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}
