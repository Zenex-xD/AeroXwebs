import React, { useState } from 'react';
import { Layers, Shield, Terminal } from 'lucide-react';

interface ThemeVisualProps {
  imageUrl?: string;
  svgPattern?: 'monolith' | 'apex';
  alt: string;
  className?: string;
}

export const ThemeVisual: React.FC<ThemeVisualProps> = ({
  imageUrl,
  svgPattern,
  alt,
  className = 'w-full h-48',
}) => {
  const [imgError, setImgError] = useState(false);

  if (svgPattern === 'monolith') {
    return (
      <div
        className={`relative overflow-hidden bg-[#0A0A0A] flex items-center justify-center select-none ${className}`}
      >
        <svg
          viewBox="0 0 800 450"
          className="w-full h-full object-cover"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="800" height="450" fill="#080808" />
          {/* Architectural Swiss Grid Lines */}
          <line x1="120" y1="0" x2="120" y2="450" stroke="#1E1E1E" strokeWidth="1" />
          <line x1="400" y1="0" x2="400" y2="450" stroke="#1E1E1E" strokeWidth="1" />
          <line x1="680" y1="0" x2="680" y2="450" stroke="#1E1E1E" strokeWidth="1" />
          <line x1="0" y1="90" x2="800" y2="90" stroke="#1E1E1E" strokeWidth="1" />
          <line x1="0" y1="360" x2="800" y2="360" stroke="#1E1E1E" strokeWidth="1" />

          {/* Monolith Slabs */}
          <rect x="160" y="75" width="180" height="300" fill="#111111" stroke="#333333" strokeWidth="1.5" />
          <rect x="210" y="55" width="190" height="320" fill="#050505" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="440" y="115" width="200" height="220" fill="#141414" stroke="#404040" strokeWidth="1" />

          {/* UI Wireframe Elements Inside Monolith */}
          <line x1="238" y1="100" x2="340" y2="100" stroke="#FFFFFF" strokeWidth="4" />
          <line x1="238" y1="118" x2="310" y2="118" stroke="#737373" strokeWidth="2" />
          <rect x="238" y="150" width="134" height="72" fill="#111111" stroke="#292929" strokeWidth="1" />
          <rect x="238" y="240" width="134" height="32" fill="#FFFFFF" />

          {/* Secondary Panel Details */}
          <circle cx="540" cy="185" r="36" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="540" cy="185" r="14" fill="#FFFFFF" />
          <line x1="475" y1="255" x2="605" y2="255" stroke="#A3A3A3" strokeWidth="2" />
          <line x1="495" y1="275" x2="585" y2="275" stroke="#525252" strokeWidth="2" />
        </svg>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
      </div>
    );
  }

  if (svgPattern === 'apex') {
    return (
      <div
        className={`relative overflow-hidden bg-[#0A0A0A] flex items-center justify-center select-none ${className}`}
      >
        <svg
          viewBox="0 0 800 450"
          className="w-full h-full object-cover"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="800" height="450" fill="#060606" />
          {/* Diagonal Carbon Geometry */}
          <path d="M0 380L320 60L640 380H0Z" fill="#101010" stroke="#292929" strokeWidth="1.5" />
          <path d="M220 410L510 80L780 410H220Z" fill="#0B0B0B" stroke="#525252" strokeWidth="1.5" />
          <polygon
            points="400,75 560,335 240,335"
            fill="#111111"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <polygon
            points="400,135 505,305 295,305"
            fill="#050505"
            stroke="#737373"
            strokeWidth="1"
          />
          {/* Crosshair & Precision Telemetry Rings */}
          <circle cx="400" cy="245" r="95" stroke="#292929" strokeWidth="1" />
          <circle cx="400" cy="245" r="42" stroke="#FFFFFF" strokeWidth="1.5" />
          <line x1="400" y1="30" x2="400" y2="420" stroke="#262626" strokeWidth="1" />
          <line x1="120" y1="245" x2="680" y2="245" stroke="#262626" strokeWidth="1" />
          <rect x="394" y="239" width="12" height="12" fill="#FFFFFF" />
        </svg>
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
      </div>
    );
  }

  if (!imageUrl || imgError) {
    return (
      <div
        className={`relative overflow-hidden bg-[#111111] border-b border-[#292929] flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <div className="w-12 h-12 rounded-xl bg-[#000000] border border-[#292929] flex items-center justify-center mb-3">
          {alt.toLowerCase().includes('bgmi') ? (
            <Shield className="w-5 h-5 text-white" />
          ) : alt.toLowerCase().includes('collection') ? (
            <Layers className="w-5 h-5 text-white" />
          ) : (
            <Terminal className="w-5 h-5 text-white" />
          )}
        </div>
        <span className="text-xs font-medium text-[#A3A3A3] tracking-tight">{alt}</span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#0A0A0A] ${className}`}>
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="w-full h-full object-cover grayscale contrast-125 transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent pointer-events-none" />
    </div>
  );
};
