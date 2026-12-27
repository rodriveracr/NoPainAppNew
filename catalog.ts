import type { ImageSourcePropType } from 'react-native';

export type Locale = 'es' | 'en';
export type MarketCode = 'CR' | 'CO' | 'US' | 'ES';

type LocalizedText = Record<Locale, string>;

export type Market = {
  code: MarketCode;
  name: LocalizedText;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  image: ImageSourcePropType;
  summary: LocalizedText;
};

export const MARKETS: Record<MarketCode, Market> = {
  CR: {
    code: 'CR',
    name: { es: 'Costa Rica', en: 'Costa Rica' },
  },
  CO: {
    code: 'CO',
    name: { es: 'Colombia', en: 'Colombia' },
  },
  US: {
    code: 'US',
    name: { es: 'Estados Unidos', en: 'United States' },
  },
  ES: {
    code: 'ES',
    name: { es: 'España', en: 'Spain' },
  },
};

export const PRODUCTS: Product[] = [
  {
    id: 'no-pain-cream',
    name: 'NO PAIN NUMBING CREAM',
    slug: 'no-pain-numbing-cream',
    image: require('./assets/product-no-pain.webp'),
    summary: {
      es: 'Crema en gel con anestésicos tópicos, diseñada para procesos de tatuaje y PMU.',
      en: 'Gel cream with topical anesthetics, designed for tattoo and PMU workflows.',
    },
  },
  {
    id: 'xteri-numb',
    name: 'XTERI-NUMB',
    slug: 'xteri-numb',
    image: require('./assets/product-xteri.webp'),
    summary: {
      es: 'Antiséptico y desinfectante en spray con efecto anestésico para sesiones de tatuaje.',
      en: 'Antiseptic and disinfectant spray with an anesthetic effect for tattoo sessions.',
    },
  },
  {
    id: 'wicann',
    name: 'WICANN',
    slug: 'wicann',
    image: require('./assets/product-wicann.webp'),
    summary: {
      es: 'Tónico de hamamelis para el cuidado de la piel y el trabajo profesional con pigmentos.',
      en: 'Witch hazel tonic for skin care and professional pigment work.',
    },
  },
  {
    id: 'green-soap',
    name: 'GREEN SOAP',
    slug: 'green-soap',
    image: require('./assets/product-green-soap.webp'),
    summary: {
      es: 'Jabón vegetal concentrado para la limpieza profesional en estudios de tatuaje.',
      en: 'Concentrated vegetable soap for professional cleaning in tattoo studios.',
    },
  },
];
