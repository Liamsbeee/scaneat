// Curated menu template tailored from a real Moroccan restaurant card.
// Owners pick items from this list during onboarding instead of typing every
// dish from scratch. FR + AR-MA only on purpose — EN can be added by the
// owner per-item later.
//
// Photos are best-effort placeholders pulled from Unsplash food photography;
// any owner can swap their own photo from the dashboard. Video URLs are
// filled by `scripts/generate-template-media.ts` (phase 2) and merged in at
// the bottom of this module.

import videos from './morocco.videos.json'
import uploadedPhotos from './morocco.photos.json'

// Public Supabase Storage bucket — items whose slug appears in
// morocco.photos.json get their image_url overridden to use this CDN.
// Everything else falls back to the Unsplash placeholders below.
const PHOTO_CDN = 'https://rgehwmaqzcghufkbzgia.supabase.co/storage/v1/object/public/menu-template-media'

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

const PHOTOS = {
  salad:    'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&q=80&auto=format&fit=crop',
  soup:     'https://images.unsplash.com/photo-1547592180-85f173990554?w=800&q=80&auto=format&fit=crop',
  tagine:   'https://images.unsplash.com/photo-1541518763669-27fef04b14ea?w=800&q=80&auto=format&fit=crop',
  plat:     'https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=800&q=80&auto=format&fit=crop',
  pasta:    'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=800&q=80&auto=format&fit=crop',
  panini:   'https://images.unsplash.com/photo-1509722747041-616f39b57569?w=800&q=80&auto=format&fit=crop',
  lasagna:  'https://images.unsplash.com/photo-1619895092538-128341789043?w=800&q=80&auto=format&fit=crop',
  burger:   'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80&auto=format&fit=crop',
  pizza:    'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&q=80&auto=format&fit=crop',
  sandwich: 'https://images.unsplash.com/photo-1481070555726-e2fe8357725c?w=800&q=80&auto=format&fit=crop',
  dessert:  'https://images.unsplash.com/photo-1551404973-761c83cd8339?w=800&q=80&auto=format&fit=crop',
} as const

