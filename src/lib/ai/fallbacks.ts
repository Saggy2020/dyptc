import { OCCUPATIONS_SEED } from '@/data/seed';
import type { LanguageCode } from '@/types/domain';

const TRADE_KEYWORDS: Array<{ slug: string; keywords: string[]; skills: string[] }> = [
  {
    slug: 'electrician',
    keywords: ['electrician', 'wiring', 'bijli', 'light', 'mcb', 'inverter', 'fan', 'switch', 'इलेक्ट्रीशियन', 'इलेक्ट्रिशियन', 'वीज'],
    skills: ['Concealed Wiring', 'MCB & DB Panel', 'Inverter Setup'],
  },
  {
    slug: 'plumber',
    keywords: ['plumber', 'pipe', 'tap', 'nal', 'leak', 'bathroom', 'geyser', 'tank', 'प्लंबर', 'नल', 'नळ', 'पाणी'],
    skills: ['CPVC & UPVC Fitting', 'Leak Detection', 'Bathroom Fitting'],
  },
  {
    slug: 'mason',
    keywords: ['mason', 'rajmistri', 'gavandi', 'brick', 'plaster', 'wall', 'cement', 'rcc', 'राजमिस्त्री', 'गवंडी', 'बांधकाम'],
    skills: ['Brick Masonry', 'Plastering', 'Waterproof Plaster'],
  },
  {
    slug: 'carpenter',
    keywords: ['carpenter', 'wood', 'sutar', 'badhai', 'door', 'kitchen', 'wardrobe', 'plywood', 'बढ़ई', 'सुतार', 'लाकूड'],
    skills: ['Modular Kitchen', 'Door Fitting', 'Wardrobe Sliding'],
  },
  {
    slug: 'painter',
    keywords: ['painter', 'paint', 'putty', 'polish', 'rang', 'texture', 'पेंटर', 'रंगकाम', 'पुट्टी'],
    skills: ['Interior Emulsion', 'Putty & Primer', 'Texture Wall'],
  },
  {
    slug: 'welder',
    keywords: ['welder', 'weld', 'grill', 'gate', 'railing', 'shutter', 'shed', 'iron', 'वेल्डर', 'लोखंड'],
    skills: ['MS Safety Grill', 'SS Railing', 'Gate Fabrication'],
  },
  {
    slug: 'furniture-craftsman',
    keywords: ['furniture', 'sofa', 'bed', 'teak', 'mandir', 'table', 'फर्नीचर', 'फर्निचर'],
    skills: ['Teak Wood Craft', 'Custom Beds & Tables', 'Veneer Polish'],
  },
  {
    slug: 'tile-marble-setter',
    keywords: ['tile', 'marble', 'granite', 'flooring', 'टाइल', 'मार्बल', 'टाईल्स'],
    skills: ['Vitrified Flooring', 'Granite Platform', 'Epoxy Grouting'],
  },
  {
    slug: 'waterproofing-specialist',
    keywords: ['waterproof', 'seepage', 'damp', 'leakage', 'terrace', 'वॉटरप्रूफिंग', 'गळती'],
    skills: ['Terrace Waterproofing', 'PU Coating', 'Crack Injection'],
  },
  {
    slug: 'ac-appliance-tech',
    keywords: ['ac', 'fridge', 'cooling', 'split', 'appliance', 'washing'],
    skills: ['Split AC Install', 'Gas Refill', 'PCB Diagnostics'],
  },
  {
    slug: 'pop-false-ceiling',
    keywords: ['pop', 'ceiling', 'gypsum', 'false ceiling', 'सीलिंग'],
    skills: ['Gypsum False Ceiling', 'Cove Lighting', 'POP Punning'],
  },
  {
    slug: 'construction-labourer',
    keywords: ['helper', 'labour', 'mazdoor', 'madatnis', 'curing', 'मज़दूर', 'मदतनीस'],
    skills: ['Curing & Mixing', 'Material Handling', 'Site Prep'],
  },
];

const KNOWN_CITIES = ['Pune', 'Mumbai', 'Nashik', 'Delhi', 'Bengaluru', 'Nagpur', 'Jaipur', 'Gurugram'];
const KNOWN_AREAS = [
  'Kothrud',
  'Wakad',
  'Baner',
  'Hadapsar',
  'Shivajinagar',
  'Pimpri-Chinchwad',
  'Viman Nagar',
  'Katraj',
  'Andheri',
  'Thane',
  'Dadar',
  'Powai',
  'Borivali',
  'Dwarka',
  'Rohini',
  'Noida',
  'Indiranagar',
  'Whitefield',
  'Koramangala',
  'Panchavati',
];

export function detectOccupationSlug(text: string): string {
  const lower = text.toLowerCase();
  for (const entry of TRADE_KEYWORDS) {
    if (entry.keywords.some((kw) => lower.includes(kw))) {
      return entry.slug;
    }
  }
  return 'electrician';
}

