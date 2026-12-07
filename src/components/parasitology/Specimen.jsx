import React from 'react';

/* ------------------------------------------------------------------ */
/*  Schémas de spécimens (SVG) — parasitologie                         */
/*  Clé = id de l'organisme dans parasites.json.                       */
/*  À placer dans : src/components/parasitology/Specimen.jsx           */
/* ------------------------------------------------------------------ */

// Schémas dessinés pour quelques organismes
export const SPECIMENS = {
  'plasmodium-falciparum': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="dlRbcGrad" cx="40%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#8b2635" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#4a121b" stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <circle cx="34" cy="40" r="24" fill="url(#dlRbcGrad)" stroke="#d96b7a" strokeWidth="1.5" />
      <circle cx="34" cy="40" r="14" fill="none" stroke="#d96b7a" strokeOpacity="0.25" strokeWidth="1" />
      <circle cx="27" cy="34" r="6.5" fill="none" stroke="#5fc3c7" strokeWidth="1.8" />
      <circle cx="22" cy="30" r="2.2" fill="#B89A5A" />
      <circle cx="32" cy="30" r="2" fill="#B89A5A" />
      <path d="M 48 16 C 68 22, 70 54, 48 64 C 58 50, 58 30, 48 16 Z" fill="#167C80" fillOpacity="0.75" stroke="#5fc3c7" strokeWidth="1.5" />
      <circle cx="57" cy="40" r="3" fill="#B89A5A" />
    </svg>
  ),
  'entamoeba-histolytica': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M18 38 C14 24, 30 14, 44 20 C56 14, 68 24, 64 38 C68 52, 54 66, 38 62 C22 66, 12 52, 18 38 Z" fill="#167C80" fillOpacity="0.35" stroke="#5fc3c7" strokeWidth="1.6" />
      <circle cx="33" cy="34" r="7" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.5" />
      <circle cx="33" cy="34" r="2" fill="#B89A5A" />
      <circle cx="49" cy="42" r="4.5" fill="#c94a5a" fillOpacity="0.85" />
      <circle cx="43" cy="51" r="4" fill="#c94a5a" fillOpacity="0.7" />
      <circle cx="52" cy="31" r="3.5" fill="#c94a5a" fillOpacity="0.65" />
    </svg>
  ),
  'giardia-intestinalis': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M40 12 C56 12, 62 28, 56 44 C51 56, 44 64, 40 70 C36 64, 29 56, 24 44 C18 28, 24 12, 40 12 Z" fill="#167C80" fillOpacity="0.35" stroke="#5fc3c7" strokeWidth="1.6" />
      <ellipse cx="33" cy="29" rx="4.5" ry="5.5" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.4" />
      <circle cx="33" cy="29" r="1.8" fill="#B89A5A" />
      <ellipse cx="47" cy="29" rx="4.5" ry="5.5" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.4" />
      <circle cx="47" cy="29" r="1.8" fill="#B89A5A" />
      <path d="M35 43 Q40 46 45 43" stroke="#B89A5A" strokeWidth="2" fill="none" />
      <path d="M24 42 Q12 48 10 56" stroke="#5fc3c7" strokeWidth="1.2" fill="none" />
      <path d="M56 42 Q68 48 70 56" stroke="#5fc3c7" strokeWidth="1.2" fill="none" />
      <path d="M37 66 L33 76 M43 66 L47 76" stroke="#5fc3c7" strokeWidth="1.2" />
    </svg>
  ),
  'schistosoma-mansoni': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M28 16 C44 12, 58 24, 58 40 C58 44, 57 47, 56 50 L67 56 L53 56 C48 64, 38 68, 28 64 C16 59, 14 23, 28 16 Z" fill="#B89A5A" fillOpacity="0.22" stroke="#B89A5A" strokeWidth="1.8" />
      <ellipse cx="36" cy="40" rx="13" ry="17" fill="#167C80" fillOpacity="0.4" stroke="#5fc3c7" strokeDasharray="3 2" strokeWidth="1.2" />
      <circle cx="36" cy="36" r="4" fill="#5fc3c7" fillOpacity="0.6" />
    </svg>
  ),
  'echinococcus-granulosus': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <circle cx="40" cy="40" r="27" fill="#167C80" fillOpacity="0.2" stroke="#B89A5A" strokeWidth="2" />
      <circle cx="40" cy="40" r="22" fill="none" stroke="#5fc3c7" strokeDasharray="4 2" strokeWidth="1.2" />
      <circle cx="31" cy="33" r="6" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.3" />
      <circle cx="48" cy="34" r="5" fill="#0B0D0D" stroke="#5fc3c7" strokeWidth="1.3" />
      <circle cx="39" cy="49" r="6.5" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.3" />
      <circle cx="31" cy="33" r="1.5" fill="#B89A5A" />
      <circle cx="48" cy="34" r="1.5" fill="#5fc3c7" />
      <circle cx="39" cy="49" r="1.5" fill="#B89A5A" />
    </svg>
  ),
  'taenia-solium': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M32 68 L30 44 C22 40, 20 26, 28 20 C34 14, 46 14, 52 20 C60 26, 58 40, 50 44 L48 68 Z" fill="#B89A5A" fillOpacity="0.22" stroke="#B89A5A" strokeWidth="1.6" />
      <path d="M32 16 L35 11 L40 15 L45 11 L48 16" stroke="#5fc3c7" strokeWidth="1.6" fill="none" />
      <circle cx="31" cy="30" r="5" fill="#0B0D0D" stroke="#5fc3c7" strokeWidth="1.5" />
      <circle cx="49" cy="30" r="5" fill="#0B0D0D" stroke="#5fc3c7" strokeWidth="1.5" />
      <line x1="31" y1="52" x2="49" y2="52" stroke="#B89A5A" strokeWidth="1.3" />
      <line x1="31" y1="60" x2="49" y2="60" stroke="#B89A5A" strokeWidth="1.3" />
    </svg>
  ),
  'aspergillus-spp': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M40 70 L40 42 L22 22 M40 42 L58 22 M29 30 L16 32 M51 30 L64 32" stroke="#5fc3c7" strokeWidth="3" strokeLinecap="round" fill="none" />
      <line x1="37" y1="56" x2="43" y2="56" stroke="#0B0D0D" strokeWidth="1.5" />
      <line x1="29" y1="32" x2="33" y2="28" stroke="#0B0D0D" strokeWidth="1.5" />
      <line x1="47" y1="28" x2="51" y2="32" stroke="#0B0D0D" strokeWidth="1.5" />
      <circle cx="22" cy="20" r="4" fill="#B89A5A" />
      <circle cx="58" cy="20" r="4" fill="#B89A5A" />
      <circle cx="15" cy="14" r="2" fill="#7fd1a6" />
      <circle cx="22" cy="12" r="2" fill="#7fd1a6" />
      <circle cx="58" cy="12" r="2" fill="#7fd1a6" />
      <circle cx="65" cy="14" r="2" fill="#7fd1a6" />
    </svg>
  ),
  'leishmania-donovani-infantum': (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <circle cx="40" cy="40" r="26" fill="#167C80" fillOpacity="0.22" stroke="#5fc3c7" strokeWidth="1.5" />
      <circle cx="28" cy="30" r="7" fill="#0B0D0D" stroke="#5fc3c7" strokeOpacity="0.5" strokeWidth="1.2" />
      <ellipse cx="46" cy="31" rx="5.5" ry="3.8" fill="#B89A5A" fillOpacity="0.3" stroke="#B89A5A" strokeWidth="1.3" />
      <circle cx="45" cy="31" r="1.4" fill="#F2EFE6" />
      <line x1="48" y1="29.5" x2="48" y2="32.5" stroke="#5fc3c7" strokeWidth="1.5" />
      <ellipse cx="48" cy="46" rx="5.5" ry="3.8" fill="#B89A5A" fillOpacity="0.3" stroke="#B89A5A" strokeWidth="1.3" />
      <circle cx="47" cy="46" r="1.4" fill="#F2EFE6" />
      <line x1="50" y1="44.5" x2="50" y2="47.5" stroke="#5fc3c7" strokeWidth="1.5" />
      <ellipse cx="34" cy="50" rx="5.5" ry="3.8" fill="#B89A5A" fillOpacity="0.3" stroke="#B89A5A" strokeWidth="1.3" />
      <circle cx="33" cy="50" r="1.4" fill="#F2EFE6" />
      <line x1="36" y1="48.5" x2="36" y2="51.5" stroke="#5fc3c7" strokeWidth="1.5" />
    </svg>
  ),
};

