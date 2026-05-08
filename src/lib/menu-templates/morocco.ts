// Curated Moroccan menu template. Owners pick items from this list during
// onboarding instead of typing every dish from scratch. FR + AR-MA only on
// purpose — EN can be added by the owner per-item later.
//
// Photos are best-effort placeholders pulled from Unsplash food photography;
// any owner can swap their own photo from the dashboard. Video URLs are filled
// by `scripts/generate-template-media.ts` (phase 2) and merged in at the
// bottom of this module.

import videos from './morocco.videos.json'

export interface TemplateItem {
  slug: string
  name: { fr: string; 'ar-MA': string }
  description: { fr: string; 'ar-MA': string } | null
  suggested_price_mad: number
  image_url: string
}

export interface TemplateCategory {
  key: string
  name: { fr: string; 'ar-MA': string }
  items: TemplateItem[]
}

// Stable food photos — generic Unsplash food shots used as placeholders.
// Replaced item-by-item once we have proper photography or AI-generated stills.
const PHOTOS = {
  tagine:    'https://images.unsplash.com/photo-1541518763669-27fef04b14ea?w=800&q=80&auto=format&fit=crop',
  couscous:  'https://images.unsplash.com/photo-1604152135912-04a022e23696?w=800&q=80&auto=format&fit=crop',
  soup:      'https://images.unsplash.com/photo-1547592180-85f173990554?w=800&q=80&auto=format&fit=crop',
  pastilla:  'https://images.unsplash.com/photo-1574894709920-11b28e7367e3?w=800&q=80&auto=format&fit=crop',
  salad:     'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80&auto=format&fit=crop',
  grill:     'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=800&q=80&auto=format&fit=crop',
  pastry:    'https://images.unsplash.com/photo-1551404973-761c83cd8339?w=800&q=80&auto=format&fit=crop',
  tea:       'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=800&q=80&auto=format&fit=crop',
  juice:     'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=800&q=80&auto=format&fit=crop',
  briouates: 'https://images.unsplash.com/photo-1625470393984-1e7a48b8c6e0?w=800&q=80&auto=format&fit=crop',
} as const

