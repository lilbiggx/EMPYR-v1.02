import React, { memo } from "react";
export interface MapPinGlyphProps {
  glyphId?: string | null;
  FallbackIcon?: React.ComponentType<{className?: string; style?: React.CSSProperties; strokeWidth?: number; fill?: string; fillOpacity?: number;}>;
  accent?: string;
  size?: number;
  className?: string;
}
export const MapPinGlyph = memo(function MapPinGlyph({glyphId, FallbackIcon, accent = "#F59E0B", size = 16, className = "",}: MapPinGlyphProps) {
  const commonProps = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    className: `shrink-0 ${className}`,
    style: {filter: `drop-shadow(0 0 6px ${accent}70) drop-shadow(0 1.5px 2px rgba(0,0,0,0.75))`,},
    "aria-hidden": true as const,
  };
  switch (glyphId) {
    case "statement":
    case "bank":
      return (
        <svg {...commonProps}>
          <path d="M3 9.5L12 3.8L21 9.5H3Z" fill="#FDE047" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <rect x="4.5" y="10" width="2.4" height="7.5" rx="0.7" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.2" />
          <rect x="8.8" y="10" width="2.4" height="7.5" rx="0.7" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.2" />
          <rect x="13" y="10" width="2.4" height="7.5" rx="0.7" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.2" />
          <rect x="17.1" y="10" width="2.4" height="7.5" rx="0.7" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.2" />
          <rect x="2.8" y="17.6" width="18.4" height="3" rx="1.1" fill="currentColor" fillOpacity="0.68" stroke="#FEF9C3" strokeWidth="1.2" />
          <circle cx="12" cy="7" r="1.25" fill="#FEF9C3" />
        </svg>
      );
    case "heat":
      return (
        <svg {...commonProps}>
          <path d="M6.8 17.2V12.2C6.8 9.3 9.1 7 12 7C14.9 7 17.2 9.3 17.2 12.2V17.2" fill="#FB7185" fillOpacity="0.52" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M12 7V17.2" stroke="#38BDF8" strokeWidth="2.4" strokeOpacity="0.85" />
          <rect x="4.2" y="17.2" width="15.6" height="3.2" rx="1.2" fill="currentColor" fillOpacity="0.72" stroke="#E2E8F0" strokeWidth="1.2" />
          <path d="M12 2.6V4.8M5 5.4L6.6 7M19 5.4L17.4 7M2.6 11.4H4.6M19.4 11.4H21.4" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
          <path d="M9.6 12C9.6 10.6 10.6 9.6 12 9.6" stroke="#FFFBEB" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "medical":
    case "clinic":
      return (
        <svg {...commonProps}>
          <path d="M12 20.8C12 20.8 4 15.7 4 9.5C4 6.6 6.3 4.5 9 4.5C10.6 4.5 11.5 5.4 12 6.4C12.5 5.4 13.4 4.5 15 4.5C17.7 4.5 20 6.6 20 9.5C20 15.7 12 20.8 12 20.8Z" fill="currentColor" fillOpacity="0.44" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <rect x="10.6" y="8.4" width="2.8" height="7.2" rx="0.9" fill="#FFF1F2" />
          <rect x="8.4" y="10.6" width="7.2" height="2.8" rx="0.9" fill="#FFF1F2" />
        </svg>
      );
    case "church":
      return (
        <svg {...commonProps}>
          <path d="M12 2.6V7.2M9.8 4.8H14.2" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M6 11.8L12 7L18 11.8V20.4H6V11.8Z" fill="currentColor" fillOpacity="0.4" stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round" />
          <path d="M3.2 15.2L6 13.2V20.4H3.2V15.2ZM20.8 15.2L18 13.2V20.4H20.8V15.2Z" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M10 20.4V15.8C10 14.7 10.9 13.8 12 13.8C13.1 13.8 14 14.7 14 15.8V20.4" fill="#FEF08A" fillOpacity="0.85" />
        </svg>
      );
    case "farm":
      return (
        <svg {...commonProps}>
          <path d="M12 19.6V10.6" stroke="#86EFAC" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 13.6C12 8.8 15.5 5.6 20 5.6C20 10.4 16.8 13.9 12 13.6Z" fill="#22C55E" fillOpacity="0.6" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 11.8C12 7.8 9 5 4.6 5C4.6 9.2 7.5 12.1 12 11.8Z" fill="#4ADE80" fillOpacity="0.48" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6.2 20.2C8 18.8 10 18.2 12 18.2C14 18.2 16 18.8 17.8 20.2" stroke="#D9F99D" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "mining":
      return (
        <svg {...commonProps}>
          <path d="M4.6 19.4L14.6 9.4" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M8.2 5C12.2 4.3 16.4 6.2 19.2 9.8C17.6 11.5 15.4 11.8 14 10.2C12.4 8.6 10.6 7.3 8.2 5Z" fill="#CBD5E1" fillOpacity="0.72" stroke="#F8FAFC" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="15,15.4 18.6,14.2 20.8,17.2 18.6,20.2 14.8,19" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      );
    case "methlab":
      return (
        <svg {...commonProps}>
          <path d="M9.4 3.4H14.6M10.4 3.4V8.8L5.2 17.8C4.5 19 5.4 20.6 6.8 20.6H17.2C18.6 20.6 19.5 19 18.8 17.8L13.6 8.8V3.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M7.3 14.2H16.7L18.4 17.7C18.9 18.8 18.1 20 16.9 20H7.1C5.9 20 5.1 18.8 5.6 17.7L7.3 14.2Z" fill="#38BDF8" fillOpacity="0.68" />
          <circle cx="10.2" cy="17.2" r="1.2" fill="#E0F2FE" />
          <circle cx="14.1" cy="16.1" r="0.95" fill="#E0F2FE" />
          <circle cx="12" cy="11.5" r="0.85" fill="#BAE6FD" />
        </svg>
      );
    case "workshop":
      return (
        <svg {...commonProps}>
          <path d="M14.6 4.8L19.2 9.4L16.2 12.4L11.6 7.8L14.6 4.8Z" fill="#F59E0B" fillOpacity="0.65" stroke="#FEF3C7" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M13.2 9.6L4.8 18C4.2 18.6 4.2 19.6 4.8 20.2C5.4 20.8 6.4 20.8 7 20.2L15.4 11.8" fill="currentColor" fillOpacity="0.38" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 6.2L8.4 8.6M17.4 15.6L19.8 18" stroke="#FDE047" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case "cyberfraud":
      return (
        <svg {...commonProps}>
          <rect x="4.2" y="4.8" width="15.6" height="11" rx="2" fill="#0EA5E9" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.9" />
          <path d="M2.6 18.4H21.4" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M12.8 7.2L10.1 10.9H12.4L11.2 14L14.4 10.1H12L12.8 7.2Z" fill="#67E8F9" stroke="#ECFEFF" strokeWidth="0.6" strokeLinejoin="round" />
        </svg>
      );
    case "streaming":
      return (
        <svg {...commonProps}>
          <rect x="3.4" y="6.4" width="17.2" height="12.8" rx="2.6" fill="currentColor" fillOpacity="0.36" stroke="currentColor" strokeWidth="1.9" />
          <path d="M8.4 3.4L12 6.4L15.6 3.4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="10.2,9.8 15.8,12.8 10.2,15.8" fill="#ECFDF5" />
          <circle cx="17.6" cy="9.2" r="1.2" fill="#FB7185" />
        </svg>
      );
    case "musicstudio":
      return (
        <svg {...commonProps}>
          <path d="M9.4 17V6.6L18.6 4.6V15" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9.4 10L18.6 8" stroke="#FDE047" strokeWidth="1.9" />
          <circle cx="7" cy="17.4" r="2.8" fill="#F472B6" fillOpacity="0.72" stroke="#FCE7F3" strokeWidth="1.5" />
          <circle cx="16.2" cy="15.4" r="2.8" fill="#F472B6" fillOpacity="0.72" stroke="#FCE7F3" strokeWidth="1.5" />
        </svg>
      );
    case "xstudio":
      return (
        <svg {...commonProps}>
          <rect x="3.6" y="5.8" width="16.8" height="12.8" rx="2.2" fill="#E11D48" fillOpacity="0.36" stroke="currentColor" strokeWidth="1.9" />
          <path d="M3.6 10H20.4M8 5.8L10 10M13.6 5.8L15.6 10" stroke="currentColor" strokeWidth="1.8" />
          <polygon points="10.4,12 15.2,14.4 10.4,16.8" fill="#FFE4E6" />
        </svg>
      );
    case "mansion":
      return (
        <svg {...commonProps}>
          <path d="M3.8 9.8L7.4 12.2L12 4.8L16.6 12.2L20.2 9.8L18.6 19.2H5.4L3.8 9.8Z" fill="#F59E0B" fillOpacity="0.52" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="12" cy="3.8" r="1.35" fill="#FEF08A" />
          <path d="M7.8 16.2H16.2" stroke="#FEF9C3" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "market":
      return (
        <svg {...commonProps}>
          <path d="M3.8 9.4L5.5 4.8H18.5L20.2 9.4C20.2 11 18.9 12 17.4 12C16.1 12 15 11.1 14.7 10C14.4 11.1 13.4 12 12 12C10.6 12 9.6 11.1 9.3 10C9 11.1 7.9 12 6.6 12C5.1 12 3.8 11 3.8 9.4Z" fill="#F59E0B" fillOpacity="0.6" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M5.4 12V19.4H18.6V12" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round" />
          <rect x="9.4" y="14.2" width="5.2" height="5.2" rx="0.8" fill="#FEF08A" fillOpacity="0.82" />
        </svg>
      );
    case "luxury":
      return (
        <svg {...commonProps}>
          <polygon points="12,3.2 20,9.8 12,20.8 4,9.8" fill="#38BDF8" fillOpacity="0.48" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M4 9.8H20M8.4 9.8L12 20.8L15.6 9.8L12 3.2L8.4 9.8Z" stroke="#E0F2FE" strokeWidth="1.35" strokeLinejoin="round" />
        </svg>
      );
    case "betting":
      return (
        <svg {...commonProps}>
          <rect x="4" y="4.6" width="16" height="14.8" rx="3.2" fill="#8B5CF6" fillOpacity="0.46" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="8.5" cy="8.9" r="1.45" fill="#FEF08A" />
          <circle cx="15.5" cy="8.9" r="1.45" fill="#FEF08A" />
          <circle cx="12" cy="12" r="1.45" fill="#FEF08A" />
          <circle cx="8.5" cy="15.1" r="1.45" fill="#FEF08A" />
          <circle cx="15.5" cy="15.1" r="1.45" fill="#FEF08A" />
        </svg>
      );
    case "shop":
      return (
        <svg {...commonProps}>
          <path d="M5.2 8.4H18.8L17.6 19.6H6.4L5.2 8.4Z" fill="#EC4899" fillOpacity="0.48" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M8.6 8.4V6.4C8.6 4.6 10.1 3.4 12 3.4C13.9 3.4 15.4 4.6 15.4 6.4V8.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="13.8" r="1.9" fill="#FEF08A" />
        </svg>
      );
    case "commodities":
      return (
        <svg {...commonProps}>
          <path d="M3.8 17.4L9.4 11.8L13 15L19.8 7.2" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.2 7.2H19.8V11.8" stroke="#D1FAE5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M3.8 20H20.2" stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case "robbery":
    case "assassins":
      return (
        <svg {...commonProps}>
          <path d="M5.2 18.8L18.8 5.2M18.8 18.8L5.2 5.2" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M14.4 5.2H18.8V9.6M9.6 5.2H5.2V9.6" stroke="#FECACA" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.7" fill="#EF4444" fillOpacity="0.72" stroke="#FEE2E2" strokeWidth="1.35" />
        </svg>
      );
    case "vault":
      return (
        <svg {...commonProps}>
          <rect x="3.8" y="4.2" width="16.4" height="15.6" rx="2.6" fill="#0284C7" fillOpacity="0.4" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="12" cy="12" r="4.2" fill="#0F172A" fillOpacity="0.7" stroke="#BAE6FD" strokeWidth="1.8" />
          <path d="M12 9.4V14.6M9.4 12H14.6" stroke="#FDE047" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="12" cy="12" r="1.2" fill="#FEF08A" />
        </svg>
      );
    case "hustle_plots":
      return (
        <svg {...commonProps}>
          <rect x="3.5" y="9" width="7.2" height="11" rx="1.2" fill="#3B82F6" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.8" />
          <rect x="11.2" y="4" width="9.3" height="16" rx="1.2" fill="#60A5FA" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.8" />
          <rect x="13.6" y="7" width="1.8" height="2" rx="0.4" fill="#FEF08A" />
          <rect x="16.8" y="7" width="1.8" height="2" rx="0.4" fill="#FEF08A" />
          <rect x="13.6" y="11" width="1.8" height="2" rx="0.4" fill="#FEF08A" />
          <rect x="16.8" y="11" width="1.8" height="2" rx="0.4" fill="#FEF08A" />
          <rect x="5.8" y="12" width="2.4" height="2.4" rx="0.4" fill="#BFDBFE" />
        </svg>
      );
    case "crew":
    case "mercs":
      return (
        <svg {...commonProps}>
          <circle cx="9.2" cy="8.2" r="3.2" fill="#34D399" fillOpacity="0.52" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3.6 19.2C3.6 15.8 6.1 13.6 9.2 13.6C12.3 13.6 14.8 15.8 14.8 19.2" fill="#10B981" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" />
          <circle cx="16.4" cy="9.2" r="2.4" fill="#A7F3D0" fillOpacity="0.65" stroke="currentColor" strokeWidth="1.6" />
          <path d="M15.4 14.2C18 14.4 20.2 16.2 20.4 19" stroke="#A7F3D0" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "heists":
    case "heist_target":
    case "heist_story":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="7.5" fill="#EC4899" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.95" />
          <circle cx="12" cy="12" r="2.7" fill="#FEF08A" />
          <path d="M12 2.6V6M12 18V21.4M2.6 12H6M18 12H21.4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "rivals":
    case "rivalevents":
      return (
        <svg {...commonProps}>
          <path d="M12 3.2L19.4 6.2V11.8C19.4 16.2 16.2 19.4 12 21C7.8 19.4 4.6 16.2 4.6 11.8V6.2L12 3.2Z" fill="currentColor" fillOpacity="0.4" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M9 9L15 15M15 9L9 15" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case "areadon":
      return (
        <svg {...commonProps}>
          <path d="M5.5 11.2C5.5 7.2 8.4 4.2 12 4.2C15.6 4.2 18.5 7.2 18.5 11.2C18.5 13.6 17.3 15.5 15.8 16.6V19.2H8.2V16.6C6.7 15.5 5.5 13.6 5.5 11.2Z" fill="#A855F7" fillOpacity="0.44" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <circle cx="9.6" cy="11.2" r="1.4" fill="#FEF08A" />
          <circle cx="14.4" cy="11.2" r="1.4" fill="#FEF08A" />
          <path d="M10.2 16.4V19M13.8 16.4V19" stroke="#F3E8FF" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case "bigman":
      return (
        <svg {...commonProps}>
          <path d="M3.5 12L7.8 7.8L11.2 10.6L16.2 7.8L20.5 12L16.8 16.4L12 18.5L7.2 16.4L3.5 12Z" fill="#FACC15" fillOpacity="0.42" stroke="currentColor" strokeWidth="1.85" strokeLinejoin="round" />
          <path d="M8.4 13.2L11.2 15.4L15.8 11.2" stroke="#FEF9C3" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "girlfriend":
      return (
        <svg {...commonProps}>
          <path d="M12 20.6C12 20.6 4 15.4 4 9.4C4 6.5 6.3 4.4 9 4.4C10.6 4.4 11.5 5.3 12 6.3C12.5 5.3 13.4 4.4 15 4.4C17.7 4.4 20 6.5 20 9.4C20 15.4 12 20.6 12 20.6Z" fill="#F472B6" fillOpacity="0.58" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M8 8.4C8.4 7.4 9.2 6.8 10.2 6.8" stroke="#FCE7F3" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "skills":
      return (<svg {...commonProps}> <path d="M13.6 2.8L5.2 13.2H11.4L10.4 21.2L18.8 10.8H12.6L13.6 2.8Z" fill="#FACC15" fillOpacity="0.62" stroke="#FEF9C3" strokeWidth="1.75" strokeLinejoin="round" /> </svg>);
    case "mastery":
    case "rankbadges":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="9.4" r="5.4" fill="currentColor" fillOpacity="0.42" stroke="currentColor" strokeWidth="1.9" />
          <polygon points="12,6.2 13.1,8.5 15.6,8.8 13.8,10.5 14.2,13 12,11.8 9.8,13 10.2,10.5 8.4,8.8 10.9,8.5" fill="#FEF08A" />
          <path d="M8.8 14.2L7.4 20.6L12 18.4L16.6 20.6L15.2 14.2" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "stats":
      return (
        <svg {...commonProps}>
          <rect x="4" y="12.8" width="4.2" height="7.4" rx="1" fill="#38BDF8" fillOpacity="0.7" stroke="currentColor" strokeWidth="1.4" />
          <rect x="9.9" y="8.4" width="4.2" height="11.8" rx="1" fill="#FACC15" fillOpacity="0.75" stroke="currentColor" strokeWidth="1.4" />
          <rect x="15.8" y="4.2" width="4.2" height="16" rx="1" fill="#34D399" fillOpacity="0.8" stroke="currentColor" strokeWidth="1.4" />
        </svg>
      );
    case "leaderboard":
      return (
        <svg {...commonProps}>
          <path d="M7 4.4H17V10.2C17 13 14.8 15.2 12 15.2C9.2 15.2 7 13 7 10.2V4.4Z" fill="#FACC15" fillOpacity="0.58" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M7 6.4H4.2C4.2 9.4 5.2 11 7 11.4M17 6.4H19.8C19.8 9.4 18.8 11 17 11.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12 15.2V19M8.4 19.4H15.6" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case "prestige":
      return (
        <svg {...commonProps}>
          <path d="M3.8 17.6L5.2 7.6L9.4 11.4L12 5.4L14.6 11.4L18.8 7.6L20.2 17.6H3.8Z" fill="#F472B6" fillOpacity="0.55" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M5.5 20H18.5" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="12" cy="14" r="1.4" fill="#FEF9C3" />
        </svg>
      );
    case "daily":
      return (
        <svg {...commonProps}>
          <rect x="4" y="9.4" width="16" height="11" rx="2" fill="#FACC15" fillOpacity="0.46" stroke="currentColor" strokeWidth="1.9" />
          <rect x="3" y="6.2" width="18" height="3.6" rx="1" fill="#F59E0B" fillOpacity="0.6" stroke="currentColor" strokeWidth="1.7" />
          <path d="M12 6.2V20.4" stroke="#FEF9C3" strokeWidth="2.1" />
          <path d="M12 6.2C10.2 3.2 7.2 3.4 7.6 5.6C8 6.4 10 6.2 12 6.2ZM12 6.2C13.8 3.2 16.8 3.4 16.4 5.6C16 6.4 14 6.2 12 6.2Z" stroke="#FEF08A" strokeWidth="1.7" strokeLinejoin="round" />
        </svg>
      );
    case "settings":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="3.4" fill="#38BDF8" fillOpacity="0.58" stroke="#E0F2FE" strokeWidth="1.8" />
          <path d="M12 3.2V5.6M12 18.4V20.8M3.2 12H5.6M18.4 12H20.8M5.8 5.8L7.5 7.5M16.5 16.5L18.2 18.2M18.2 5.8L16.5 7.5M7.5 16.5L5.8 18.2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="6.8" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.65" />
        </svg>
      );
    case "encyclopedia":
      return (
        <svg {...commonProps}>
          <path d="M4.2 5.2C6.8 4.4 9.6 4.8 12 6.4C14.4 4.8 17.2 4.4 19.8 5.2V18.6C17.2 17.8 14.4 18.2 12 19.6C9.6 18.2 6.8 17.8 4.2 18.6V5.2Z" fill="#FB7185" fillOpacity="0.38" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M12 6.4V19.6" stroke="#FFE4E6" strokeWidth="1.8" />
        </svg>
      );
    case "locker":
    case "inventory":
      return (
        <svg {...commonProps}>
          <rect x="4.5" y="7" width="15" height="13.2" rx="2.4" fill="currentColor" fillOpacity="0.38" stroke="currentColor" strokeWidth="1.9" />
          <path d="M8.8 7V5.4C8.8 4.1 9.9 3.2 11.2 3.2H12.8C14.1 3.2 15.2 4.1 15.2 5.4V7" stroke="currentColor" strokeWidth="1.9" />
          <path d="M8 12.6H16" stroke="#FEF9C3" strokeWidth="2" strokeLinecap="round" />
          <rect x="10.6" y="11" width="2.8" height="3.6" rx="0.7" fill="#FEF08A" />
        </svg>
      );
    case "season":
    case "pass":
      return (
        <svg {...commonProps}>
          <path d="M4 7.5H20V10.4C18.8 10.4 18 11.2 18 12.2C18 13.2 18.8 14 20 14V16.8H4V14C5.2 14 6 13.2 6 12.2C6 11.2 5.2 10.4 4 10.4V7.5Z" fill="#C084FC" fillOpacity="0.46" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <polygon points="12,9.2 12.9,11.1 15,11.4 13.5,12.8 13.9,14.8 12,13.8 10.1,14.8 10.5,12.8 9,11.4 11.1,11.1" fill="#FEF08A" />
        </svg>
      );
    case "blackmail":
      return (
        <svg {...commonProps}>
          <path d="M6 3.8H14.5L18.5 7.8V20.2H6V3.8Z" fill="#38BDF8" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M12 10.2V14" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="16.8" r="1.2" fill="#FB7185" />
        </svg>
      );
    case "open_plot":
      return (
        <svg {...commonProps}>
          <path d="M4.8 8.4V5.2H8M16 5.2H19.2V8.4M4.8 15.6V18.8H8M16 18.8H19.2V15.6" stroke="currentColor" strokeOpacity="0.75" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12 7.2V16.8M7.2 12H16.8" stroke="#FEF08A" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case "locked_plot":
    case "heist_locked":
      return (
        <svg {...commonProps}>
          <rect x="5.4" y="10.4" width="13.2" height="9.8" rx="2.4" fill="currentColor" fillOpacity="0.38" stroke="currentColor" strokeWidth="1.9" />
          <path d="M8.4 10.4V7.6C8.4 5.6 10 4 12 4C14 4 15.6 5.6 15.6 7.6V10.4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="12" cy="15" r="1.45" fill="#FEF9C3" />
        </svg>
      );
    case "heist_ready":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="8.4" fill="#10B981" fillOpacity="0.48" stroke="currentColor" strokeWidth="2" />
          <path d="M8 12.2L10.8 15L16.2 9.4" stroke="#ECFDF5" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "heist_running":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12.4" r="7.6" fill="#0EA5E9" fillOpacity="0.38" stroke="currentColor" strokeWidth="1.9" />
          <path d="M12 8.4V12.6L15.2 14.5" stroke="#E0F2FE" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9.4 3.4H14.6" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case "heist_high":
      return (
        <svg {...commonProps}>
          <polygon points="12,3.2 20,9.8 12,20.8 4,9.8" fill="#F59E0B" fillOpacity="0.52" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" />
          <path d="M4 9.8H20M8.8 9.8L12 20.8L15.2 9.8" stroke="#FFFBEB" strokeWidth="1.4" strokeOpacity="0.9" />
        </svg>
      );
    case "heist_cooldown":
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="7.8" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.9" />
          <path d="M12 7.4V12.2L15.2 14" stroke="#E4E4E7" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      if (FallbackIcon) {
        return (
          <FallbackIcon
            className={`shrink-0 ${className}`}
            style={{width: size, height: size, filter: `drop-shadow(0 0 6px ${accent}70) drop-shadow(0 1.5px 2px rgba(0,0,0,0.75))`,}}
            strokeWidth={2.25}
            fill={accent}
            fillOpacity={0.28}
          />
        );
      }
      return null;
  }
});
export interface PopIconBadgeProps {
  glyphId?: string | null;
  FallbackIcon?: MapPinGlyphProps["FallbackIcon"];
  accent?: string;
  size?: number;
  boxClassName?: string;
  locked?: boolean;
}
export const PopIconBadge = memo(function PopIconBadge({glyphId, FallbackIcon, accent = "#60A5FA", size = 24, boxClassName = "h-10 w-10 rounded-[13px]", locked = false,}: PopIconBadgeProps) {
  return (
    <div
      className={`relative flex shrink-0 items-center justify-center transition-transform duration-150 group-hover:scale-105 ${boxClassName}`}
      style={
        locked
          ? {background: "linear-gradient(145deg, rgba(39,42,50,0.65), rgba(18,20,26,0.92))", border: "1px solid rgba(255,255,255,0.08)", color: "#71717A",}
          : {
              background: `radial-gradient(circle at 30% 22%, ${accent}38 0%, ${accent}14 58%, rgba(16,19,26,0.92) 100%)`,
              border: `1px solid ${accent}52`,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.16), 0 0 16px ${accent}30`,
              color: accent,
            }
      }
    >
      <MapPinGlyph glyphId={locked ? "locked_plot" : glyphId} FallbackIcon={FallbackIcon} accent={locked ? "#71717A" : accent} size={size} />
    </div>
  );
});
export interface WorldPinAnchorProps {
  accent: string;
  isSelected?: boolean;
  isReady?: boolean;
  isMuted?: boolean;
}
export const WorldPinAnchor = memo(function WorldPinAnchor({accent, isSelected = false, isReady = false, isMuted = false,}: WorldPinAnchorProps) {
  const strokeCol = isSelected ? "#FACC15" : isMuted ? "rgba(113,113,122,0.75)" : accent;
  return (
    <svg width="10" height="5" viewBox="0 0 10 5" className="-mt-[1px] shrink-0 overflow-visible pointer-events-none" aria-hidden="true" >
      <path d="M1.2 0.2L5 4.4L8.8 0.2" fill="rgba(11, 15, 23, 0.82)" stroke={strokeCol} strokeOpacity={isSelected || isReady ? 0.92 : 0.72} strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
});
export interface WorldAreaPinProps {
  glyphId?: string | null;
  FallbackIcon?: MapPinGlyphProps["FallbackIcon"];
  borderColor: string;
  accentColor?: string;
  glowColor?: string;
  dashed?: boolean;
  isReady?: boolean;
  isSelected?: boolean;
  isMuted?: boolean;
  microTag?: string | null;
  microTagColor?: string;
  progressPct?: number | null;
  progressColor?: string;
  title?: string;
  onClick?: () => void;
}
export const WorldAreaPin = memo(function WorldAreaPin({
  glyphId,
  FallbackIcon,
  borderColor,
  accentColor,
  glowColor = "#22C55E",
  dashed = false,
  isReady = false,
  isSelected = false,
  isMuted = false,
  microTag = null,
  microTagColor,
  progressPct = null,
  progressColor,
  title,
  onClick,
}: WorldAreaPinProps) {
  const iconCol = isSelected ? "#FEF08A" : accentColor || borderColor;
  const effectiveBorder = isSelected ? "#FACC15" : borderColor;
  const tagCol = microTagColor || iconCol;
  const barCol = progressColor || iconCol;
  return (
    <button
      type="button"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {e.stopPropagation(); onClick?.();}}
      title={title}
      aria-label={title || "Interact"}
      className="group pointer-events-auto flex flex-col items-center bg-transparent border-0 outline-none select-none cursor-pointer"
    >
      <div className="relative flex items-center justify-center">
        {!isMuted && (
          <span
            aria-hidden="true"
            className={`${isReady || isSelected ? "map-pin-ready-ring" : "map-pin-active-ring"} pointer-events-none absolute -inset-[3.5px] rounded-[13px] border-[1.5px]`}
            style={{borderColor: isSelected ? "#FACC15" : isReady ? glowColor : borderColor, boxShadow: `0 0 8px ${isSelected ? "#FACC15" : isReady ? glowColor : borderColor}55`,}}
          />
        )}
        {isReady && (
          <span
            aria-hidden="true"
            className="map-pin-ready-glow pointer-events-none absolute -inset-[5px] rounded-[15px]"
            style={{background: `radial-gradient(circle, ${glowColor}70 0%, ${glowColor}22 54%, transparent 74%)`,}}
          />
        )}
        <div
          className={`comic-dark relative flex h-[34px] w-[34px] items-center justify-center rounded-[11px] border transition-transform duration-150 ease-out ${
            isSelected ? "scale-105" : "group-hover:scale-110 group-active:scale-95"
          } ${isMuted ? "opacity-75" : ""}`}
          style={{
            background: dashed ? "linear-gradient(180deg, rgba(32, 36, 44, 0.78) 0%, rgba(12, 15, 22, 0.86) 100%)" : `linear-gradient(180deg, ${borderColor}2C 0%, rgba(11, 15, 23, 0.86) 100%)`,
            borderWidth: "1.5px",
            borderColor: isSelected ? "#FACC15" : `${effectiveBorder}CC`,
            borderStyle: dashed && !isSelected ? "dashed" : "solid",
            color: iconCol,
            filter: isMuted
              ? undefined
              : `drop-shadow(0 0 ${isSelected || isReady ? 8 : 5}px ${isSelected ? "#FACC15" : isReady ? glowColor : borderColor}${isSelected || isReady ? "75" : "4D"}) drop-shadow(0 3px 6px rgba(0,0,0,0.5))`,
            boxShadow: isSelected
              ? "inset 0 1px 0 rgba(255,255,255,0.22), 0 0 16px rgba(250,204,21,0.52), 0 4px 12px rgba(0,0,0,0.52)"
              : isReady ? `inset 0 1px 0 rgba(255,255,255,0.18), 0 0 15px ${glowColor}5C, 0 4px 12px rgba(0,0,0,0.50)` : `inset 0 1px 0 rgba(255,255,255,0.14), 0 0 12px ${borderColor}34, 0 4px 11px rgba(0,0,0,0.46)`,
          }}
        >
          {isReady && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-[2.5px] -right-[2.5px] h-[7px] w-[7px] rounded-full border border-[#0B0F17]"
              style={{backgroundColor: glowColor, boxShadow: `0 0 7px ${glowColor}`,}}
            />
          )}
          <MapPinGlyph glyphId={glyphId} FallbackIcon={FallbackIcon} accent={iconCol} size={progressPct != null ? 15 : 17} className={progressPct != null ? "-mt-[2px]" : ""} />
          {progressPct != null && (
            <span className="pointer-events-none absolute inset-x-[4.5px] bottom-[3px] h-[2.5px] overflow-hidden rounded-full bg-black/65">
              <span className="block h-full rounded-full transition-all duration-300" style={{width: `${Math.min(100, Math.max(4, progressPct))}%`, backgroundColor: barCol,}} />
            </span>
          )}
          {microTag && (
            <span
              className="absolute -bottom-[6px] -right-[7px] max-w-[46px] truncate rounded-[5px] border bg-[#0B0F17]/90 px-[4px] py-[1px] font-mono text-[8px] font-black leading-none tracking-tight tabular-nums shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
              style={{borderColor: isMuted ? "#52525B" : `${borderColor}B8`, color: isMuted ? "#A1A1AA" : tagCol,}}
            >
              {microTag}
            </span>
          )}
        </div>
      </div>
      <WorldPinAnchor accent={borderColor} isSelected={isSelected} isReady={isReady} isMuted={isMuted} />
    </button>
  );
});
