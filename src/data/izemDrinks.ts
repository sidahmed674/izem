export type DrinkFormat = '25 cl Can' | '33 cl Bottle';

export type IngredientKind =
  | 'guarana'
  | 'caffeine'
  | 'pomegranate'
  | 'pineapple'
  | 'cherry'
  | 'lime'
  | 'mint'
  | 'mango'
  | 'citrus';

export interface ReadMark {
  phrase: string;
  style: 'highlight' | 'underline' | 'ring';
  note: string;
}

export interface TastingNote {
  title: string;
  text: string;
  color: string;
}

export interface IzemDrink {
  id: string;
  index: number;
  name: string;
  shortWord: string;
  rangeName: 'Classic' | 'Juicy';
  format: DrinkFormat;
  volume: string;
  caffeine: string;
  vitamins: string;
  calories: string;
  priceDzd: number;
  serveTempC: number;
  imageSrc: string;
  badgeIconSrc?: string;
  aspectRatio: number; // natural width / height for clean box sizing
  blurb: string;
  features: [string, string, string];
  description: string;
  marks: [ReadMark, ReadMark, ReadMark];
  tastingNotes: [TastingNote, TastingNote, TastingNote];
  colors: {
    accent: string;
    deep: string;
    cardBg: string;
    cardGlow: string;
    liquid: string;
    foam: string;
    splatBase: string;
  };
  leadUnit: string;
  ingredients: [IngredientKind, IngredientKind, IngredientKind];
  breathKind: 'lightning' | 'crimson' | 'sunshine' | 'spark' | 'frost' | 'nectar';
  pourNote: string;
}

