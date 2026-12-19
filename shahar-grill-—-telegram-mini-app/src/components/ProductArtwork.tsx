import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import type { Product } from '../utils/storeLogic';

interface ProductArtworkProps {
  product: Product;
  className?: string;
}

export function ProductArtwork({ product, className = '' }: ProductArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (product.image && !failed) {
    return (
      <img
        src={product.image}
        alt={product.name}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  if (product.artVariant === 'mojito') {
    return (
      <div
        className={`w-full h-full flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-[#0F3D34] via-[#175B4B] to-[#0B2C26] ${className}`}
        role="img"
        aria-label={product.name}
      >
        <svg
          viewBox="0 0 320 240"
          className="w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle cx="248" cy="56" r="78" fill="#46C198" fillOpacity="0.16" />
          <circle cx="72" cy="198" r="64" fill="#A5E7C3" fillOpacity="0.12" />
          <rect x="122" y="54" width="76" height="142" rx="14" fill="#E8FFF5" fillOpacity="0.14" stroke="#E8FFF5" strokeOpacity="0.55" strokeWidth="2.5" />
          <path d="M126 102H194V182C194 188 189 192 183 192H137C131 192 126 188 126 182V102Z" fill="#52D1A0" fillOpacity="0.45" />
          <rect x="134" y="114" width="20" height="20" rx="4" transform="rotate(-12 134 114)" fill="#FFFFFF" fillOpacity="0.7" />
          <rect x="160" y="128" width="22" height="22" rx="4" transform="rotate(14 160 128)" fill="#FFFFFF" fillOpacity="0.6" />
          <rect x="142" y="154" width="19" height="19" rx="4" transform="rotate(-6 142 154)" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="176" cy="100" r="18" fill="#A8E05F" stroke="#F4FFD9" strokeWidth="2" />
          <path d="M176 84V116M160 100H192" stroke="#5A8F1F" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M148 54L132 16" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeOpacity="0.88" />
          <path d="M138 98C124 88 118 76 122 68C131 66 143 76 146 92" fill="#32B47A" stroke="#C6F7DE" strokeWidth="1.5" />
          <circle cx="136" cy="146" r="2.5" fill="#FFFFFF" fillOpacity="0.8" />
          <circle cx="172" cy="166" r="2" fill="#FFFFFF" fillOpacity="0.75" />
          <circle cx="152" cy="122" r="2" fill="#FFFFFF" fillOpacity="0.7" />
        </svg>
        <div className="absolute bottom-3 left-3 text-[11px] font-medium text-white/85">
          Laym · Yalpiz · 400 ml
        </div>
      </div>
    );
  }

  if (product.artVariant === 'friends_set') {
    return (
      <div
        className={`w-full h-full flex items-center justify-center relative overflow-hidden bg-gradient-to-br from-[#232933] via-[#2F3744] to-[#191E26] ${className}`}
        role="img"
        aria-label={product.name}
      >
        <svg
          viewBox="0 0 320 240"
          className="w-full h-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle cx="255" cy="54" r="76" fill="#3A91E3" fillOpacity="0.16" />
          <circle cx="64" cy="186" r="68" fill="#E69A3A" fillOpacity="0.14" />
          {/* Pizza slice wheel */}
          <circle cx="116" cy="120" r="56" fill="#D98B42" />
          <circle cx="116" cy="120" r="46" fill="#F4C46A" />
          <circle cx="102" cy="106" r="8" fill="#B53C2C" />
          <circle cx="132" cy="112" r="8" fill="#B53C2C" />
          <circle cx="112" cy="136" r="8" fill="#B53C2C" />
          <circle cx="132" cy="136" r="6" fill="#B53C2C" />
          <path d="M116 64V176M60 120H172" stroke="#C9772E" strokeWidth="1.5" strokeOpacity="0.45" />
          {/* Burger */}
          <ellipse cx="212" cy="144" rx="44" ry="12" fill="#E6B26D" />
          <rect x="170" y="128" width="84" height="12" rx="6" fill="#5D3520" />
          <rect x="168" y="120" width="88" height="7" rx="3" fill="#F0B941" />
          <path d="M170 118C170 94 254 94 254 118H170Z" fill="#DF9945" />
          {/* Drink cups */}
          <rect x="188" y="48" width="22" height="38" rx="4" fill="#3A91E3" fillOpacity="0.88" />
          <rect x="218" y="48" width="22" height="38" rx="4" fill="#D9534F" fillOpacity="0.88" />
          <path d="M199 48L194 32M229 48L234 32" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.85" />
        </svg>
        <div className="absolute bottom-3 left-3 text-[11px] font-medium text-white/85">
          Bepul yetkazish to‘plami
        </div>
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center gap-2 bg-[var(--app-surface-subtle)] text-[var(--app-muted)] p-4 ${className}`}
      role="img"
      aria-label={product.name}
    >
      <UtensilsCrossed className="w-7 h-7 opacity-60" />
      <span className="text-xs font-medium text-center">{product.name}</span>
    </div>
  );
}
