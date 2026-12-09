import React from 'react';
import { IllustrationKey } from '../types/site';

interface EditorialIllustrationProps {
  kind: IllustrationKey;
  paperMode?: boolean;
  className?: string;
}

export const EditorialIllustration: React.FC<EditorialIllustrationProps> = ({
  kind,
  paperMode = false,
  className = 'w-full h-52',
}) => {
  const strokeMain = paperMode ? '#161513' : '#E8DFC8';
  const strokeMuted = paperMode ? '#7C7466' : '#8A8170';
  const surfaceFill = paperMode ? '#E8E0D0' : '#0D1117';
  const crimson = '#C41414';
  const gold = '#C4A35A';

  return (
    <svg
      viewBox="0 0 480 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={`Editorial illustration for ${kind}`}
    >
      {/* Subtle archival border & ruled drafting lines */}
      <rect
        x="1"
        y="1"
        width="478"
        height="218"
        fill={surfaceFill}
        stroke={paperMode ? '#CFC6B4' : '#262930'}
        strokeWidth="1"
      />
      <line x1="16" y1="26" x2="464" y2="26" stroke={strokeMuted} strokeOpacity="0.22" strokeDasharray="2 4" />
      <line x1="16" y1="194" x2="464" y2="194" stroke={strokeMuted} strokeOpacity="0.22" strokeDasharray="2 4" />

      {kind === 'sovereign-node' && (
        <g>
          {/* Open-source self-hosted server rack / watchmaker gear geometry */}
          <circle cx="240" cy="110" r="64" stroke={strokeMain} strokeWidth="1.4" />
          <circle cx="240" cy="110" r="46" stroke={strokeMuted} strokeWidth="1" strokeDasharray="3 4" />
          <circle cx="240" cy="110" r="18" stroke={crimson} strokeWidth="2.2" />
          <circle cx="240" cy="110" r="5" fill={crimson} />
          {/* Gear teeth / radial connections */}
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="240"
              y1="40"
              x2="240"
              y2="52"
              stroke={strokeMain}
              strokeWidth="1.6"
              transform={`rotate(${deg} 240 110)`}
            />
          ))}
          {/* Local mesh nodes */}
          <rect x="64" y="64" width="68" height="38" stroke={strokeMain} strokeWidth="1.2" />
          <line x1="74" y1="78" x2="122" y2="78" stroke={gold} strokeWidth="1.4" />
          <line x1="74" y1="88" x2="108" y2="88" stroke={strokeMuted} strokeWidth="1.2" />
          <line x1="132" y1="83" x2="180" y2="96" stroke={strokeMain} strokeWidth="1.1" strokeDasharray="3 3" />

          <rect x="348" y="118" width="68" height="38" stroke={strokeMain} strokeWidth="1.2" />
          <line x1="358" y1="132" x2="406" y2="132" stroke={crimson} strokeWidth="1.4" />
          <line x1="358" y1="142" x2="394" y2="142" stroke={strokeMuted} strokeWidth="1.2" />
          <line x1="348" y1="137" x2="300" y2="124" stroke={strokeMain} strokeWidth="1.1" strokeDasharray="3 3" />
        </g>
      )}

      {kind === 'laptop-route' && (
        <g>
          {/* Minimalist architectural laptop + Palawan-Vietnam sea corridor */}
          <path
            d="M44 150 C 120 120, 190 165, 275 110 C 335 72, 395 85, 438 64"
            stroke={crimson}
            strokeWidth="1.6"
            strokeDasharray="4 4"
          />
          <circle cx="96" cy="140" r="5" fill={gold} />
          <circle cx="404" cy="75" r="5" fill={crimson} />
          {/* Drafting laptop silhouette */}
          <rect x="176" y="72" width="128" height="78" rx="3" stroke={strokeMain} strokeWidth="1.5" fill={surfaceFill} />
          <path d="M160 150 H320 L330 162 H150 L160 150 Z" stroke={strokeMain} strokeWidth="1.5" fill={surfaceFill} />
          <line x1="192" y1="92" x2="262" y2="92" stroke={gold} strokeWidth="1.5" />
          <line x1="192" y1="106" x2="288" y2="106" stroke={strokeMuted} strokeWidth="1.2" />
          <line x1="192" y1="118" x2="246" y2="118" stroke={strokeMuted} strokeWidth="1.2" />
          <line x1="192" y1="130" x2="274" y2="130" stroke={crimson} strokeWidth="1.2" />
        </g>
      )}

      {kind === 'fingerprint-security' && (
        <g>
          {/* Document stack + crimson fingerprint mark inspired by N° 02 ESSAY */}
          <rect x="128" y="48" width="176" height="126" stroke={strokeMuted} strokeWidth="1.1" transform="rotate(-5 216 111)" fill={surfaceFill} />
          <rect x="152" y="42" width="176" height="126" stroke={strokeMain} strokeWidth="1.4" fill={surfaceFill} />
          {/* Concentric fingerprint ridges in crimson */}
          <ellipse cx="240" cy="105" rx="34" ry="44" stroke={crimson} strokeWidth="1.4" strokeDasharray="18 5 10 4" />
          <ellipse cx="240" cy="105" rx="26" ry="35" stroke={crimson} strokeWidth="1.4" strokeDasharray="12 4 22 4" />
          <ellipse cx="240" cy="105" rx="18" ry="25" stroke={crimson} strokeWidth="1.4" strokeDasharray="14 3 9 3" />
          <ellipse cx="240" cy="105" rx="10" ry="15" stroke={crimson} strokeWidth="1.4" />
          <line x1="240" y1="98" x2="240" y2="112" stroke={crimson} strokeWidth="1.6" />
        </g>
      )}

      {kind === 'hospitality-ledger' && (
        <g>
          {/* Tied ledger + merQato operations grid inspired by N° 03 ESSAY */}
          <rect x="92" y="54" width="136" height="112" stroke={strokeMain} strokeWidth="1.5" fill={surfaceFill} />
          <line x1="92" y1="110" x2="228" y2="110" stroke={crimson} strokeWidth="1.8" />
          <line x1="160" y1="54" x2="160" y2="166" stroke={crimson} strokeWidth="1.8" />
          <circle cx="160" cy="110" r="6" fill={surfaceFill} stroke={crimson} strokeWidth="1.8" />
          {/* Operations readout columns on right */}
          <rect x="260" y="54" width="128" height="112" stroke={strokeMain} strokeWidth="1.3" fill={surfaceFill} />
          <line x1="278" y1="78" x2="348" y2="78" stroke={gold} strokeWidth="2" />
          <line x1="278" y1="98" x2="370" y2="98" stroke={strokeMuted} strokeWidth="1.2" />
          <line x1="278" y1="116" x2="358" y2="116" stroke={strokeMuted} strokeWidth="1.2" />
          <line x1="278" y1="134" x2="334" y2="134" stroke={crimson} strokeWidth="1.5" />
        </g>
      )}

      {kind === 'compliance-seal' && (
        <g>
          {/* SEC / BIR architectural ledger & seal */}
          <rect x="112" y="46" width="256" height="128" stroke={strokeMain} strokeWidth="1.4" fill={surfaceFill} />
          <line x1="136" y1="74" x2="266" y2="74" stroke={strokeMain} strokeWidth="1.6" />
          <line x1="136" y1="94" x2="250" y2="94" stroke={strokeMuted} strokeWidth="1.2" />
          <line x1="136" y1="112" x2="240" y2="112" stroke={strokeMuted} strokeWidth="1.2" />
          <line x1="136" y1="130" x2="220" y2="130" stroke={strokeMuted} strokeWidth="1.2" />
          <circle cx="316" cy="126" r="28" stroke={crimson} strokeWidth="1.8" />
          <circle cx="316" cy="126" r="20" stroke={crimson} strokeWidth="1" strokeDasharray="2 3" />
          <path d="M306 126 L313 133 L327 118" stroke={crimson} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {kind === 'ecc-coastal' && (
        <g>
          {/* Coastal topographic contour lines & setback marker */}
          <path d="M36 154 Q 140 124, 240 144 T 444 128" stroke={strokeMain} strokeWidth="1.4" />
          <path d="M36 134 Q 145 104, 245 124 T 444 106" stroke={strokeMuted} strokeWidth="1.1" />
          <path d="M36 114 Q 150 84, 250 104 T 444 86" stroke={gold} strokeWidth="1.1" strokeDasharray="4 4" />
          <line x1="184" y1="54" x2="184" y2="168" stroke={crimson} strokeWidth="1.4" strokeDasharray="3 3" />
          <circle cx="184" cy="96" r="7" fill={crimson} />
          <circle cx="310" cy="112" r="18" stroke={strokeMain} strokeWidth="1.3" />
          <path d="M310 94 V130 M292 112 H328" stroke={strokeMuted} strokeWidth="1" />
        </g>
      )}

      {kind === 'community-compass' && (
        <g>
          {/* Drafting compass & radial alignment lines */}
          <circle cx="240" cy="112" r="56" stroke={strokeMuted} strokeWidth="1" strokeDasharray="3 4" />
          <path d="M240 46 L204 166 M240 46 L276 166" stroke={strokeMain} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="240" cy="52" r="7" fill={surfaceFill} stroke={crimson} strokeWidth="2" />
          <path d="M188 128 Q 240 146, 292 128" stroke={gold} strokeWidth="1.5" />
          <circle cx="136" cy="112" r="5" fill={strokeMain} />
          <circle cx="344" cy="112" r="5" fill={strokeMain} />
          <line x1="144" y1="112" x2="180" y2="112" stroke={strokeMuted} strokeWidth="1.1" />
          <line x1="300" y1="112" x2="336" y2="112" stroke={strokeMuted} strokeWidth="1.1" />
        </g>
      )}

      {kind === 'solar-microgrid' && (
        <g>
          {/* Solar panel array geometry + battery bank + golden sun rays */}
          <circle cx="116" cy="72" r="18" stroke={gold} strokeWidth="1.6" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="116"
              y1="44"
              x2="116"
              y2="50"
              stroke={gold}
              strokeWidth="1.4"
              transform={`rotate(${deg} 116 72)`}
            />
          ))}
          {/* Angled PV array */}
          <polygon points="172,146 218,86 322,86 276,146" stroke={strokeMain} strokeWidth="1.6" fill={surfaceFill} />
          <line x1="195" y1="116" x2="299" y2="116" stroke={strokeMuted} strokeWidth="1.1" />
          <line x1="252" y1="86" x2="206" y2="146" stroke={strokeMuted} strokeWidth="1.1" />
          <line x1="288" y1="86" x2="242" y2="146" stroke={strokeMuted} strokeWidth="1.1" />
          {/* LFP Battery bank */}
          <rect x="348" y="96" width="54" height="54" stroke={strokeMain} strokeWidth="1.5" fill={surfaceFill} />
          <rect x="358" y="88" width="12" height="8" stroke={crimson} strokeWidth="1.4" />
          <rect x="380" y="88" width="12" height="8" stroke={crimson} strokeWidth="1.4" />
          <line x1="360" y1="123" x2="390" y2="123" stroke={gold} strokeWidth="2" />
          <line x1="299" y1="126" x2="348" y2="126" stroke={crimson} strokeWidth="1.5" strokeDasharray="3 3" />
        </g>
      )}
    </svg>
  );
};
