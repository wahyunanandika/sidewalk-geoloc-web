// Ilustrasi sederhana (SVG) untuk slide panduan.
const INK = "#1f2a24";
const ACC = "#1f8a4c";
const MUTE = "#8a968f";
const WARN = "#d9822b";

export function FlowDiagram({ labels }: { labels: string[] }) {
  const icons = [
    // HP
    <g key="p"><rect x="-14" y="-24" width="28" height="48" rx="5" fill="none" stroke={INK} strokeWidth="3" /><circle cx="0" cy="17" r="2.5" fill={INK} /></g>,
    // AI: kotak deteksi
    <g key="a"><rect x="-22" y="-18" width="44" height="36" rx="4" fill="none" stroke={INK} strokeWidth="3" /><rect x="-12" y="-10" width="12" height="22" fill="none" stroke={ACC} strokeWidth="3" /><rect x="6" y="-4" width="10" height="16" fill="none" stroke={ACC} strokeWidth="3" /></g>,
    // jarak & arah
    <g key="d"><path d="M-22 16 L0 -18 L22 16" fill="none" stroke={INK} strokeWidth="3" /><path d="M0 -18 L0 16" stroke={ACC} strokeWidth="3" strokeDasharray="4 4" /><path d="M-6 -10 L0 -18 L6 -10" fill="none" stroke={ACC} strokeWidth="3" /></g>,
    // peta
    <g key="m"><path d="M-24 -16 L-8 -22 L8 -16 L24 -22 L24 18 L8 24 L-8 18 L-24 24 Z" fill="none" stroke={INK} strokeWidth="3" /><circle cx="2" cy="0" r="5" fill={ACC} /><circle cx="-12" cy="8" r="4" fill={ACC} /></g>,
  ];
  return (
    <svg viewBox="0 0 640 170" className="illus" role="img" aria-label={labels.join(" → ")}>
      {labels.map((l, i) => {
        const x = 80 + i * 160;
        return (
          <g key={i}>
            <circle cx={x} cy={60} r={44} fill="#eef6f0" />
            <g transform={`translate(${x},60)`}>{icons[i]}</g>
            <foreignObject x={x - 72} y={112} width={144} height={56}>
              <div className="illus-label">{l}</div>
            </foreignObject>
            {i < labels.length - 1 && (
              <path d={`M${x + 52} 60 L${x + 108} 60 M${x + 100} 52 L${x + 108} 60 L${x + 100} 68`} stroke={MUTE} strokeWidth="3" fill="none" />
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function PhoneNeeds() {
  return (
    <svg viewBox="0 0 320 220" className="illus illus-sm" role="img" aria-label="phone with GPS and compass">
      <rect x="110" y="20" width="100" height="180" rx="16" fill="#fff" stroke={INK} strokeWidth="4" />
      <rect x="122" y="40" width="76" height="130" rx="4" fill="#eef6f0" />
      <circle cx="160" cy="185" r="5" fill={INK} />
      {/* foto kecil di layar */}
      <path d="M126 160 L150 120 L168 140 L180 128 L196 160 Z" fill="#cfe6d6" />
      {/* pin GPS */}
      <g transform="translate(60,70)">
        <path d="M0 30 C-18 8 -18 -12 0 -16 C18 -12 18 8 0 30 Z" fill={ACC} />
        <circle cx="0" cy="-2" r="6" fill="#fff" />
        <text x="0" y="52" textAnchor="middle" fontSize="16" fontWeight="700" fill={INK}>GPS</text>
      </g>
      {/* kompas */}
      <g transform="translate(262,78)">
        <circle r="24" fill="#fff" stroke={INK} strokeWidth="3" />
        <path d="M0 -18 L6 0 L0 18 L-6 0 Z" fill={WARN} />
        <path d="M0 0 L6 0 L0 18 L-6 0 Z" fill={MUTE} />
        <text x="0" y="-30" textAnchor="middle" fontSize="13" fontWeight="700" fill={INK}>N</text>
      </g>
      <text x="160" y="214" textAnchor="middle" fontSize="13" fill={MUTE}>JPG + EXIF</text>
    </svg>
  );
}

export function ShootingDiagram({ heightLabel = "± 1,4 m", distLabel = "≤ 15 m" }) {
  return (
    <svg viewBox="0 0 640 230" className="illus" role="img" aria-label="how to hold the phone">
      {/* tanah / trotoar */}
      <rect x="0" y="190" width="640" height="40" fill="#e6e1d8" />
      <path d="M0 190 L640 190" stroke={INK} strokeWidth="3" />
      {/* orang */}
      <g stroke={INK} strokeWidth="5" strokeLinecap="round" fill="none">
        <circle cx="70" cy="50" r="16" fill="#fff" />
        <path d="M70 66 L70 130 M70 130 L56 188 M70 130 L84 188 M70 82 L104 96" />
      </g>
      {/* HP */}
      <rect x="104" y="84" width="8" height="26" rx="2" fill={INK} />
      {/* tinggi */}
      <g stroke={ACC} strokeWidth="2.5">
        <path d="M124 97 L124 188" strokeDasharray="5 4" />
        <path d="M118 97 L130 97 M118 188 L130 188" />
      </g>
      <text x="134" y="150" fontSize="18" fontWeight="700" fill={ACC}>{heightLabel}</text>
      {/* pandangan kamera */}
      <path d="M112 97 L600 60 M112 97 L600 190" stroke={MUTE} strokeWidth="2" strokeDasharray="6 6" />
      {/* halangan: bollard */}
      {[300, 380, 460].map((x) => (
        <g key={x}>
          <rect x={x} y={150} width="12" height="40" rx="5" fill={INK} />
          <circle cx={x + 6} cy={150} r="7" fill={INK} />
        </g>
      ))}
      {/* jarak */}
      <g stroke={WARN} strokeWidth="2.5">
        <path d="M112 212 L560 212" />
        <path d="M112 205 L112 219 M560 205 L560 219" />
      </g>
      <rect x="300" y="200" width="70" height="24" fill="#e6e1d8" />
      <text x="335" y="218" textAnchor="middle" fontSize="16" fontWeight="700" fill={WARN}>{distLabel}</text>
    </svg>
  );
}

export function GpsDiagram() {
  return (
    <svg viewBox="0 0 640 220" className="illus" role="img" aria-label="GPS signal open sky vs under a tree">
      {/* kiri: terbuka */}
      <g>
        {[60, 160, 260].map((x, i) => (
          <g key={i} transform={`translate(${x},${24 + (i % 2) * 8})`}>
            <rect x="-10" y="-6" width="20" height="12" fill={INK} />
            <rect x="-26" y="-3" width="14" height="6" fill={ACC} />
            <rect x="12" y="-3" width="14" height="6" fill={ACC} />
          </g>
        ))}
        {[60, 160, 260].map((x, i) => (
          <path key={i} d={`M${x} ${34 + (i % 2) * 8} L160 160`} stroke={ACC} strokeWidth="2.5" strokeDasharray="6 5" />
        ))}
        <rect x="152" y="156" width="16" height="28" rx="3" fill={INK} />
        <circle cx="160" cy="170" r="22" fill="none" stroke={ACC} strokeWidth="2" />
        <path d="M20 186 L300 186" stroke={INK} strokeWidth="3" />
      </g>
      {/* kanan: di bawah pohon */}
      <g transform="translate(320,0)">
        {[60, 160, 260].map((x, i) => (
          <g key={i} transform={`translate(${x},${24 + (i % 2) * 8})`}>
            <rect x="-10" y="-6" width="20" height="12" fill={INK} />
            <rect x="-26" y="-3" width="14" height="6" fill={MUTE} />
            <rect x="12" y="-3" width="14" height="6" fill={MUTE} />
          </g>
        ))}
        {/* pohon */}
        <rect x="196" y="110" width="14" height="76" fill="#7a5a3a" />
        <ellipse cx="190" cy="92" rx="78" ry="42" fill="#3f8f52" opacity="0.9" />
        {/* sinyal terhalang dan memantul */}
        <path d="M60 34 L118 82" stroke={WARN} strokeWidth="2.5" strokeDasharray="6 5" />
        <path d="M160 42 L160 60" stroke={WARN} strokeWidth="2.5" strokeDasharray="6 5" />
        <path d="M260 34 L300 120 L164 162" stroke={WARN} strokeWidth="2.5" strokeDasharray="6 5" fill="none" />
        <text x="232" y="122" fontSize="22" fontWeight="700" fill={WARN}>✕</text>
        <rect x="152" y="156" width="16" height="28" rx="3" fill={INK} />
        <circle cx="160" cy="170" r="44" fill="none" stroke={WARN} strokeWidth="2" />
        <path d="M20 186 L300 186" stroke={INK} strokeWidth="3" />
      </g>
    </svg>
  );
}