export function detectCity(text: string): string | null {
  const lower = text.toLowerCase();
  for (const c of KNOWN_CITIES) {
    if (lower.includes(c.toLowerCase())) return c;
  }
  if (lower.includes('पुणे')) return 'Pune';
  if (lower.includes('मुंबई')) return 'Mumbai';
  if (lower.includes('नाशिक')) return 'Nashik';
  if (lower.includes('दिल्ली')) return 'Delhi';
  if (lower.includes('बेंगलुरु') || lower.includes('bangalore')) return 'Bengaluru';
  return null;
}

export function fallbackVoiceOnboard(transcript: string, uiLang: string) {
  const occSlug = detectOccupationSlug(transcript);
  const occ = OCCUPATIONS_SEED.find((o) => o.slug === occSlug) ?? OCCUPATIONS_SEED[1] ?? OCCUPATIONS_SEED[0]!;
  const tradeInfo = TRADE_KEYWORDS.find((t) => t.slug === occSlug) ?? TRADE_KEYWORDS[0]!;
  const city = detectCity(transcript) ?? 'Pune';
  const matchedArea =
    KNOWN_AREAS.find((a) => transcript.toLowerCase().includes(a.toLowerCase())) ??
    (city === 'Pune' ? 'Kothrud' : city === 'Mumbai' ? 'Andheri West' : 'Central Area');

  const expMatch = transcript.match(/(\d+)\s*(saal|years?|yrs?|varsh|वर्षे|साल)/i);
  const yearsExp = expMatch && expMatch[1] ? Math.min(45, Number(expMatch[1])) : 5;

  const wageMatch = transcript.match(/(?:rs\.?|₹|rupay|rupees?)?\s*(\d{3,4})/i);
  const parsedWage = wageMatch && wageMatch[1] ? Number(wageMatch[1]) : occ.recommended_daily_wage_inr;
  const wageMin = parsedWage >= 400 && parsedWage <= 3000 ? parsedWage : occ.min_daily_wage_inr;

  const nameMatch = transcript.match(
    /(?:mera naam|maza naav|my name is|name is)\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)/i
  );
  const candidateName =
    nameMatch && nameMatch[1] ? nameMatch[1].replace(/\s+(?:hai|aahe|is)$/i, '').trim() : '';
  const extractedName =
    candidateName &&
    !KNOWN_CITIES.some((c) => candidateName.toLowerCase().includes(c.toLowerCase()))
      ? candidateName
      : '';

  const languages: LanguageCode[] =
    uiLang === 'mr' ? ['mr', 'hi'] : uiLang === 'hi' ? ['hi', 'en'] : ['hi', 'en'];

  return {
    full_name: extractedName,
    occupation_slug: occ.slug,
    years_experience: yearsExp,
    city,
    area: matchedArea,
    skills: tradeInfo.skills,
    expected_wage_min: wageMin,
    expected_wage_max: wageMin + 250,
    languages_spoken: languages,
    bio: `${yearsExp} years experienced ${occ.name_en} serving ${matchedArea}, ${city}. Skilled in ${tradeInfo.skills.join(', ')}.`,
  };
}

export function fallbackPortfolioAssist(tradeHint: string) {
  const slug = detectOccupationSlug(tradeHint);
  const occ = OCCUPATIONS_SEED.find((o) => o.slug === slug) ?? OCCUPATIONS_SEED[1] ?? OCCUPATIONS_SEED[0]!;
  const tradeInfo = TRADE_KEYWORDS.find((t) => t.slug === slug) ?? TRADE_KEYWORDS[0]!;

  return {
    title: `${occ.name_en} Site Completion & Finishing`,
    title_hi: `${occ.name_hi} — पूरा किया गया कार्य`,
    title_mr: `${occ.name_mr} — पूर्ण झालेले काम`,
    category: occ.category,
    description: `Completed ${occ.name_en.toLowerCase()} installation with neat finishing, proper material alignment, and on-site safety checks.`,
    description_hi: `${occ.name_hi} का कार्य सुरक्षित उपकरणों और साफ-सुथरी फिनिशिंग के साथ समय पर पूरा किया गया।`,
    description_mr: `${occ.name_mr} काम सुरक्षित साधने व स्वच्छ फिनिशिंगसह वेळेवर पूर्ण केले.`,
    materials_tools_used: tradeInfo.skills,
    quality_tag: 'Verified Workmanship & Clean Finish',
  };
}