// Schémas génériques par catégorie (pour l'Archive : organismes sans dessin dédié)
export const CATEGORY_SPECIMENS = {
  protozoa: (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M18 38 C14 24, 30 14, 44 20 C56 14, 68 24, 64 38 C68 52, 54 66, 38 62 C22 66, 12 52, 18 38 Z" fill="#167C80" fillOpacity="0.3" stroke="#5fc3c7" strokeWidth="1.6" />
      <circle cx="36" cy="38" r="8" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.5" />
      <circle cx="36" cy="38" r="2.2" fill="#B89A5A" />
      <circle cx="52" cy="46" r="3" fill="#5fc3c7" fillOpacity="0.6" />
    </svg>
  ),
  helminth: (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M12 56 C22 28, 32 28, 40 44 C48 60, 58 60, 68 28" stroke="#B89A5A" strokeWidth="7" strokeLinecap="round" fill="none" strokeOpacity="0.85" />
      <path d="M12 56 C22 28, 32 28, 40 44 C48 60, 58 60, 68 28" stroke="#0B0D0D" strokeWidth="1.5" strokeDasharray="2 6" strokeLinecap="round" fill="none" />
      <circle cx="68" cy="28" r="4.5" fill="#5fc3c7" />
    </svg>
  ),
  fungal: (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <path d="M40 70 L40 44 L24 26 M40 44 L56 26 M32 35 L18 36 M48 35 L62 36" stroke="#5fc3c7" strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="24" cy="24" r="4" fill="#B89A5A" />
      <circle cx="56" cy="24" r="4" fill="#B89A5A" />
      <circle cx="17" cy="36" r="3" fill="#7fd1a6" />
      <circle cx="63" cy="36" r="3" fill="#7fd1a6" />
    </svg>
  ),
  entomology: (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <ellipse cx="40" cy="44" rx="9" ry="16" fill="#167C80" fillOpacity="0.4" stroke="#5fc3c7" strokeWidth="1.6" />
      <circle cx="40" cy="24" r="6" fill="#0B0D0D" stroke="#B89A5A" strokeWidth="1.5" />
      <path d="M31 38 L14 32 M31 46 L12 48 M31 54 L16 64 M49 38 L66 32 M49 46 L68 48 M49 54 L64 64" stroke="#B89A5A" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M36 19 L30 10 M44 19 L50 10" stroke="#5fc3c7" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  overview: (
    <svg viewBox="0 0 80 80" className="h-full w-full" aria-hidden="true">
      <circle cx="40" cy="40" r="22" fill="none" stroke="#B89A5A" strokeWidth="2" />
      <circle cx="40" cy="40" r="8" fill="#167C80" fillOpacity="0.5" stroke="#5fc3c7" strokeWidth="1.5" />
      <path d="M40 10 L40 18 M40 62 L40 70 M10 40 L18 40 M62 40 L70 40" stroke="#5fc3c7" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
};

const Specimen = ({ organism, size = 'md' }) => {
  const dims = size === 'lg' ? 'h-24 w-24' : size === 'sm' ? 'h-10 w-10' : 'h-14 w-14';
  const art = SPECIMENS[organism.id] || CATEGORY_SPECIMENS[organism.category] || CATEGORY_SPECIMENS.overview;
  return (
    <div
      className={`${dims} relative flex shrink-0 items-center justify-center rounded-2xl border border-[#B89A5A]/40 bg-gradient-to-br from-[#0B0D0D] to-[#162231] p-1.5 shadow-inner`}
    >
      {art}
    </div>
  );
};

export default Specimen;