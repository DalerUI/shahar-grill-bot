import { Category, Product } from '../utils/storeLogic';

export const CATEGORIES: Category[] = [
  'Barchasi',
  'Burgerlar',
  'Pitsa',
  'Ichimliklar',
  'Combo',
];

export const PROMO_BANNERS: {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  targetCategory: Category;
  image: string;
}[] = [
  {
    id: 'combo-offer',
    eyebrow: 'Kunduzgi taklif',
    title: 'Combo to‘plamlar 20% gacha tejamkor',
    subtitle: '120 000 so‘mdan yuqori buyurtmalarda bepul yetkazish',
    targetCategory: 'Combo',
    image: '/src/assets/images/combo_feast_box_1797686883106.jpg',
  },
  {
    id: 'pizza-oven',
    eyebrow: 'Tosh pechda pishirilgan',
    title: 'Issiq Pepperoni va 4 pishloq pitsalari',
    subtitle: '25 daqiqa ichida issiq holda eshigingizgacha',
    targetCategory: 'Pitsa',
    image: '/src/assets/images/pizza_pepperoni_1797686883121.jpg',
  },
];

export const MENU_PRODUCTS: Product[] = [
  {
    id: 1,
    name: 'Double Smash Burger',
    category: 'Burgerlar',
    weight: '310 g',
    prepTime: '15 daq',
    price: 48_000,
    description:
      'Ikki qavatli shirali mol go‘shti kotleti, eritilgan chedder pishlog‘i, karamellashgan piyoz, tuzlangan bodring va maxsus uyda tayyorlangan sous yumshoq briosh bulochkada.',
    ingredients: ['Mol go‘shti', 'Chedder', 'Karamel piyoz', 'Bodring', 'Briosh'],
    image: '/src/assets/images/burger_double_smash_1797686883202.jpg',
  },
  {
    id: 2,
    name: 'Crispy BBQ Chicken',
    category: 'Burgerlar',
    weight: '285 g',
    prepTime: '14 daq',
    price: 42_000,
    description:
      'Qarsildoq oltinrang tovuq filesi, tutunli BBQ glazuri, yangi aysberg salati va qaymoqli koleslou sousi kunjutli briosh bulochkada.',
    ingredients: ['Tovuq filesi', 'BBQ sous', 'Koleslou', 'Aysberg', 'Briosh'],
    image: '/src/assets/images/burger_crispy_chicken_1797686883431.jpg',
  },
  {
    id: 3,
    name: 'Pepperoni Wood-Fired',
    category: 'Pitsa',
    weight: '460 g',
    prepTime: '20 daq',
    price: 79_000,
    description:
      'Xamirturushli yupqa xamir, pishirilgan pomidor sousi, mozzarella, qarsildoq pepperoni halqalari va yangi rayhon barglari.',
    ingredients: ['Mozzarella', 'Pepperoni', 'Pomidor sousi', 'Rayhon'],
    image: '/src/assets/images/pizza_pepperoni_1797686883121.jpg',
  },
  {
    id: 4,
    name: 'Quattro Formaggi',
    category: 'Pitsa',
    weight: '440 g',
    prepTime: '20 daq',
    price: 84_000,
    description:
      'To‘rt xil pishloq uyg‘unligi: mozzarella, gorgonzola, parmezan qirindisi va yumshoq krem pishloq, timyan va maydalangan qora murch bilan.',
    ingredients: ['Mozzarella', 'Gorgonzola', 'Parmezan', 'Timyan'],
    image: '/src/assets/images/pizza_quattro_formaggi_1797686882688.jpg',
  },
  {
    id: 5,
    name: 'Rezavorli Limonad',
    category: 'Ichimliklar',
    weight: '400 ml',
    prepTime: '5 daq',
    price: 24_000,
    description:
      'Yangi malina, qizil apelsin bo‘laklari, gazlangan mineral suv, tiniq muz kubiklari va yalpiz yaproqlaridan tayyorlangan sovuq limonad.',
    ingredients: ['Malina', 'Qizil apelsin', 'Yalpiz', 'Muz', 'Mineral suv'],
    image: '/src/assets/images/drink_citrus_berry_1797686883246.jpg',
  },
  {
    id: 6,
    name: 'Muzdek Yalpizli Mojito',
    category: 'Ichimliklar',
    weight: '400 ml',
    prepTime: '5 daq',
    price: 22_000,
    description:
      'Siquvchi yangi laym sharbati, ezilgan yalpiz barglari, qamish shakari siropi va muzdek gazlangan suv bilan tetiklantiruvchi ichimlik.',
    ingredients: ['Laym', 'Yalpiz', 'Qamish siropi', 'Muz', 'Soda'],
    artVariant: 'mojito',
  },
  {
    id: 7,
    name: 'Shahar Grill Combo',
    category: 'Combo',
    weight: '1 kishilik',
    prepTime: '16 daq',
    price: 69_000,
    description:
      'Double Smash Burger, oltinrang ziravorlangan kartoshka fri, sarimsoqli qaymoq sousi va 400 ml muzdek ichimlik bitta qutida.',
    ingredients: ['Double Smash', 'Kartoshka fri', 'Dip sous', 'Ichimlik'],
    image: '/src/assets/images/combo_feast_box_1797686883106.jpg',
  },
  {
    id: 8,
    name: 'Do‘stlar Seti (2 kishi)',
    category: 'Combo',
    weight: '2 kishilik',
    prepTime: '22 daq',
    price: 135_000,
    description:
      'Pepperoni pitsa (30 sm), Crispy BBQ Chicken burger, 2 porsiya kartoshka fri va 2 ta muzdek ichimlik bilan bepul yetkazishga ega to‘plam.',
    ingredients: ['Pepperoni 30 sm', 'BBQ Chicken', '2× Fri', '2× Ichimlik'],
    artVariant: 'friends_set',
  },
];

export const WINDOWS_SETUP_STEPS = [
  {
    step: '01',
    title: 'Muhitni tayyorlash va paketlarni o‘rnatish',
    command: 'python -m venv venv && venv\\Scripts\\activate && pip install -r requirements.txt',
    note: 'Python 3.10+ o‘rnatilgan bo‘lishi kerak. .env.example faylini .env nomi bilan nusxalang va BOT_TOKEN hamda ADMIN_ID ni kiriting.',
  },
  {
    step: '02',
    title: 'Cloudflare Tunnel orqali HTTPS havola olish',
    command: 'cloudflared tunnel --url http://localhost:8000',
    note: 'Chiqgan https://....trycloudflare.com manzilini nusxalab, .env faylidagi WEBAPP_URL= qatoriga yozing.',
  },
  {
    step: '03',
    title: 'Server va Telegram botni ishga tushirish',
    command: 'python server.py',
    note: 'FastAPI va aiogram 3.x bitta event-loop da ishga tushadi hamda chap pastdagi "🛍 Do‘kon" Menu Button ni avtomatik o‘rnatadi.',
  },
  {
    step: '04',
    title: '@BotFather orqali Menu Button tekshirish',
    command: '/mybots → Bot → Bot Settings → Menu Button',
    note: 'Agar qo‘lda sozlamoqchi bo‘lsangiz, Configure menu button bo‘limiga Cloudflare HTTPS havolasini va "🛍 Do‘kon" nomini kiriting.',
  },
];