const RAW: TemplateCategory[] = [
  {
    key: 'salades',
    name: { fr: 'Salades', 'ar-MA': 'سلطات' },
    items: [
      { slug: 'salade-marocaine', name: { fr: 'Marocaine', 'ar-MA': 'سلطة مغربية' },
        description: { fr: 'Tomate, oignon, poivron vert, sauce vinaigrette',
                       'ar-MA': 'طماطم، بصل، فلفل أخضر، صلصة فينيغريت' },
        suggested_price_mad: 15, image_url: PHOTOS.salad },
      { slug: 'salade-nicoise', name: { fr: 'Niçoise', 'ar-MA': 'نيسواز' },
        description: { fr: 'Pomme de terre, carotte, riz, haricot vert, betterave, thon, oeuf, pâtes, tomate',
                       'ar-MA': 'بطاطس، جزر، أرز، فاصولياء خضراء، شمندر، تونة، بيض، معكرونة، طماطم' },
        suggested_price_mad: 25, image_url: PHOTOS.salad },
      { slug: 'salade-mexicaine', name: { fr: 'Mexicaine', 'ar-MA': 'مكسيكية' },
        description: { fr: 'Riz, maïs, thon, fromage Edam, tomate, oeuf',
                       'ar-MA': 'أرز، ذرة، تونة، جبن إيدام، طماطم، بيض' },
        suggested_price_mad: 27, image_url: PHOTOS.salad },
      { slug: 'salade-italienne', name: { fr: 'Italienne', 'ar-MA': 'إيطالية' },
        description: { fr: 'Pâtes, maïs, oeuf, thon, tomate',
                       'ar-MA': 'معكرونة، ذرة، بيض، تونة، طماطم' },
        suggested_price_mad: 27, image_url: PHOTOS.salad },
      { slug: 'salade-fruits-mer', name: { fr: 'Fruits de mer', 'ar-MA': 'مأكولات بحرية' },
        description: { fr: 'Crevettes, calamar, anchois, ponga',
                       'ar-MA': 'جمبري، كاليمار، أنشوفة، بانغا' },
        suggested_price_mad: 40, image_url: PHOTOS.salad },
      { slug: 'salade-belaouni', name: { fr: 'Belaouni', 'ar-MA': 'بلعوني' },
        description: { fr: 'Riz, carottes, pomme de terre, thon, maïs, fromage Edam, dinde fumée, pâtes, avocat, tomate',
                       'ar-MA': 'أرز، جزر، بطاطس، تونة، ذرة، جبن إيدام، ديك رومي مدخن، معكرونة، أفوكادو، طماطم' },
        suggested_price_mad: 30, image_url: PHOTOS.salad },
    ],
  },
  {
    key: 'soupes',
    name: { fr: 'Soupes', 'ar-MA': 'الحساء' },
    items: [
      { slug: 'soupe-nature',   name: { fr: 'Nature',           'ar-MA': 'حساء عادي' },
        description: null, suggested_price_mad: 14, image_url: PHOTOS.soup },
      { slug: 'soupe-fromage',  name: { fr: 'Fromage',          'ar-MA': 'حساء الجبن' },
        description: null, suggested_price_mad: 18, image_url: PHOTOS.soup },
      { slug: 'harira',         name: { fr: 'Marocaine (Harira)', 'ar-MA': 'الحريرة' },
        description: null, suggested_price_mad: 12, image_url: PHOTOS.soup },
      { slug: 'soupe-lait',     name: { fr: 'Au lait',          'ar-MA': 'حساء الحليب' },
        description: null, suggested_price_mad: 10, image_url: PHOTOS.soup },
    ],
  },
  {
    key: 'tajines',
    name: { fr: 'Tajines', 'ar-MA': 'الطواجن' },
    items: [
      { slug: 'tanjia', name: { fr: 'Tanjia', 'ar-MA': 'طنجية' },
        description: null, suggested_price_mad: 40, image_url: PHOTOS.tagine },
      { slug: 'tajine-boeuf-pruneaux', name: { fr: 'Tajine de bœuf aux pruneaux', 'ar-MA': 'طاجين البقر بالبرقوق' },
        description: null, suggested_price_mad: 38, image_url: PHOTOS.tagine },
      { slug: 'tajine-poulet-citron', name: { fr: 'Tajine de poulet au citron', 'ar-MA': 'طاجين الدجاج بالليمون' },
        description: null, suggested_price_mad: 30, image_url: PHOTOS.tagine },
      { slug: 'tajine-viande-hachee', name: { fr: 'Tajine de viande hachée', 'ar-MA': 'طاجين الكفتة' },
        description: null, suggested_price_mad: 32, image_url: PHOTOS.tagine },
      { slug: 'tajine-crevettes-pil-pil', name: { fr: 'Tajine de crevettes Pil Pil', 'ar-MA': 'طاجين الجمبري بيل بيل' },
        description: null, suggested_price_mad: 40, image_url: PHOTOS.tagine },
      { slug: 'couscous-vendredi', name: { fr: 'Couscous (chaque vendredi)', 'ar-MA': 'كسكس (كل جمعة)' },
        description: null, suggested_price_mad: 35, image_url: PHOTOS.tagine },
    ],
  },
  {
    key: 'plats',
    name: { fr: 'Plats', 'ar-MA': 'أطباق' },
    items: [
      { slug: 'emince-poulet-champignon',  name: { fr: 'Émincé poulet et champignon',         'ar-MA': 'شرائح الدجاج والفطر' },
        description: null, suggested_price_mad: 37, image_url: PHOTOS.plat },
      { slug: 'emince-boeuf-mixte',        name: { fr: 'Émincé de bœuf / mixte',              'ar-MA': 'شرائح البقر / مخلوط' },
        description: null, suggested_price_mad: 42, image_url: PHOTOS.plat },
      { slug: 'escalope-poulet-chapelure', name: { fr: 'Escalope poulet à la chapelure',      'ar-MA': 'إسكالوب الدجاج المقلي' },
        description: null, suggested_price_mad: 37, image_url: PHOTOS.plat },
      { slug: 'escalope-poulet-creme',     name: { fr: 'Escalope poulet à la crème champignon', 'ar-MA': 'إسكالوب الدجاج بكريمة الفطر' },
        description: null, suggested_price_mad: 37, image_url: PHOTOS.plat },
      { slug: 'escalope-boeuf-creme',      name: { fr: 'Escalope bœuf à la crème champignon',  'ar-MA': 'إسكالوب البقر بكريمة الفطر' },
        description: null, suggested_price_mad: 45, image_url: PHOTOS.plat },
      { slug: 'poisson-chapelure',         name: { fr: 'Poisson à la chapelure',              'ar-MA': 'السمك المقلي' },
        description: null, suggested_price_mad: 42, image_url: PHOTOS.plat },
      { slug: 'poisson-creme',             name: { fr: 'Poisson à la crème',                  'ar-MA': 'السمك بالكريمة' },
        description: null, suggested_price_mad: 42, image_url: PHOTOS.plat },
      { slug: 'fruits-mer-sautes',         name: { fr: 'Fruits de mer sautés',                'ar-MA': 'مأكولات بحرية مقلية' },
        description: null, suggested_price_mad: 45, image_url: PHOTOS.plat },
      { slug: 'brochette-poulet',          name: { fr: 'Brochette de poulet',                 'ar-MA': 'سفود الدجاج' },
        description: null, suggested_price_mad: 35, image_url: PHOTOS.plat },
      { slug: 'brochette-boeuf',           name: { fr: 'Brochette de bœuf',                   'ar-MA': 'سفود البقر' },
        description: null, suggested_price_mad: 42, image_url: PHOTOS.plat },
      { slug: 'plat-viande-hachee',        name: { fr: 'Plat viande hachée',                  'ar-MA': 'طبق الكفتة' },
        description: null, suggested_price_mad: 35, image_url: PHOTOS.plat },
      { slug: 'poulet-grille',             name: { fr: 'Poulet grillé',                       'ar-MA': 'دجاج مشوي' },
        description: null, suggested_price_mad: 30, image_url: PHOTOS.plat },
      { slug: 'grillade-mixte',            name: { fr: 'Grillade mixte',                      'ar-MA': 'مشاوي مشكلة' },
        description: null, suggested_price_mad: 50, image_url: PHOTOS.plat },
    ],
  },
  {
    key: 'pates',
    name: { fr: 'Pâtes', 'ar-MA': 'معكرونة' },
    items: [
      { slug: 'pates-bolognaise',        name: { fr: 'Bolognaise',          'ar-MA': 'بولونيز' },
        description: { fr: 'Spaghetti, tagliatelle ou penne', 'ar-MA': 'سباغيتي، تاغلياتيلي أو بيني' },
        suggested_price_mad: 30, image_url: PHOTOS.pasta },
      { slug: 'pates-fruits-mer',        name: { fr: 'Fruits de mer',       'ar-MA': 'مأكولات بحرية' },
        description: null, suggested_price_mad: 38, image_url: PHOTOS.pasta },
      { slug: 'pates-saumon',            name: { fr: 'Saumon',              'ar-MA': 'سلمون' },
        description: null, suggested_price_mad: 40, image_url: PHOTOS.pasta },
      { slug: 'pates-poulet-champignon', name: { fr: 'Poulet champignon',   'ar-MA': 'دجاج وفطر' },
        description: null, suggested_price_mad: 35, image_url: PHOTOS.pasta },
      { slug: 'pates-napolitaine',       name: { fr: 'Napolitaine',         'ar-MA': 'نابوليتان' },
        description: null, suggested_price_mad: 27, image_url: PHOTOS.pasta },
      { slug: 'pates-4-fromages',        name: { fr: '4 fromages',          'ar-MA': 'أربع أجبان' },
        description: null, suggested_price_mad: 30, image_url: PHOTOS.pasta },
      { slug: 'pates-dinde-fumee',       name: { fr: 'Dinde fumée',         'ar-MA': 'ديك رومي مدخن' },
        description: null, suggested_price_mad: 36, image_url: PHOTOS.pasta },
      { slug: 'pates-thon',              name: { fr: 'Thon',                'ar-MA': 'تونة' },
        description: null, suggested_price_mad: 35, image_url: PHOTOS.pasta },
      { slug: 'pates-belaouni',          name: { fr: 'Belaouni',            'ar-MA': 'بلعوني' },
        description: null, suggested_price_mad: 40, image_url: PHOTOS.pasta },
    ],
  },
  {
    key: 'panini',
    name: { fr: 'Panini', 'ar-MA': 'باني' },
    items: [
      { slug: 'panini-viande-hachee', name: { fr: 'Panini viande hachée', 'ar-MA': 'باني بالكفتة' },
        description: null, suggested_price_mad: 26, image_url: PHOTOS.panini },
      { slug: 'panini-poulet',        name: { fr: 'Panini poulet',        'ar-MA': 'باني بالدجاج' },
        description: null, suggested_price_mad: 24, image_url: PHOTOS.panini },
      { slug: 'panini-dinde-fumee',   name: { fr: 'Panini dinde fumée',   'ar-MA': 'باني بالديك الرومي المدخن' },
        description: null, suggested_price_mad: 25, image_url: PHOTOS.panini },
      { slug: 'panini-thon',          name: { fr: 'Panini thon',          'ar-MA': 'باني بالتونة' },
        description: null, suggested_price_mad: 23, image_url: PHOTOS.panini },
      { slug: 'panini-fruits-mer',    name: { fr: 'Panini fruits de mer', 'ar-MA': 'باني بالمأكولات البحرية' },
        description: null, suggested_price_mad: 30, image_url: PHOTOS.panini },
      { slug: 'panini-4-fromages',    name: { fr: 'Panini 4 fromages',    'ar-MA': 'باني بأربع أجبان' },
        description: null, suggested_price_mad: 22, image_url: PHOTOS.panini },
      { slug: 'panini-saumon',        name: { fr: 'Panini saumon',        'ar-MA': 'باني بالسلمون' },
        description: null, suggested_price_mad: 35, image_url: PHOTOS.panini },
    ],
  },
  {
    key: 'lasagne-gratins',
    name: { fr: 'Lasagne & Gratins', 'ar-MA': 'لازانيا وغراتان' },
    items: [
      { slug: 'lasagne-bolognaise',     name: { fr: 'Lasagne Bolognaise',     'ar-MA': 'لازانيا بولونيز' },
        description: null, suggested_price_mad: 34, image_url: PHOTOS.lasagna },
      { slug: 'lasagne-fruits-mer',     name: { fr: 'Lasagne fruits de mer',  'ar-MA': 'لازانيا بالمأكولات البحرية' },
        description: null, suggested_price_mad: 38, image_url: PHOTOS.lasagna },
      { slug: 'lasagne-thon',           name: { fr: 'Lasagne thon',           'ar-MA': 'لازانيا بالتونة' },
        description: null, suggested_price_mad: 32, image_url: PHOTOS.lasagna },
      { slug: 'lasagne-saumon',         name: { fr: 'Lasagne saumon',         'ar-MA': 'لازانيا بالسلمون' },
        description: null, suggested_price_mad: 38, image_url: PHOTOS.lasagna },
      { slug: 'lasagne-riche',          name: { fr: 'Lasagne riche',          'ar-MA': 'لازانيا غنية' },
        description: null, suggested_price_mad: 40, image_url: PHOTOS.lasagna },
      { slug: 'gratin-poulet-champignon', name: { fr: 'Gratin poulet champignon', 'ar-MA': 'غراتان الدجاج والفطر' },
        description: null, suggested_price_mad: 32, image_url: PHOTOS.lasagna },
      { slug: 'gratin-fruits-mer',      name: { fr: 'Gratin fruits de mer',   'ar-MA': 'غراتان المأكولات البحرية' },
        description: null, suggested_price_mad: 38, image_url: PHOTOS.lasagna },
      { slug: 'gratin-vegetarien',      name: { fr: 'Gratin végétarien',      'ar-MA': 'غراتان نباتي' },
        description: null, suggested_price_mad: 30, image_url: PHOTOS.lasagna },
      { slug: 'gratin-riche',           name: { fr: 'Gratin riche',           'ar-MA': 'غراتان غني' },
        description: null, suggested_price_mad: 40, image_url: PHOTOS.lasagna },
    ],
  },
  {
    key: 'burgers',
    name: { fr: 'Burgers', 'ar-MA': 'برغر' },
    items: [
      { slug: 'hamburger',     name: { fr: 'Hamburger',     'ar-MA': 'همبرغر' },
        description: null, suggested_price_mad: 23, image_url: PHOTOS.burger },
      { slug: 'cheese-burger', name: { fr: 'Cheese burger', 'ar-MA': 'تشيز برغر' },
        description: null, suggested_price_mad: 26, image_url: PHOTOS.burger },
      { slug: 'chicken-burger', name: { fr: 'Chicken burger', 'ar-MA': 'تشيكن برغر' },
        description: null, suggested_price_mad: 25, image_url: PHOTOS.burger },
      { slug: 'fish-burger',   name: { fr: 'Fish burger',   'ar-MA': 'فيش برغر' },
        description: null, suggested_price_mad: 30, image_url: PHOTOS.burger },
      { slug: 'egg-burger',    name: { fr: 'Egg burger',    'ar-MA': 'إيغ برغر' },
        description: null, suggested_price_mad: 28, image_url: PHOTOS.burger },
      { slug: 'mixte-burger',  name: { fr: 'Mixte burger',  'ar-MA': 'ميكس برغر' },
        description: null, suggested_price_mad: 32, image_url: PHOTOS.burger },
      { slug: 'big-burger',    name: { fr: 'Big burger',    'ar-MA': 'بيغ برغر' },
        description: null, suggested_price_mad: 35, image_url: PHOTOS.burger },
    ],
  },
  {
    key: 'pizza',
    name: { fr: 'Pizza', 'ar-MA': 'بيتزا' },
    items: [
      { slug: 'pizza-margarita', name: { fr: 'Pizza Margarita', 'ar-MA': 'بيتزا مارغريتا' },
        description: { fr: 'Sauce tomate, mozzarella', 'ar-MA': 'صلصة الطماطم، موزاريلا' },
        suggested_price_mad: 22, image_url: PHOTOS.pizza },
      { slug: 'pizza-4-fromages', name: { fr: 'Pizza 4 fromages', 'ar-MA': 'بيتزا بأربع أجبان' },
        description: { fr: 'Sauce tomate, mozzarella, fromage Edam, ricotta',
                       'ar-MA': 'صلصة الطماطم، موزاريلا، إيدام، ريكوتا' },
        suggested_price_mad: 30, image_url: PHOTOS.pizza },
      { slug: 'pizza-viande-hachee', name: { fr: 'Pizza viande hachée', 'ar-MA': 'بيتزا بالكفتة' },
        description: { fr: 'Sauce tomate, mozzarella, viande hachée, champignon, 3 poivrons, olives',
                       'ar-MA': 'صلصة الطماطم، موزاريلا، كفتة، فطر، ٣ فلفل، زيتون' },
        suggested_price_mad: 37, image_url: PHOTOS.pizza },
      { slug: 'pizza-poulet', name: { fr: 'Pizza poulet', 'ar-MA': 'بيتزا بالدجاج' },
        description: { fr: 'Sauce tomate, mozzarella, poulet, champignon, 3 poivrons, olives',
                       'ar-MA': 'صلصة الطماطم، موزاريلا، دجاج، فطر، ٣ فلفل، زيتون' },
        suggested_price_mad: 34, image_url: PHOTOS.pizza },
      { slug: 'pizza-thon', name: { fr: 'Pizza thon', 'ar-MA': 'بيتزا بالتونة' },
        description: { fr: 'Sauce tomate, mozzarella, thon, 3 poivrons, olives',
                       'ar-MA': 'صلصة الطماطم، موزاريلا، تونة، ٣ فلفل، زيتون' },
        suggested_price_mad: 34, image_url: PHOTOS.pizza },
      { slug: 'pizza-fruits-mer', name: { fr: 'Pizza fruits de mer', 'ar-MA': 'بيتزا بالمأكولات البحرية' },
        description: { fr: 'Sauce tomate, mozzarella, crevettes, calamar, 3 poivrons, olives',
                       'ar-MA': 'صلصة الطماطم، موزاريلا، جمبري، كاليمار، ٣ فلفل، زيتون' },
        suggested_price_mad: 44, image_url: PHOTOS.pizza },
      { slug: 'pizza-saumon', name: { fr: 'Pizza saumon', 'ar-MA': 'بيتزا بالسلمون' },
        description: { fr: 'Sauce blanche, champignon, mozzarella, saumon, basilic',
                       'ar-MA': 'صلصة بيضاء، فطر، موزاريلا، سلمون، حبق' },
        suggested_price_mad: 46, image_url: PHOTOS.pizza },
      { slug: 'pizza-epinards', name: { fr: 'Pizza épinards', 'ar-MA': 'بيتزا بالسبانخ' },
        description: { fr: 'Crème fraîche, mozzarella, épinards, oeuf',
                       'ar-MA': 'كريما طازجة، موزاريلا، سبانخ، بيض' },
        suggested_price_mad: 28, image_url: PHOTOS.pizza },
      { slug: 'pizza-vegetarienne', name: { fr: 'Pizza végétarienne', 'ar-MA': 'بيتزا نباتية' },
        description: { fr: 'Sauce tomate, mozzarella, aubergine, haricots, 3 poivrons, oignon, champignon',
                       'ar-MA': 'صلصة الطماطم، موزاريلا، باذنجان، فاصولياء، ٣ فلفل، بصل، فطر' },
        suggested_price_mad: 28, image_url: PHOTOS.pizza },
      { slug: 'pizza-calzon', name: { fr: 'Pizza Calzone', 'ar-MA': 'بيتزا كالزون' },
        description: { fr: 'Sauce tomate, mozzarella, viande hachée, dinde fumée, oeuf',
                       'ar-MA': 'صلصة الطماطم، موزاريلا، كفتة، ديك رومي مدخن، بيض' },
        suggested_price_mad: 40, image_url: PHOTOS.pizza },
      { slug: 'pizza-belaouni', name: { fr: 'Pizza Belaouni', 'ar-MA': 'بيتزا بلعوني' },
        description: { fr: 'Sauce tomate, mozzarella, crevettes, calamar, anchois, viande hachée, dinde fumée, olives, 3 poivrons',
                       'ar-MA': 'صلصة الطماطم، موزاريلا، جمبري، كاليمار، أنشوفة، كفتة، ديك رومي، زيتون، ٣ فلفل' },
        suggested_price_mad: 48, image_url: PHOTOS.pizza },
    ],
  },
  {
    key: 'sandwich-libanais',
    name: { fr: 'Sandwich Libanais', 'ar-MA': 'ساندويش لبناني' },
    items: [
      { slug: 'sandwich-viande-hachee', name: { fr: 'Sandwich viande hachée', 'ar-MA': 'ساندويش بالكفتة' },
        description: null, suggested_price_mad: 26, image_url: PHOTOS.sandwich },
      { slug: 'sandwich-poulet',        name: { fr: 'Sandwich poulet',        'ar-MA': 'ساندويش بالدجاج' },
        description: null, suggested_price_mad: 24, image_url: PHOTOS.sandwich },
      { slug: 'sandwich-dinde-fumee',   name: { fr: 'Sandwich dinde fumée',   'ar-MA': 'ساندويش بالديك الرومي المدخن' },
        description: null, suggested_price_mad: 26, image_url: PHOTOS.sandwich },
      { slug: 'sandwich-thon',          name: { fr: 'Sandwich thon',          'ar-MA': 'ساندويش بالتونة' },
        description: null, suggested_price_mad: 24, image_url: PHOTOS.sandwich },
      { slug: 'sandwich-fruits-mer',    name: { fr: 'Sandwich fruits de mer', 'ar-MA': 'ساندويش بالمأكولات البحرية' },
        description: null, suggested_price_mad: 30, image_url: PHOTOS.sandwich },
      { slug: 'sandwich-mixte',         name: { fr: 'Sandwich mixte',         'ar-MA': 'ساندويش مخلوط' },
        description: null, suggested_price_mad: 30, image_url: PHOTOS.sandwich },
      { slug: 'sandwich-saumon',        name: { fr: 'Sandwich saumon',        'ar-MA': 'ساندويش بالسلمون' },
        description: null, suggested_price_mad: 35, image_url: PHOTOS.sandwich },
      { slug: 'sandwich-belaouni',      name: { fr: 'Sandwich Belaouni',      'ar-MA': 'ساندويش بلعوني' },
        description: null, suggested_price_mad: 28, image_url: PHOTOS.sandwich },
    ],
  },
  {
    key: 'desserts',
    name: { fr: 'Desserts', 'ar-MA': 'الحلويات' },
    items: [
      { slug: 'chocolat-glace',  name: { fr: 'Chocolat glacé',           'ar-MA': 'شوكولاتة مثلجة' },
        description: null, suggested_price_mad: 18, image_url: PHOTOS.dessert },
      { slug: 'nougat-glace',    name: { fr: 'Nougat glacé',             'ar-MA': 'نوغا مثلجة' },
        description: null, suggested_price_mad: 20, image_url: PHOTOS.dessert },
      { slug: 'salade-fruits',   name: { fr: 'Salade de fruits',         'ar-MA': 'سلطة فواكه' },
        description: { fr: 'Avec orange ou yaourt', 'ar-MA': 'بالبرتقال أو الزبادي' },
        suggested_price_mad: 20, image_url: PHOTOS.dessert },
      { slug: 'orange-cannelle', name: { fr: 'Orange à la cannelle',     'ar-MA': 'برتقال بالقرفة' },
        description: null, suggested_price_mad: 12, image_url: PHOTOS.dessert },
    ],
  },
]

// Merge AI-generated photo overrides + phase-2 video URLs (both keyed by slug)
// into the raw template. Photos: if the slug is listed in morocco.photos.json,
// swap the Unsplash placeholder for the Supabase CDN URL.
const videoMap = videos as Record<string, string>
const photoSlugs = new Set(uploadedPhotos as string[])

export const MOROCCO_TEMPLATE: TemplateCategory[] = RAW.map(c => ({
  ...c,
  items: c.items.map(i => ({
    ...i,
    image_url: photoSlugs.has(i.slug) ? `${PHOTO_CDN}/${i.slug}.png` : i.image_url,
    video_url: videoMap[i.slug] ?? null,
  })),
}))

export type TemplateItemWithVideo = TemplateItem & { video_url: string | null }

export function findTemplateItem(slug: string): { category: TemplateCategory; item: TemplateItemWithVideo } | null {
  for (const cat of MOROCCO_TEMPLATE) {
    const item = cat.items.find(i => i.slug === slug)
    if (item) return { category: cat, item: item as TemplateItemWithVideo }
  }
  return null
}