export function fallbackNlSearch(query: string) {
  const lower = query.toLowerCase();
  const hasKnownTrade = TRADE_KEYWORDS.some((entry) =>
    entry.keywords.some((kw) => lower.includes(kw))
  );
  const occupation_slug = hasKnownTrade ? detectOccupationSlug(query) : null;
  const city = detectCity(query);
  const wageMatch = query.match(/(\d{3,4})\s*(?:rs|₹|rupay|per day|day)?/i);
  const max_wage = wageMatch ? Number(wageMatch[1]) : null;
  const wantsToday = /today|kal|aaj|udya|urgent|turant|लगेच|आज|उद्या/i.test(query);

  const occLabel = occupation_slug
    ? OCCUPATIONS_SEED.find((o) => o.slug === occupation_slug)?.name_en
    : null;

  const parts = [
    occLabel,
    city,
    wantsToday ? 'Available Soon / Now' : null,
    max_wage ? `Up to ₹${max_wage}/day` : null,
  ].filter(Boolean);

  return {
    occupation_slug,
    city,
    area: null as string | null,
    max_wage,
    availability: wantsToday ? ('available_now' as const) : null,
    keywords: query
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 4),
    explanation: parts.length
      ? `Understood: ${parts.join(' • ')}`
      : `Keyword search for "${query.trim()}"`,
  };
}

export function fallbackJobAssist(plainDesc: string, cityHint: string) {
  const occSlug = detectOccupationSlug(plainDesc);
  const occ = OCCUPATIONS_SEED.find((o) => o.slug === occSlug) ?? OCCUPATIONS_SEED[1] ?? OCCUPATIONS_SEED[0]!;
  const tradeInfo = TRADE_KEYWORDS.find((t) => t.slug === occSlug) ?? TRADE_KEYWORDS[0]!;
  const city = detectCity(plainDesc) ?? (cityHint || 'Pune');
  const urgent = /today|urgent|aaj|emergency|abhi|लगेच|तुरंत/i.test(plainDesc);

  return {
    title: `${occ.name_en} Needed in ${city} — Residential / Site Work`,
    occupation_slug: occ.slug,
    required_skills: tradeInfo.skills,
    description: `${plainDesc.trim()}\n\nSafety gear and fair daily/project settlement as per KAAM-SETU benchmarks.`,
    workers_needed: /team|crew|2bhk|3bhk|renovation|floor|building/i.test(plainDesc) ? 2 : 1,
    city,
    budget_type: 'per_day' as const,
    budget_min_inr: occ.min_daily_wage_inr,
    budget_max_inr: occ.recommended_daily_wage_inr + 150,
    duration_label: urgent ? '1-2 days' : '4 days',
    urgency: urgent ? ('urgent' as const) : ('normal' as const),
  };
}

export function fallbackTeamBuilder(projectDesc: string, cityHint: string) {
  const lower = projectDesc.toLowerCase();
  const city = detectCity(projectDesc) ?? (cityHint || 'Pune');

  const isRenovation = /2-?bhk|3-?bhk|renovat|full|flat|bungalow|house/i.test(lower);
  const roles: Array<{
    occupation_slug: string;
    headcount: number;
    estimated_days: number;
    daily_budget_inr: number;
    rationale: string;
  }> = [];

  if (isRenovation || /mason|wall|civil|plaster/i.test(lower)) {
    roles.push({
      occupation_slug: 'mason',
      headcount: 2,
      estimated_days: 7,
      daily_budget_inr: 950,
      rationale: 'Civil alterations, tiling bed prep, and plaster repairs',
    });
  }
  if (isRenovation || /plumb|bath|pipe|kitchen/i.test(lower)) {
    roles.push({
      occupation_slug: 'plumber',
      headcount: 1,
      estimated_days: 4,
      daily_budget_inr: 880,
      rationale: 'Bathroom diverters, concealed CPVC lines & kitchen sink',
    });
  }
  if (isRenovation || /electri|wir|light|ac/i.test(lower)) {
    roles.push({
      occupation_slug: 'electrician',
      headcount: 1,
      estimated_days: 4,
      daily_budget_inr: 950,
      rationale: 'DB board upgrade, concealed points & appliance earthing',
    });
  }
  if (isRenovation || /wood|carpent|wardrobe|modular/i.test(lower)) {
    roles.push({
      occupation_slug: 'carpenter',
      headcount: 2,
      estimated_days: 8,
      daily_budget_inr: 1050,
      rationale: 'Modular kitchen cabinets, wardrobes & door alignment',
    });
  }
  if (isRenovation || /paint|putty|polish/i.test(lower)) {
    roles.push({
      occupation_slug: 'painter',
      headcount: 2,
      estimated_days: 5,
      daily_budget_inr: 850,
      rationale: 'Putty sanding, primer & 2-coat emulsion finishing',
    });
  }

  if (roles.length === 0) {
    roles.push(
      {
        occupation_slug: 'mason',
        headcount: 1,
        estimated_days: 3,
        daily_budget_inr: 950,
        rationale: 'Primary structural/civil preparation',
      },
      {
        occupation_slug: 'construction-labourer',
        headcount: 2,
        estimated_days: 3,
        daily_budget_inr: 650,
        rationale: 'Material shifting, mixing & site assistance',
      }
    );
  }

  return {
    project_summary: `Recommended ${roles.reduce((a, r) => a + r.headcount, 0)}-worker crew in ${city} for "${projectDesc.slice(0, 60)}"`,
    city,
    roles,
  };
}
