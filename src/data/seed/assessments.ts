export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AssessmentBankEntry {
  id: string;
  occupation_slug: string;
  badge_slug: string;
  badge_label: string;
  title_en: string;
  title_hi: string;
  title_mr: string;
  pass_percentage: number;
  questions: QuizQuestion[];
}

export const ASSESSMENTS_BANK: AssessmentBankEntry[] = [
  {
    id: 'assess-elec-2',
    occupation_slug: 'electrician',
    badge_slug: 'wiring-level-2',
    badge_label: 'Wiring & Safety Level 2',
    title_en: 'Home Wiring, RCCB & Earthing Practical Quiz',
    title_hi: 'घर वायरिंग, RCCB और अर्थिंग व्यावहारिक परीक्षा',
    title_mr: 'घरगुती वायरिंग, RCCB व अर्थिंग चाचणी',
    pass_percentage: 75,
    questions: [
      {
        question: 'Before opening a home main Distribution Board (DB), what is the FIRST safety step?',
        options: [
          'Isolate the main incomer breaker & verify zero voltage with a tester',
          'Wear cotton gloves only',
          'Disconnect the inverter battery only',
          'Start removing neutral wires first',
        ],
        correctIndex: 0,
        explanation: 'Always switch off and lock/isolate the main breaker and verify zero voltage before touching busbars.',
      },
      {
        question: 'Which breaker trips in milliseconds to protect a family member from electric shock / earth leakage?',
        options: ['Standard 32A MCB', '30mA RCCB / ELCB', 'Kit-kat porcelain fuse', 'Rotary isolator'],
        correctIndex: 1,
        explanation: 'A 30mA Residual Current Circuit Breaker (RCCB) detects earth leakage and prevents fatal shock.',
      },
      {
        question: 'What wire gauge (copper FRLS) is standard for a dedicated 1.5 Ton Split AC 16A power socket?',
        options: ['0.75 sq.mm', '1.0 sq.mm', '4.0 sq.mm (or minimum 2.5 sq.mm short run)', '0.5 sq.mm'],
        correctIndex: 2,
        explanation: 'Heavy inductive AC loads require 4.0 sq.mm (or 2.5 sq.mm for short dedicated runs) to prevent heating.',
      },
      {
        question: 'In standard Indian colour coding for single-phase AC wiring, which colour is Earth?',
        options: ['Red', 'Black', 'Green', 'Blue'],
        correctIndex: 2,
        explanation: 'Green (or green-yellow) is strictly reserved for the protective earthing conductor.',
      },
    ],
  },
  {
    id: 'assess-mason-2',
    occupation_slug: 'mason',
    badge_slug: 'masonry-level-2',
    badge_label: 'Structural Masonry Level 2',
    title_en: 'Plastering, Mortar Ratio & Curing Practical Quiz',
    title_hi: 'चिनाई, मसाला अनुपात और तराई व्यावहारिक परीक्षा',
    title_mr: 'बांधकाम, सिमेंट प्रमाण आणि क्युरिंग चाचणी',
    pass_percentage: 75,
    questions: [
      {
        question: 'For a strong 1:4 cement-sand internal wall plaster, how soon should water curing begin after plaster sets?',
        options: [
          'After 7 days',
          'After 24 hours, continuing for at least 7 days',
          'No curing needed for sand-faced plaster',
          'Immediately while plaster is still wet',
        ],
        correctIndex: 1,
        explanation: 'Curing after 24 hours for 7+ days prevents shrinkage cracks and achieves full cement strength.',
      },
      {
        question: 'When laying AAC (lightweight) blocks, what adhesive or mortar gives thin, crack-free joints?',
        options: [
          'Polymer-modified AAC block jointing mortar (3–4 mm bed)',
          'Pure lime paste',
          'Dry sand bed',
          '25 mm thick coarse concrete',
        ],
        correctIndex: 0,
        explanation: 'AAC block adhesive at 3–4 mm thickness improves thermal insulation and reduces wastage.',
      },
      {
        question: 'Why must a brick wall be soaked with water before applying cement plaster?',
        options: [
          'To make bricks heavier',
          'So dry bricks do not suck moisture out of fresh cement mortar',
          'To wash away sand from the site',
          'Only for decoration',
        ],
        correctIndex: 1,
        explanation: 'Pre-wetting prevents dry bricks from absorbing water needed for cement hydration.',
      },
      {
        question: 'Which tool checks true vertical alignment (plumb) of a compound wall pillar?',
        options: ['Trowel (Thapi)', 'Plumb bob (Sahul / Olamba)', 'Chisel', 'Spade'],
        correctIndex: 1,
        explanation: 'A plumb bob (Sahul) or laser plumb ensures vertical alignment.',
      },
    ],
  },
  {
    id: 'assess-plumb-2',
    occupation_slug: 'plumber',
    badge_slug: 'plumbing-level-2',
    badge_label: 'Leak-Free Plumbing Level 2',
    title_en: 'CPVC Pipework & Pressure Testing Practical Quiz',
    title_hi: 'CPVC पाइपलाइन और प्रेशर टेस्ट परीक्षा',
    title_mr: 'CPVC पाईपलाईन व प्रेशर टेस्ट चाचणी',
    pass_percentage: 75,
    questions: [
      {
        question: 'Before closing concealed bathroom wall chases with mortar, what test MUST be completed?',
        options: [
          'Hydrostatic pressure test with a gauge for 30+ minutes',
          'Visual look only',
          'Pour hot water for 10 seconds',
          'Paint the pipe exterior',
        ],
        correctIndex: 0,
        explanation: 'Pressure testing concealed lines prevents expensive tile breakage later.',
      },
      {
        question: 'Which pipe type is recommended for hot & cold concealed domestic lines?',
        options: ['PVC agricultural pipe', 'CPVC (SDR 11)', 'Mild steel uncoated pipe', 'Flexible garden hose'],
        correctIndex: 1,
        explanation: 'CPVC SDR 11 handles hot geyser water and residential pressure safely.',
      },
      {
        question: 'What prevents sewer foul smell from entering a bathroom floor trap?',
        options: ['Teflon tape', 'Water seal inside a P-trap / Nahani trap', 'Extra cement', 'Brass nipple'],
        correctIndex: 1,
        explanation: 'A deep water seal trap blocks sewer gases from backing up.',
      },
      {
        question: 'How long should CPVC solvent cement joint cure before full water pressure testing?',
        options: ['5 seconds', 'At least 2–4 hours (or manufacturer recommended cure time)', '10 days', 'No solvent needed'],
        correctIndex: 1,
        explanation: 'Allowing solvent cement to cure ensures a leak-proof chemical weld.',
      },
    ],
  },
  {
    id: 'assess-carp-2',
    occupation_slug: 'carpenter',
    badge_slug: 'woodwork-level-2',
    badge_label: 'Modular Woodcraft Level 2',
    title_en: 'Modular Kitchen, Plywood & Hardware Precision Quiz',
    title_hi: 'मॉड्यूलर किचन, प्लाईवुड और हार्डवेयर परीक्षा',
    title_mr: 'मॉड्युलर किचन व सुतारकाम चाचणी',
    pass_percentage: 75,
    questions: [
      {
        question: 'Which board grade is best suited for sink-area under-counter modular kitchen carcasses?',
        options: ['MR (Moisture Resistant) interior ply', 'BWP IS:710 Marine Grade Ply or HDHMR', 'Thin 6mm particle board', 'Untreated softwood'],
        correctIndex: 1,
        explanation: 'BWP IS:710 Boiling Water Proof plywood or high-density HDHMR resists sink moisture.',
      },
      {
        question: 'Why is 2mm PVC edge banding applied to exposed MDF/HDHMR shutter edges?',
        options: ['Stops moisture ingress and prevents chipping', 'Reduces hinge weight', 'Makes drawers heavier', 'Avoids using glue'],
        correctIndex: 0,
        explanation: 'Edge banding seals raw wood fibers from kitchen steam and accidental bumps.',
      },
      {
        question: 'What PPE is essential when routing laminates or cutting MDF boards?',
        options: ['Safety goggles and dust mask', 'No PPE needed indoors', 'Only cloth cap', 'Wet hands'],
        correctIndex: 0,
        explanation: 'Fine MDF dust and flying laminate chips require eye and respiratory protection.',
      },
      {
        question: 'For a heavy teak main door, how many SS butt hinges are recommended?',
        options: ['1 hinge', '3 to 4 heavy-duty SS ball-bearing hinges', 'Plastic snap hinges', 'Tape'],
        correctIndex: 1,
        explanation: '3–4 heavy-duty SS hinges prevent sagging over monsoon cycles.',
      },
    ],
  },
];
