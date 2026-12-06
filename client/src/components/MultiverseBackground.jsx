import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

function MarvelCharacterBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {/* 1. IRON MAN — Top Left Crimson/Gold Silhouette + Arc Reactor */}
      <motion.div
        animate={{ y: [0, -10, 0], opacity: [0.22, 0.3, 0.22] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-6 -left-10 w-56 sm:top-6 sm:left-4 sm:w-72 lg:w-80"
      >
        <svg viewBox="0 0 260 300" className="h-full w-full drop-shadow-[0_0_32px_rgba(239,68,68,0.55)]">
          <defs>
            <linearGradient id="imGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.55" />
              <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="0.1" />
            </linearGradient>
          </defs>
          {/* Shoulders & Helmet */}
          <path
            d="M45 280 L65 190 L95 170 L88 115 C88 65 172 65 172 115 L165 170 L195 190 L215 280 Z"
            fill="url(#imGrad)"
            stroke="rgba(248,113,113,0.45)"
            strokeWidth="2"
          />
          {/* Faceplate */}
          <path
            d="M102 82 L114 95 L146 95 L158 82 L162 126 L148 160 L112 160 L98 126 Z"
            fill="rgba(251,191,36,0.22)"
            stroke="rgba(251,191,36,0.45)"
            strokeWidth="1.5"
          />
          {/* Glowing Eyes */}
          <polygon points="105,114 123,118 120,124 106,121" fill="#7dd3fc" />
          <polygon points="155,114 137,118 140,124 154,121" fill="#7dd3fc" />
          {/* Arc Reactor */}
          <circle cx="130" cy="216" r="20" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" strokeWidth="2.5" />
          <polygon points="130,203 142,224 118,224" fill="rgba(186,230,253,0.75)" />
        </svg>
      </motion.div>

      {/* 2. SPIDER-MAN — Top Right Mask & Web Aura */}
      <motion.div
        animate={{ y: [0, 12, 0], opacity: [0.22, 0.32, 0.22] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-8 -right-8 w-52 sm:top-10 sm:right-6 sm:w-68 lg:w-76"
      >
        <svg viewBox="0 0 260 280" className="h-full w-full drop-shadow-[0_0_30px_rgba(239,68,68,0.5)]">
          <defs>
            <linearGradient id="spideyGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#dc2626" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.28" />
            </linearGradient>
          </defs>
          {/* Web lines behind */}
          <g stroke="rgba(248,113,113,0.28)" strokeWidth="1.2" fill="none">
            <circle cx="130" cy="130" r="65" />
            <circle cx="130" cy="130" r="95" />
            <line x1="130" y1="20" x2="130" y2="250" />
            <line x1="25" y1="130" x2="235" y2="130" />
            <line x1="50" y1="50" x2="210" y2="210" />
            <line x1="210" y1="50" x2="50" y2="210" />
          </g>
          {/* Mask Head */}
          <path
            d="M130 52 C175 52 192 92 184 138 C176 178 152 204 130 208 C108 204 84 178 76 138 C68 92 85 52 130 52 Z"
            fill="url(#spideyGrad)"
            stroke="rgba(248,113,113,0.55)"
            strokeWidth="2"
          />
          {/* Iconic Spider-Man Expressive White Eyes */}
          <path d="M88 106 C102 104 116 116 120 132 C106 138 90 128 88 106 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="3" />
          <path d="M172 106 C158 104 144 116 140 132 C154 138 170 128 172 106 Z" fill="#e2e8f0" stroke="#0f172a" strokeWidth="3" />
        </svg>
      </motion.div>

      {/* 3. CAPTAIN AMERICA — Mid Left Shield & Winged Helmet */}
      <motion.div
        animate={{ rotate: [0, 6, 0], opacity: [0.18, 0.27, 0.18] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="hidden lg:block absolute top-[38%] -left-10 w-64"
      >
        <svg viewBox="0 0 240 240" className="h-full w-full drop-shadow-[0_0_28px_rgba(59,130,246,0.5)]">
          <circle cx="120" cy="120" r="95" fill="rgba(220,38,38,0.28)" stroke="rgba(248,113,113,0.5)" strokeWidth="3" />
          <circle cx="120" cy="120" r="74" fill="rgba(226,232,240,0.18)" stroke="rgba(226,232,240,0.4)" strokeWidth="2" />
          <circle cx="120" cy="120" r="54" fill="rgba(220,38,38,0.3)" />
          <circle cx="120" cy="120" r="36" fill="rgba(37,99,235,0.45)" stroke="rgba(147,197,253,0.6)" strokeWidth="2" />
          {/* Vibranium Star */}
          <polygon
            points="120,88 128,110 151,110 132,124 139,146 120,132 101,146 108,124 89,110 112,110"
            fill="rgba(241,245,249,0.75)"
          />
        </svg>
      </motion.div>

      {/* 4. THOR — Mid Right Mjolnir & Lightning */}
      <motion.div
        animate={{ y: [0, -8, 0], opacity: [0.18, 0.28, 0.18] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        className="hidden lg:block absolute top-[40%] -right-6 w-60"
      >
        <svg viewBox="0 0 240 260" className="h-full w-full drop-shadow-[0_0_32px_rgba(56,189,248,0.6)]">
          {/* Lightning arcs */}
          <polyline
            points="45,35 90,85 70,95 115,145"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="3"
            strokeOpacity="0.6"
          />
          <polyline
            points="195,45 155,95 172,108 135,155"
            fill="none"
            stroke="#7dd3fc"
            strokeWidth="2.5"
            strokeOpacity="0.55"
          />
          {/* Mjolnir Hammer Head */}
          <rect
            x="66"
            y="72"
            width="108"
            height="64"
            rx="10"
            fill="rgba(148,163,184,0.3)"
            stroke="rgba(125,211,252,0.65)"
            strokeWidth="2.5"
          />
          {/* Handle */}
          <rect
            x="111"
            y="136"
            width="18"
            height="86"
            rx="6"
            fill="rgba(180,83,9,0.4)"
            stroke="rgba(251,191,36,0.45)"
            strokeWidth="2"
          />
        </svg>
      </motion.div>

      {/* 5. DOCTOR STRANGE — Center Eldritch Mandala & Cloak Silhouette */}
      <motion.div
        animate={{ rotate: [0, 360] }}
        transition={{ duration: 45, repeat: Infinity, ease: 'linear' }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-20"
      >
        <svg viewBox="0 0 320 320" className="h-[420px] w-[420px] sm:h-[540px] sm:w-[540px]">
          <circle cx="160" cy="160" r="140" fill="none" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="8 6" />
          <circle cx="160" cy="160" r="110" fill="none" stroke="#a855f7" strokeWidth="1.5" />
          <rect
            x="82"
            y="82"
            width="156"
            height="156"
            fill="none"
            stroke="#fb923c"
            strokeWidth="1.4"
            transform="rotate(45 160 160)"
          />
          <rect x="82" y="82" width="156" height="156" fill="none" stroke="#fbbf24" strokeWidth="1.4" />
        </svg>
      </motion.div>

      {/* 6. SCARLET WITCH — Bottom Left Chaos Crown */}
      <motion.div
        animate={{ y: [0, 8, 0], opacity: [0.2, 0.3, 0.2] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-4 -left-6 w-52 sm:bottom-6 sm:left-6 sm:w-64"
      >
        <svg viewBox="0 0 240 240" className="h-full w-full drop-shadow-[0_0_32px_rgba(225,29,72,0.65)]">
          <defs>
            <linearGradient id="wandaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#881337" stopOpacity="0.25" />
            </linearGradient>
          </defs>
          {/* Chaos Crown / Tiara */}
          <path
            d="M55 128 L72 68 L100 102 L120 36 L140 102 L168 68 L185 128 L162 142 L138 118 L120 144 L102 118 L78 142 Z"
            fill="url(#wandaGrad)"
            stroke="rgba(251,113,133,0.75)"
            strokeWidth="2.5"
          />
          {/* Glowing Chaos Magic Orbs */}
          <circle cx="72" cy="175" r="22" fill="rgba(225,29,72,0.35)" stroke="#fb7185" strokeWidth="1.5" />
          <circle cx="168" cy="175" r="22" fill="rgba(225,29,72,0.35)" stroke="#fb7185" strokeWidth="1.5" />
        </svg>
      </motion.div>

      {/* 7. LOKI — Bottom Right Horned Helmet & TVA Green Branches */}
      <motion.div
        animate={{ y: [0, -9, 0], opacity: [0.2, 0.3, 0.2] }}
        transition={{ duration: 8.5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-6 bottom-4 w-52 sm:right-6 sm:bottom-6 sm:w-64"
      >
        <svg viewBox="0 0 240 250" className="h-full w-full drop-shadow-[0_0_30px_rgba(34,197,94,0.55)]">
          <defs>
            <linearGradient id="lokiGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#facc15" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#16a34a" stopOpacity="0.3" />
            </linearGradient>
          </defs>
          {/* Iconic Curved Horns */}
          <path
            d="M84 128 C58 95 46 52 62 22 C66 56 80 86 102 108 L138 108 C160 86 174 56 178 22 C194 52 182 95 156 128 L152 175 L88 175 Z"
            fill="url(#lokiGrad)"
            stroke="rgba(74,222,128,0.65)"
            strokeWidth="2.2"
          />
          {/* Branching sacred timeline wisps */}
          <path d="M40 210 Q120 180 200 210" fill="none" stroke="#4ade80" strokeWidth="2" strokeOpacity="0.5" />
          <path d="M60 225 Q120 195 180 225" fill="none" stroke="#22c55e" strokeWidth="1.5" strokeOpacity="0.4" />
        </svg>
      </motion.div>
    </div>
  );
}

export default function MultiverseBackground({ intense = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId = null;

    const palette = [
      'rgba(168, 85, 247, 0.75)',
      'rgba(56, 189, 248, 0.7)',
      'rgba(239, 68, 68, 0.65)',
      'rgba(192, 132, 252, 0.55)'
    ];

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const count = intense ? 75 : 46;
    const particles = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -0.15 - Math.random() * 0.45,
      color: palette[idx % palette.length],
      alpha: 0.3 + Math.random() * 0.6
    }));

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 12;
        ctx.shadowColor = p.color;
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      animId = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, [intense]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Subtle multiverse grid */}
      <div className="multiverse-grid absolute inset-0 opacity-45" />

      {/* Marvel Character Silhouettes & Emblems Backdrop */}
      <MarvelCharacterBackdrop />

      {/* Rotating dimensional portal rings */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="animate-portal-slow h-[680px] w-[680px] rounded-full border border-purple-500/15 shadow-[0_0_90px_rgba(168,85,247,0.12)] sm:h-[880px] sm:w-[880px]" />
      </div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="animate-portal-reverse h-[520px] w-[520px] rounded-full border border-dashed border-sky-400/15 sm:h-[660px] sm:w-[660px]" />
      </div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="animate-energy h-[360px] w-[360px] rounded-full bg-gradient-to-tr from-purple-600/10 via-sky-500/8 to-red-500/10 blur-3xl sm:h-[520px] sm:w-[520px]" />
      </div>

      {/* Floating particles */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