const RAW: TemplateCategory[] = [
  {
    key: 'entrees',
    name: { fr: 'Entrées', 'ar-MA': 'مقبلات' },
    items: [
      { slug: 'harira',              name: { fr: 'Harira',                'ar-MA': 'الحريرة' },
        description: { fr: 'Soupe traditionnelle aux lentilles, pois chiches et tomates',
                       'ar-MA': 'حساء تقليدي بالعدس والحمص والطماطم' },
        suggested_price_mad: 25, image_url: PHOTOS.soup },
      { slug: 'bissara',             name: { fr: 'Bissara',               'ar-MA': 'البيصارة' },
        description: { fr: 'Soupe de fèves au cumin et huile d’olive',
                       'ar-MA': 'حساء الفول بالكمون وزيت الزيتون' },
        suggested_price_mad: 20, image_url: PHOTOS.soup },
      { slug: 'briouates-fromage',   name: { fr: 'Briouates au fromage',  'ar-MA': 'بريوات بالجبن' },
        description: null, suggested_price_mad: 35, image_url: PHOTOS.briouates },
      { slug: 'briouates-poulet',    name: { fr: 'Briouates au poulet',   'ar-MA': 'بريوات بالدجاج' },
        description: null, suggested_price_mad: 40, image_url: PHOTOS.briouates },
      { slug: 'pastilla-poulet',     name: { fr: 'Pastilla au poulet',    'ar-MA': 'بسطيلة بالدجاج' },
        description: { fr: 'Feuilleté sucré-salé au poulet, amandes et cannelle',
                       'ar-MA': 'بسطيلة بالدجاج واللوز والقرفة' },
        suggested_price_mad: 75, image_url: PHOTOS.pastilla },
      { slug: 'pastilla-fruits-mer', name: { fr: 'Pastilla aux fruits de mer', 'ar-MA': 'بسطيلة بالمأكولات البحرية' },
        description: null, suggested_price_mad: 90, image_url: PHOTOS.pastilla },
    ],
  },
  {
    key: 'salades',
    name: { fr: 'Salades', 'ar-MA': 'سلطات' },
    items: [
      { slug: 'zaalouk',          name: { fr: 'Zaalouk',          'ar-MA': 'الزعلوك' },
        description: { fr: 'Caviar d’aubergine et tomate au cumin',
                       'ar-MA': 'سلطة الباذنجان والطماطم بالكمون' },
        suggested_price_mad: 25, image_url: PHOTOS.salad },
      { slug: 'taktouka',         name: { fr: 'Taktouka',         'ar-MA': 'التكتوكة' },
        description: { fr: 'Poivrons grillés, tomates et ail',
                       'ar-MA': 'فلفل مشوي وطماطم وثوم' },
        suggested_price_mad: 25, image_url: PHOTOS.salad },
      { slug: 'salade-marocaine', name: { fr: 'Salade marocaine', 'ar-MA': 'سلطة مغربية' },
        description: { fr: 'Tomates, oignons, concombres et persil',
                       'ar-MA': 'طماطم وبصل وخيار ومعدنوس' },
        suggested_price_mad: 20, image_url: PHOTOS.salad },
      { slug: 'carottes-cumin',   name: { fr: 'Carottes au cumin', 'ar-MA': 'سلطة الجزر بالكمون' },
        description: null, suggested_price_mad: 18, image_url: PHOTOS.salad },
    ],
  },
  {
    key: 'tagines',
    name: { fr: 'Tajines', 'ar-MA': 'الطواجن' },
    items: [
      { slug: 'tagine-poulet-citron', name: { fr: 'Tajine de poulet au citron confit',  'ar-MA': 'طاجين الدجاج بالليمون المخلل' },
        description: { fr: 'Poulet mijoté aux olives vertes et citron confit',
                       'ar-MA': 'دجاج مطبوخ بالزيتون الأخضر والليمون المخلل' },
        suggested_price_mad: 75, image_url: PHOTOS.tagine },
      { slug: 'tagine-agneau-pruneaux', name: { fr: 'Tajine d’agneau aux pruneaux',     'ar-MA': 'طاجين اللحم بالبرقوق' },
        description: { fr: 'Agneau aux pruneaux, amandes et miel',
                       'ar-MA': 'لحم الضأن بالبرقوق واللوز والعسل' },
        suggested_price_mad: 95, image_url: PHOTOS.tagine },
      { slug: 'tagine-kefta-oeufs',   name: { fr: 'Tajine de kefta aux œufs',           'ar-MA': 'طاجين الكفتة بالبيض' },
        description: { fr: 'Boulettes de viande, sauce tomate et œufs pochés',
                       'ar-MA': 'كفتة في صلصة الطماطم والبيض' },
        suggested_price_mad: 70, image_url: PHOTOS.tagine },
      { slug: 'tagine-poisson',       name: { fr: 'Tajine de poisson aux légumes',      'ar-MA': 'طاجين السمك بالخضر' },
        description: null, suggested_price_mad: 80, image_url: PHOTOS.tagine },
      { slug: 'tagine-boeuf-legumes', name: { fr: 'Tajine de bœuf aux légumes',         'ar-MA': 'طاجين البقر بالخضر' },
        description: null, suggested_price_mad: 85, image_url: PHOTOS.tagine },
    ],
  },
  {
    key: 'couscous',
    name: { fr: 'Couscous', 'ar-MA': 'الكسكس' },
    items: [
      { slug: 'couscous-sept-legumes', name: { fr: 'Couscous aux sept légumes',  'ar-MA': 'كسكس بسبع خضار' },
        description: { fr: 'Le classique du vendredi : semoule et bouillon de légumes',
                       'ar-MA': 'كسكس الجمعة بالخضر' },
        suggested_price_mad: 65, image_url: PHOTOS.couscous },
      { slug: 'couscous-tfaya',        name: { fr: 'Couscous Tfaya',             'ar-MA': 'كسكس التفاية' },
        description: { fr: 'Oignons caramélisés, raisins secs et pois chiches',
                       'ar-MA': 'بصل محمر وزبيب وحمص' },
        suggested_price_mad: 70, image_url: PHOTOS.couscous },
      { slug: 'couscous-poulet',       name: { fr: 'Couscous au poulet',         'ar-MA': 'كسكس بالدجاج' },
        description: null, suggested_price_mad: 70, image_url: PHOTOS.couscous },
      { slug: 'couscous-royal',        name: { fr: 'Couscous royal',             'ar-MA': 'كسكس الملكي' },
        description: { fr: 'Bœuf, agneau, poulet et merguez',
                       'ar-MA': 'لحم بقر ولحم خروف ودجاج ومرغاز' },
        suggested_price_mad: 110, image_url: PHOTOS.couscous },
    ],
  },
  {
    key: 'grillades',
    name: { fr: 'Grillades', 'ar-MA': 'مشاوي' },
    items: [
      { slug: 'brochettes-poulet', name: { fr: 'Brochettes de poulet', 'ar-MA': 'سفود الدجاج' },
        description: null, suggested_price_mad: 60, image_url: PHOTOS.grill },
      { slug: 'brochettes-kefta',  name: { fr: 'Brochettes de kefta',  'ar-MA': 'سفود الكفتة' },
        description: { fr: 'Viande hachée épicée grillée',
                       'ar-MA': 'لحم مفروم متبل ومشوي' },
        suggested_price_mad: 55, image_url: PHOTOS.grill },
      { slug: 'brochettes-agneau', name: { fr: 'Brochettes d’agneau',  'ar-MA': 'سفود اللحم' },
        description: null, suggested_price_mad: 75, image_url: PHOTOS.grill },
      { slug: 'mechoui',           name: { fr: 'Mechoui (épaule d’agneau)', 'ar-MA': 'مشوي' },
        description: { fr: 'Agneau rôti à la marocaine, cumin et sel',
                       'ar-MA': 'لحم خروف مشوي بالكمون والملح' },
        suggested_price_mad: 130, image_url: PHOTOS.grill },
      { slug: 'sardines-grillees', name: { fr: 'Sardines grillées',    'ar-MA': 'السردين المشوي' },
        description: null, suggested_price_mad: 50, image_url: PHOTOS.grill },
    ],
  },
  {
    key: 'desserts',
    name: { fr: 'Desserts', 'ar-MA': 'الحلويات' },
    items: [
      { slug: 'pastilla-lait',    name: { fr: 'Pastilla au lait',       'ar-MA': 'بسطيلة بالحليب' },
        description: { fr: 'Feuilles croustillantes, crème au lait et amandes',
                       'ar-MA': 'بسطيلة الحليب باللوز' },
        suggested_price_mad: 40, image_url: PHOTOS.pastry },
      { slug: 'cornes-gazelle',   name: { fr: 'Cornes de gazelle',      'ar-MA': 'كعب الغزال' },
        description: null, suggested_price_mad: 25, image_url: PHOTOS.pastry },
      { slug: 'briouates-miel',   name: { fr: 'Briouates au miel',      'ar-MA': 'بريوات بالعسل' },
        description: null, suggested_price_mad: 25, image_url: PHOTOS.pastry },
      { slug: 'chebakia',         name: { fr: 'Chebakia',               'ar-MA': 'الشباكية' },
        description: { fr: 'Pâtisserie au sésame et miel, parfum d’anis',
                       'ar-MA': 'حلوى السمسم والعسل بالأنيس' },
        suggested_price_mad: 20, image_url: PHOTOS.pastry },
      { slug: 'mhencha-amandes',  name: { fr: 'M’hencha aux amandes',   'ar-MA': 'المحنشة باللوز' },
        description: null, suggested_price_mad: 30, image_url: PHOTOS.pastry },
    ],
  },
  {
    key: 'boissons',
    name: { fr: 'Boissons', 'ar-MA': 'مشروبات' },
    items: [
      { slug: 'the-menthe',  name: { fr: 'Thé à la menthe',  'ar-MA': 'أتاي بالنعناع' },
        description: { fr: 'Thé vert frais à la menthe et au sucre',
                       'ar-MA': 'أتاي أخضر بالنعناع والسكر' },
        suggested_price_mad: 15, image_url: PHOTOS.tea },
      { slug: 'cafe-arabe',  name: { fr: 'Café arabe',       'ar-MA': 'قهوة عربية' },
        description: null, suggested_price_mad: 18, image_url: PHOTOS.tea },
      { slug: 'jus-avocat',  name: { fr: 'Jus d’avocat',     'ar-MA': 'عصير الأفوكادو' },
        description: null, suggested_price_mad: 20, image_url: PHOTOS.juice },
      { slug: 'jus-mangue',  name: { fr: 'Jus de mangue',    'ar-MA': 'عصير المانگو' },
        description: null, suggested_price_mad: 22, image_url: PHOTOS.juice },
      { slug: 'jus-orange',  name: { fr: 'Jus d’orange frais', 'ar-MA': 'عصير البرتقال الطازج' },
        description: null, suggested_price_mad: 18, image_url: PHOTOS.juice },
      { slug: 'eau-minerale', name: { fr: 'Eau minérale',     'ar-MA': 'ماء معدني' },
        description: null, suggested_price_mad: 10, image_url: PHOTOS.juice },
    ],
  },
]

// Merge phase-2 video URLs (keyed by slug) into the raw template.
const videoMap = videos as Record<string, string>

export const MOROCCO_TEMPLATE: TemplateCategory[] = RAW.map(c => ({
  ...c,
  items: c.items.map(i => ({ ...i, video_url: videoMap[i.slug] ?? null })),
}))

export type TemplateItemWithVideo = TemplateItem & { video_url: string | null }

export function findTemplateItem(slug: string): { category: TemplateCategory; item: TemplateItemWithVideo } | null {
  for (const cat of MOROCCO_TEMPLATE) {
    const item = cat.items.find(i => i.slug === slug)
    if (item) return { category: cat, item: item as TemplateItemWithVideo }
  }
  return null
}
