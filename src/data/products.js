export const HERO_IMAGE = '/images/ikkat-saree-1.jpeg';

export const CATEGORIES = [
  {
    id: 'pochampally-ikkat',
    name: 'Pochampally Ikkat Sarees',
    shortName: 'Pochampally Ikkat',
    tagline: 'Double & single ikkat silk heirlooms from Bhoodan Pochampally',
    count: '48 Weaves',
    image: '/images/ikkat-saree-1.jpeg',
  },
  {
    id: 'cotton-sarees',
    name: 'Cotton Sarees',
    shortName: 'Cotton Sarees',
    tagline: 'Breathable Telangana & Mangalagiri daily-to-festive cottons',
    count: '8 Weaves',
    image: '/images/c-1.jpeg',
  },
  {
    id: 'sico-dress-materials',
    name: 'Sico Dress Materials',
    shortName: 'Sico Dress Sets',
    tagline: 'Lustrous cotton-silk unstitched suits with woven zari borders',
    count: '42 Sets',
    image: '/images/s-2.jpeg',
  },
  {
    id: 'lehengas',
    name: 'Handloom Lehengas',
    shortName: 'Lehengas',
    tagline: 'Festive & bridal handwoven lehengas with coordinated dupattas',
    count: '36 Designs',
    image: '/images/l-1.jpeg',
  },
  {
    id: 'raw-silk-dress-materials',
    name: 'Raw Silk Dress Materials',
    shortName: 'Raw Silk Sets',
    tagline: 'Rich textured mulberry raw silk sets with heirloom dupattas',
    count: '11 Sets',
    image: '/images/r-1.jpeg',
  },
  {
    id: 'handloom-bedsheets',
    name: 'Handloom Bedsheets',
    shortName: 'Home Linen',
    tagline: 'King-size pure cotton ikkat bedsheets with 2 pillow covers',
    count: '16+ Designs',
    image: '/images/5.jpeg',
  },
];

// 48 Sarees present in public/images (12, 37, 47-49, 52 omitted) @ ₹12,500
const SAREE_FILES = [
  'ikkat-saree-1.jpeg',
  ...[
    4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30,
    32, 33, 34, 35, 36, 38, 39, 40, 41, 42, 43, 44, 45, 46, 50, 51, 53, 54, 55, 56, 57,
  ].map((n) => `${n}.jpeg`),
];

const GENERATED_SAREES = SAREE_FILES.map((fileName, index) => {
  const num = index + 1;
  return {
    id: `sh-ikkat-${String(num).padStart(3, '0')}`,
    sku: `SH-IK-${100 + num}`,
    name: `Pochampally Double Ikkat Silk Saree - Design ${num}`,
    category: 'pochampally-ikkat',
    categoryLabel: 'Pochampally Ikkat Saree',
    price: 12500,
    originalPrice: 14500,
    fabric: 'Pure Mulberry Silk',
    color: 'Maroon',
    colorHex: '#7A1C1C',
    stock: 3,
    isBestSeller: num <= 4,
    isNew: true,
    badge: num <= 4 ? 'Best Seller' : 'New Arrival',
    rating: 4.9,
    reviewCount: 12 + num,
    length: '5.5m Saree + 0.8m Contrast Blouse Piece',
    care: 'Dry Clean Only. Store folded in a breathable muslin bag.',
    origin: 'Bhoodan Pochampally, Telangana',
    weight: '620 g',
    description:
      'Handwoven by master weavers in Bhoodan Pochampally, this pure mulberry silk double ikkat saree features intricate geometric motifs, antique gold zari borders, and a richly tasseled pallu.',
    highlights: [
      'GI-Tagged Authentic Pochampally Double Ikkat',
      '100% Pure Mulberry Silk with Silk Mark assurance',
      'Natural-finish antique gold tested zari border',
      'Includes matching unstitched silk blouse piece',
    ],
    images: [`/images/${fileName}`],
  };
});

// 8 Cotton Sarees (c-1 to c-8) @ ₹3,300
const COTTON_FILES = Array.from({ length: 8 }, (_, i) => `c-${i + 1}.jpeg`);

const GENERATED_COTTON_SAREES = COTTON_FILES.map((fileName, index) => {
  const num = index + 1;
  return {
    id: `sh-cotton-${String(num).padStart(3, '0')}`,
    sku: `SH-CT-${200 + num}`,
    name: `Handloom Cotton Saree - Design ${num}`,
    category: 'cotton-sarees',
    categoryLabel: 'Cotton Sarees',
    price: 3300,
    originalPrice: 3300,
    fabric: 'Pure Cotton',
    color: 'Maroon',
    colorHex: '#7A1C1C',
    stock: 5,
    isBestSeller: num <= 2,
    isNew: true,
    badge: num <= 2 ? 'Best Seller' : 'New Arrival',
    rating: 4.8,
    reviewCount: 7 + num,
    length: '5.5m Saree + 0.8m Matching Blouse Piece',
    care: 'Gentle hand wash separately in cold water; dry in shade.',
    origin: 'Bhoodan Pochampally, Telangana',
    weight: '520 g',
    description:
      'Handwoven breathable cotton saree crafted by Siri Handlooms weavers with crisp drape, traditional border detailing, and an accompanying blouse piece.',
    highlights: [
      '100% Handloom Pure Cotton',
      'Comfortable all-day & festive drape',
      'Includes matching unstitched blouse piece',
      'Direct-from-weaver fair trade pricing',
    ],
    images: [`/images/${fileName}`],
  };
});

// 14 Sico Dress Materials @ ₹1,700
const SICO_FILES = [
  's-2.jpeg',
  's-3.jpeg',
  's-4.jpeg',
  's-5.jpeg',
  's-6.jpeg',
  's-7.jpeg',
  's-8.jpeg',
  's-9.jpeg',
  's-10.jpeg',
  's-11.jpeg',
  's-12.jpeg',
  's-13.jpeg',
  's-14.jpeg',
  's-15.jpeg',
];

const GENERATED_SICO = SICO_FILES.map((fileName, index) => {
  const num = index + 1;
  return {
    id: `sh-sico-${String(num).padStart(3, '0')}`,
    sku: `SH-SC-${300 + num}`,
    name: `Sico Cotton-Silk Dress Material Set - Design ${num}`,
    category: 'sico-dress-materials',
    categoryLabel: 'Sico Dress Material',
    price: 1700,
    originalPrice: 2100,
    fabric: 'Sico (Cotton-Silk)',
    color: 'Green',
    colorHex: '#1F5C58',
    stock: 5,
    isBestSeller: num <= 3,
    isNew: true,
    badge: num <= 3 ? 'Best Seller' : 'New Arrival',
    rating: 4.8,
    reviewCount: 8 + num,
    length: 'Top: 2.5m | Bottom: 2.5m | Dupatta: 2.4m',
    care: 'First Wash Dry Clean, gentle hand wash thereafter.',
    origin: 'Siddipet & Pochampally, Telangana',
    weight: '500 g',
    description:
      'Unstitched 3-piece Sico cotton-silk dress material blending breathable cotton comfort with subtle silk lustre and woven zari selvedge.',
    highlights: [
      'Complete 3-piece
