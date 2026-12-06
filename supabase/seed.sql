-- ==============================================================================
-- KAAM-SETU SQL Quick Seed (Reference trades & sample baseline)
-- Note: For full 55+ workers, 18+ jobs, portfolios & reviews, run `npm run seed`
-- which executes scripts/seed.ts using the typed dataset in src/data/seed/.
-- ==============================================================================

INSERT INTO occupations (slug, name_en, name_hi, name_mr, icon_key, category, min_daily_wage_inr, recommended_daily_wage_inr, display_order)
VALUES
  ('mason', 'Mason (Rajmistri)', 'राजमिस्त्री', 'गवंडी (राजमिस्त्री)', 'mason', 'Construction & Civil', 750, 950, 1),
  ('electrician', 'Electrician', 'इलेक्ट्रीशियन', 'इलेक्ट्रिशियन (वीजतंत्री)', 'electrician', 'Electrical & Power', 700, 950, 2),
  ('plumber', 'Plumber', 'प्लंबर (नल मिस्त्री)', 'प्लंबर (नळ कारागीर)', 'plumber', 'Plumbing & Sanitation', 650, 880, 3),
  ('carpenter', 'Carpenter', 'बढ़ई (कारपेंटर)', 'सुतार (कारपेंटर)', 'carpenter', 'Woodwork & Interiors', 750, 1000, 4),
  ('painter', 'Painter & Polish', 'पेंटर और पॉलिश', 'पेंटर व पॉलिश कामगार', 'painter', 'Finishing & Painting', 650, 850, 5),
  ('welder', 'Welder & Fabricator', 'वेल्डर और फैब्रिकेटर', 'वेल्डर व फॅब्रिकेटर', 'welder', 'Metalwork & Fabrication', 750, 1050, 6),
  ('furniture-craftsman', 'Furniture Craftsman', 'फर्नीचर कारीगर', 'फर्निचर कारागीर', 'furniture', 'Woodwork & Interiors', 850, 1150, 7),
  ('construction-labourer', 'Construction Helper', 'निर्माण सहायक (मज़दूर)', 'बांधकाम मदतनीस', 'labourer', 'Construction & Civil', 520, 650, 8),
  ('tile-marble-setter', 'Tile & Marble Setter', 'टाइल और मार्बल मिस्त्री', 'टाईल्स व मार्बल कारागीर', 'tile', 'Finishing & Flooring', 800, 1100, 9),
  ('waterproofing-specialist', 'Waterproofing Specialist', 'वॉटरप्रूफिंग विशेषज्ञ', 'वॉटरप्रूफिंग तज्ञ', 'waterproofing', 'Repair & Civil', 750, 980, 10),
  ('ac-appliance-tech', 'AC & Appliance Technician', 'AC और उपकरण तकनीशियन', 'AC व उपकरण दुरुस्ती तंत्रज्ञ', 'ac', 'Electrical & Cooling', 750, 1050, 11),
  ('pop-false-ceiling', 'POP & False Ceiling Worker', 'POP और फॉल सीलिंग कारीगर', 'POP व फॉल्स सिलिंग कारागीर', 'ceiling', 'Finishing & Interiors', 750, 1000, 12)
ON CONFLICT (slug) DO NOTHING;