export const IZEM_DRINKS: IzemDrink[] = [
  {
    id: 'classic',
    index: 0,
    name: 'Classic',
    shortWord: 'CLASSIC',
    rangeName: 'Classic',
    format: '25 cl Can',
    volume: '25 cl',
    caffeine: '32 mg / 100 ml',
    vitamins: 'B3 · B5 · B6 · B12',
    calories: '42 kcal',
    priceDzd: 140,
    serveTempC: 4,
    imageSrc: '/assets/izem/classic.png',
    aspectRatio: 1247 / 3013,
    blurb: 'Wild guarana lift, natural-origin caffeine, zero synthetic taurine.',
    features: ['Natural Caffeine', 'Guarana Extract', 'Zero Taurine'],
    description:
      'Born in Algeria by Ifri. Natural-origin caffeine meets wild guarana extract and four B-complex vitamins, delivering crisp sparkling lift without synthetic taurine, artificial dyes, or preservatives.',
    marks: [
      {
        phrase: 'Natural-origin caffeine',
        style: 'highlight',
        note: 'Extracted cleanly for steady alertness without the harsh synthetic crash.',
      },
      {
        phrase: 'wild guarana extract',
        style: 'underline',
        note: 'Amazonian seed botanical paired with caramelised crispness.',
      },
      {
        phrase: 'without synthetic taurine',
        style: 'ring',
        note: 'Formulated cleanly in Ighzer Amokrane with zero artificial colorants.',
      },
    ],
    tastingNotes: [
      {
        title: 'Crisp Spark',
        text: 'Bright effervescence with a clean caramel-citrus snap from first crack.',
        color: '#68b824',
      },
      {
        title: 'Guarana Bite',
        text: 'Earthy botanical backbone that keeps the sweetness razor-balanced.',
        color: '#203812',
      },
      {
        title: 'B-Vitamin Lift',
        text: 'Enriched with B3, B5, B6 and B12 for lasting focus and drive.',
        color: '#a3e635',
      },
    ],
    colors: {
      accent: '#68b824',
      deep: '#0e1a08',
      cardBg: '#1c2b14',
      cardGlow: '#84cc16',
      liquid: '#d99b26',
      foam: '#f7edd4',
      splatBase: '#68b824',
    },
    leadUnit: 'GUARANA / SEC',
    ingredients: ['guarana', 'caffeine', 'citrus'],
    breathKind: 'lightning',
    pourNote: 'classic pours electric amber',
  },
  {
    id: 'grenade',
    index: 1,
    name: 'Grenade',
    shortWord: 'GRENADE',
    rangeName: 'Classic',
    format: '25 cl Can',
    volume: '25 cl',
    caffeine: '32 mg / 100 ml',
    vitamins: 'B3 · B5 · B6 · B12',
    calories: '43 kcal',
    priceDzd: 150,
    serveTempC: 4,
    imageSrc: '/assets/izem/grenade.png',
    badgeIconSrc: '/assets/izem/flavor-grenade.png',
    aspectRatio: 1646 / 3776,
    blurb: 'Ruby pomegranate tartness charged with natural guarana sparkle.',
    features: ['Ruby Pomegranate', 'Natural Guarana', 'No Preservatives'],
    description:
      'Orchard-bright pomegranate juice meets crisp sparkling water and natural guarana energy. Tart ruby seeds up front, juicy velvet depth in the middle, and a brisk dry finish.',
    marks: [
      {
        phrase: 'Orchard-bright pomegranate',
        style: 'highlight',
        note: 'Deep crimson fruit character inspired by Mediterranean harvests.',
      },
      {
        phrase: 'natural guarana energy',
        style: 'underline',
        note: 'Clean botanical lift boosted with B3, B5, B6 and B12 vitamins.',
      },
      {
        phrase: 'brisk dry finish',
        style: 'ring',
        note: 'Zero syrupy cling — built to be drunk ice cold at 4°C.',
      },
    ],
    tastingNotes: [
      {
        title: 'Ruby Snap',
        text: 'Fresh-cracked pomegranate arils with vibrant natural acidity.',
        color: '#c81d4e',
      },
      {
        title: 'Velvet Body',
        text: 'Smooth berry richness balanced by fine, lively carbonation.',
        color: '#5a0e24',
      },
      {
        title: 'Clean Charge',
        text: 'Natural caffeine clarity with zero artificial coloring agents.',
        color: '#84cc16',
      },
    ],
    colors: {
      accent: '#c81d4e',
      deep: '#240711',
      cardBg: '#5e1028',
      cardGlow: '#f43f5e',
      liquid: '#b91c48',
      foam: '#fce4ec',
      splatBase: '#c81d4e',
    },
    leadUnit: 'ARILS / SEC',
    ingredients: ['pomegranate', 'guarana', 'citrus'],
    breathKind: 'crimson',
    pourNote: 'grenade pours deep ruby',
  },
  {
    id: 'tropical',
    index: 2,
    name: 'Tropical',
    shortWord: 'TROPICAL',
    rangeName: 'Classic',
    format: '25 cl Can',
    volume: '25 cl',
    caffeine: '32 mg / 100 ml',
    vitamins: 'B3 · B5 · B6 · B12',
    calories: '44 kcal',
    priceDzd: 150,
    serveTempC: 3,
    imageSrc: '/assets/izem/tropical.png',
    badgeIconSrc: '/assets/izem/flavor-tropical.png',
    aspectRatio: 1247 / 3013,
    blurb: 'Sunburst pineapple, passionfruit and zest over fizzy guarana lift.',
    features: ['Exotic Fruit Blend', 'Vitamin B Complex', '3°C Serve'],
    description:
      'Golden pineapple and ripe exotic fruit collide with crisp Algerian sparkling refreshment. Powered by natural caffeine and guarana extract so every sip lands like high noon sun.',
    marks: [
      {
        phrase: 'Golden pineapple',
        style: 'highlight',
        note: 'Bright tropical aromatics right as the chilled tab pops open.',
      },
      {
        phrase: 'natural caffeine and guarana',
        style: 'underline',
        note: 'Plant-derived energy without synthetic taurine.',
      },
      {
        phrase: 'high noon sun',
        style: 'ring',
        note: 'Vibrant golden pour best served frosty cold at 3°C.',
      },
    ],
    tastingNotes: [
      {
        title: 'Sunburst Nose',
        text: 'Juicy pineapple, passionfruit and mango peel aromatics.',
        color: '#e09f00',
      },
      {
        title: 'Zesty Fizz',
        text: 'Pinpoint bubbles lift the tropical sweetness across the palate.',
        color: '#65a30d',
      },
      {
        title: 'Steady Roar',
        text: 'B-vitamin complex keeps energy smooth through long afternoons.',
        color: '#3f2e00',
      },
    ],
    colors: {
      accent: '#d99200',
      deep: '#241800',
      cardBg: '#855800',
      cardGlow: '#facc15',
      liquid: '#eab308',
      foam: '#fef9c3',
      splatBase: '#d99200',
    },
    leadUnit: 'CITRUS / SEC',
    ingredients: ['pineapple', 'mango', 'guarana'],
    breathKind: 'sunshine',
    pourNote: 'tropical pours liquid gold',
  },
  {
    id: 'cerise',
    index: 3,
    name: 'Cerise',
    shortWord: 'CERISE',
    rangeName: 'Classic',
    format: '25 cl Can',
    volume: '25 cl',
    caffeine: '32 mg / 100 ml',
    vitamins: 'B3 · B5 · B6 · B12',
    calories: '42 kcal',
    priceDzd: 150,
    serveTempC: 4,
    imageSrc: '/assets/izem/cerise.png',
    aspectRatio: 1247 / 3013,
    blurb: 'Dark cherry tang sharpened by brisk bubbles and guarana.',
    features: ['Tart Dark Cherry', 'Natural Caffeine', 'Zero Artificial Dye'],
    description:
      'Bold dark cherry with a playful tart edge and brisk effervescence. Craft-formulated by Ifri with natural caffeine, guarana extract, and B-complex vitamins for crisp night-shift energy.',
    marks: [
      {
        phrase: 'Bold dark cherry',
        style: 'highlight',
        note: 'Juicy sour-sweet orchard cherry balanced against crisp fizz.',
      },
      {
        phrase: 'Craft-formulated by Ifri',
        style: 'underline',
        note: 'Algerian beverage craftsmanship with zero artificial preservatives.',
      },
      {
        phrase: 'crisp night-shift energy',
        style: 'ring',
        note: 'Sharp, refreshing lift built for late studios and night drives.',
      },
    ],
    tastingNotes: [
      {
        title: 'Orchard Cherry',
        text: 'Rich plum-cherry fruitiness with a mouth-watering tart snap.',
        color: '#9b287b',
      },
      {
        title: 'Lime Spark',
        text: 'Bright citrus lift cutting cleanly through the deep fruit tone.',
        color: '#84cc16',
      },
      {
        title: 'Velvet Chill',
        text: 'Zero synthetic aftertaste — crisp and clean at 4°C.',
        color: '#2e0b25',
      },
    ],
    colors: {
      accent: '#9b287b',
      deep: '#20071a',
      cardBg: '#571546',
      cardGlow: '#d946ef',
      liquid: '#9d174d',
      foam: '#fae8ff',
      splatBase: '#9b287b',
    },
    leadUnit: 'CHERRY / SEC',
    ingredients: ['cherry', 'guarana', 'caffeine'],
    breathKind: 'spark',
    pourNote: 'cerise pours violet ruby',
  },
  {
    id: 'mojito',
    index: 4,
    name: 'Mojito',
    shortWord: 'MOJITO',
    rangeName: 'Juicy',
    format: '33 cl Bottle',
    volume: '33 cl',
    caffeine: '30 mg / 100 ml',
    vitamins: 'B3 · B5 · B6 · B12',
    calories: '39 kcal',
    priceDzd: 180,
    serveTempC: 3,
    imageSrc: '/assets/izem/mojito.png',
    badgeIconSrc: '/assets/izem/flavor-mojito.png',
    aspectRatio: 1646 / 3776,
    blurb: 'Energy + Juice in a 33 cl bottle: crushed lime and cool garden mint.',
    features: ['Energy + Juice', 'Lime & Mint', '33 cl Resealable'],
    description:
      'From the IZEM Energy + Juice range in a sleek 33 cl bottle. Real fruit juice blends with zesty green lime, cooling garden mint, natural caffeine, and guarana for instant Mediterranean chill.',
    marks: [
      {
        phrase: 'Energy + Juice range',
        style: 'highlight',
        note: 'Combines real fruit juice refreshment with IZEM natural stimulation.',
      },
      {
        phrase: 'zesty green lime',
        style: 'underline',
        note: 'Crisp citrus acidity paired with aromatic crushed mint leaf.',
      },
      {
        phrase: 'Mediterranean chill',
        style: 'ring',
        note: 'Resealable 33 cl bottle made for beach roads and summer nights.',
      },
    ],
    tastingNotes: [
      {
        title: 'Crushed Lime',
        text: 'Electric citrus zest that wakes up the palate immediately.',
        color: '#0f9d8a',
      },
      {
        title: 'Garden Mint',
        text: 'Cool herbal breeze lingering cleanly beneath the bubbles.',
        color: '#f59e0b',
      },
      {
        title: 'Juice Body',
        text: 'Smooth fruit-juice texture backed by natural guarana drive.',
        color: '#06322c',
      },
    ],
    colors: {
      accent: '#0f9d8a',
      deep: '#04221e',
      cardBg: '#0b4a42',
      cardGlow: '#2dd4bf',
      liquid: '#14b8a6',
      foam: '#ecfdf5',
      splatBase: '#0f9d8a',
    },
    leadUnit: 'MINT / SEC',
    ingredients: ['lime', 'mint', 'guarana'],
    breathKind: 'frost',
    pourNote: 'mojito pours frosty emerald',
  },
  {
    id: 'mangue',
    index: 5,
    name: 'Mangue',
    shortWord: 'MANGUE',
    rangeName: 'Juicy',
    format: '33 cl Bottle',
    volume: '33 cl',
    caffeine: '30 mg / 100 ml',
    vitamins: 'B3 · B5 · B6 · B12',
    calories: '41 kcal',
    priceDzd: 180,
    serveTempC: 5,
    imageSrc: '/assets/izem/mangue.png',
    badgeIconSrc: '/assets/izem/flavor-mangue.png',
    aspectRatio: 1646 / 3776,
    blurb: 'Energy + Juice in a 33 cl bottle: lush golden mango meets crisp fizz.',
    features: ['Real Mango Juice', 'Natural Guarana', '33 cl Resealable'],
    description:
      'Velvety golden mango juice turbocharged with natural caffeine, guarana extract, and B-complex vitamins in a 33 cl bottle. Tropical nectar richness lifted by sparkling precision.',
    marks: [
      {
        phrase: 'Velvety golden mango',
        style: 'highlight',
        note: 'Sun-ripened Alphonso-style mango nectar in the Energy + Juice line.',
      },
      {
        phrase: 'guarana extract',
        style: 'underline',
        note: 'Natural energy backbone without synthetic taurine or harsh dyes.',
      },
      {
        phrase: 'sparkling precision',
        style: 'ring',
        note: 'Silky juice mouthfeel kept light and crisp by fine carbonation.',
      },
    ],
    tastingNotes: [
      {
        title: 'Ripe Mango',
        text: 'Lush, fragrant mango nectar upfront with zero chalkiness.',
        color: '#f97316',
      },
      {
        title: 'Coastal Azure',
        text: 'Crisp mineral sparkle that keeps the nectar feather-light.',
        color: '#0284c7',
      },
      {
        title: 'Vitamin Boost',
        text: 'Four essential B vitamins powering focus on the move.',
        color: '#0c2338',
      },
    ],
    colors: {
      accent: '#0284c7',
      deep: '#061c2e',
      cardBg: '#0b4a6f',
      cardGlow: '#38bdf8',
      liquid: '#f59e0b',
      foam: '#fef3c7',
      splatBase: '#f97316',
    },
    leadUnit: 'MANGO / SEC',
    ingredients: ['mango', 'citrus', 'guarana'],
    breathKind: 'nectar',
    pourNote: 'mangue pours golden nectar',
  },
];
