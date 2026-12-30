/**
 * GrossHub - Baseline Data & Configuration
 * 24+ curated local grocery products, categories, coupons, and initial seed data for Agartala, Tripura.
 */

const DEFAULT_SHOP_CONFIG = {
  shopName: "GrossHub",
  tagline: "Agartala's Favorite Local Grocery Express",
  taglineSub: "Fresh Essentials Delivered in 30-45 Minutes",
  address: "Battala, Agartala, Tripura - 799001",
  phone1: "9862272399",
  phone2: "6009430922",
  whatsappNumber: "919862272399",
  whatsappFallback: "916009430922",
  whatsappNotifications: {
    enabled: true,
    targetPhone: "919862272399",
    ntfyTopic: "",
    ntfyServer: "https://ntfy.sh",
    callMeBotApiKey: "",
    webhookUrl: "",
    autoOpenDirectWa: false,
    soundAlert: true
  },
  openingHours: "8:00 AM - 10:00 PM",
  deliveryCharge: 30,
  freeDeliveryThreshold: 499,
  currency: "₹",
  adminPassword: "grosshub123",
  riderPin: "rider123",
  riderPassword: "rider123",
  riders: [],
  upiId: "9862272399@upi",
  serviceStatus: "open", // 'open' or 'closed'
  estimatedDeliveryTime: "30-45 mins",
  storeLocation: {
    name: "Battala, Agartala",
    address: "Battala, Agartala, Tripura - 799001",
    lat: 23.8245,
    lng: 91.2760
  },
  distanceTiers: [
    { id: "tier_1", maxKm: 2, fee: 15, label: "0 - 2 km (Local)", desc: "Battala, Melarmath, Dashamighat, Bhattapukur" },
    { id: "tier_2", maxKm: 5, fee: 30, label: "2 - 5 km (City Core)", desc: "Melarmath, Banamalipur, Ramnagar, Math Chowmuhani" },
    { id: "tier_3", maxKm: 8, fee: 50, label: "5 - 8 km (Extended City)", desc: "Kunjaban, GB Hospital, Indranagar, Amtali" },
    { id: "tier_4", maxKm: 12, fee: 75, label: "8 - 12 km (Suburbs)", desc: "Khayerpur, Ranirbazar, New Capital Complex" },
    { id: "tier_5", maxKm: 999, fee: 100, label: "12+ km (Outskirts)", desc: "Jirania, Sekerkote, Airport Zone" }
  ],
  uberDeliveryPricing: {
    enabled: true,
    modelName: "Uber Delivery Rider Fare",
    baseFare: 20,       // ₹20 standard base dispatch/pickup fare
    perKmRate: 10,      // ₹10 per km
    minFare: 25,        // ₹25 minimum rider delivery fare
    freeDeliveryThreshold: 499, // Store-sponsored free delivery for orders >= ₹499
    freeDeliveryMaxKm: 5        // Free delivery covers up to 5 km from hub
  },
  firebaseConfig: {
    enabled: true,
    apiKey: "AIzaSyANKDnPCH3cUv83qY6XVS0QkFrBgMY_Eyk",
    authDomain: "grosshub-ad4e7.firebaseapp.com",
    projectId: "grosshub-ad4e7",
    storageBucket: "grosshub-ad4e7.firebasestorage.app",
    messagingSenderId: "633572531511",
    appId: "1:633572531511:web:a9610953fad1dcc5d5ceb2",
    measurementId: "G-7L6Y21EX4Z"
  }
};

const CATEGORIES = [
  { id: "all", name: "All Items", icon: "🛒" },
  { id: "rice-atta", name: "Rice & Atta", icon: "🌾" },
  { id: "dal-pulses", name: "Dal & Pulses", icon: "🥣" },
  { id: "oils-ghee", name: "Cooking Oils & Ghee", icon: "🫗" },
  { id: "spices-masala", name: "Spices & Masalas", icon: "🌶️" },
  { id: "dairy-breakfast", name: "Dairy & Breakfast", icon: "🥛" },
  { id: "tea-snacks", name: "Tea & Snacks", icon: "☕" },
  { id: "beverages", name: "Beverages", icon: "🥤" },
  { id: "ice-creams", name: "Ice Creams", icon: "🍦" },
  { id: "cleaning-home", name: "Cleaning & Home", icon: "🧼" },
  { id: "fresh-produce", name: "Fresh Produce", icon: "🥬" }
];

const DEFAULT_COUPONS = [
  {
    code: "WELCOME50",
    description: "₹50 OFF on orders above ₹399",
    type: "flat",
    discount: 50,
    minOrder: 399
  },
  {
    code: "GROSS10",
    description: "10% OFF up to ₹100",
    type: "percentage",
    discount: 10,
    maxDiscount: 100,
    minOrder: 299
  },
  {
    code: "FREEDEL",
    description: "Free Delivery on any order",
    type: "free_delivery",
    discount: 30,
    minOrder: 199
  }
];

const DEFAULT_PRODUCTS = [
  // Rice & Atta
  {
    id: 1,
    name: "Premium Miniket Rice",
    category: "rice-atta",
    categoryName: "Rice & Atta",
    unit: "1 kg pack",
    price: 58,
    mrp: 68,
    emoji: "🍚",
    image: "images/products/miniket-rice.jpg",
    badge: "Bestseller",
    description: "Silky, long-grain Miniket rice. Perfect for daily family meals.",
    inStock: true,
    stockQty: 85
  },
  {
    id: 2,
    name: "Gobindobhog Aromatic Rice",
    category: "rice-atta",
    categoryName: "Rice & Atta",
    unit: "1 kg pack",
    price: 115,
    mrp: 135,
    emoji: "🌾",
    image: "images/products/gobindobhog-rice.jpg",
    badge: "Festive Special",
    description: "Fragrant short-grain Gobindobhog rice, ideal for payesh and khichuri.",
    inStock: true,
    stockQty: 40
  },
  {
    id: 3,
    name: "Chakki Fresh Whole Wheat Atta",
    category: "rice-atta",
    categoryName: "Rice & Atta",
    unit: "5 kg bag",
    price: 215,
    mrp: 245,
    emoji: "🌾",
    image: "images/products/wheat-atta.jpg",
    badge: "Value Pack",
    description: "100% whole wheat stone ground flour for soft, fluffy rotis.",
    inStock: true,
    stockQty: 30
  },
  {
    id: 4,
    name: "Suji (Semolina / Rawa)",
    category: "rice-atta",
    categoryName: "Rice & Atta",
    unit: "500g pack",
    price: 38,
    mrp: 45,
    emoji: "🥣",
    image: "images/products/suji-rawa.jpg",
    badge: "",
    description: "Crispy grain suji for sweet halwa, upma, and breakfast snacks.",
    inStock: true,
    stockQty: 50
  },

  // Dal & Pulses
  {
    id: 5,
    name: "Yellow Toor Dal (Arhar)",
    category: "dal-pulses",
    categoryName: "Dal & Pulses",
    unit: "1 kg pack",
    price: 142,
    mrp: 165,
    emoji: "🥣",
    image: "images/products/toor-dal.jpg",
    badge: "Essential",
    description: "Unpolished, protein-rich Arhar dal. Rich flavor and quick cooking.",
    inStock: true,
    stockQty: 60
  },
  {
    id: 6,
    name: "Red Masoor Dal (Split)",
    category: "dal-pulses",
    categoryName: "Dal & Pulses",
    unit: "1 kg pack",
    price: 98,
    mrp: 115,
    emoji: "🍲",
    image: "images/products/masoor-dal.jpg",
    badge: "Popular",
    description: "Quick cooking Masoor dal, high in dietary fiber and essential iron.",
    inStock: true,
    stockQty: 75
  },
  {
    id: 7,
    name: "Yellow Moong Dal (Dhuli)",
    category: "dal-pulses",
    categoryName: "Dal & Pulses",
    unit: "1 kg pack",
    price: 125,
    mrp: 145,
    emoji: "🥣",
    image: "images/products/moong-dal.jpg",
    badge: "",
    description: "Easily digestible, high-protein yellow moong lentils.",
    inStock: true,
    stockQty: 45
  },
  {
    id: 8,
    name: "Kabuli Chana (Big Chickpeas)",
    category: "dal-pulses",
    categoryName: "Dal & Pulses",
    unit: "500g pack",
    price: 78,
    mrp: 90,
    emoji: "🧆",
    image: "images/products/kabuli-chana.jpg",
    badge: "",
    description: "Large bold grain chickpeas, delicious for Chana Masala and curries.",
    inStock: true,
    stockQty: 35
  },

  // Cooking Oils & Ghee
  {
    id: 9,
    name: "Pure Kachi Ghani Mustard Oil",
    category: "oils-ghee",
    categoryName: "Cooking Oils & Ghee",
    unit: "1 Liter bottle",
    price: 154,
    mrp: 175,
    emoji: "🫗",
    image: "images/products/mustard-oil.jpg",
    badge: "Agartala Favorite",
    description: "Authentic cold-pressed pungent mustard oil for traditional Bengali & local dishes.",
    inStock: true,
    stockQty: 90
  },
  {
    id: 10,
    name: "Refined Sunflower Cooking Oil",
    category: "oils-ghee",
    categoryName: "Cooking Oils & Ghee",
    unit: "1 Liter pouch",
    price: 142,
    mrp: 160,
    emoji: "🌻",
    image: "images/products/sunflower-oil.jpg",
    badge: "Light & Hearty",
    description: "Fortified with Vitamins A & D, low absorb sunflower oil for frying.",
    inStock: true,
    stockQty: 55
  },
  {
    id: 11,
    name: "Pure Danedar Cow Ghee",
    category: "oils-ghee",
    categoryName: "Cooking Oils & Ghee",
    unit: "500 ml jar",
    price: 325,
    mrp: 360,
    emoji: "🧈",
    image: "images/products/cow-ghee.jpg",
    badge: "Pure Ghee",
    description: "Golden granular aromatic cow ghee made with traditional churning.",
    inStock: true,
    stockQty: 25
  },

  // Spices & Masalas
  {
    id: 12,
    name: "Pure Turmeric Powder (Haldi)",
    category: "spices-masala",
    categoryName: "Spices & Masalas",
    unit: "200g pack",
    price: 48,
    mrp: 58,
    emoji: "🟡",
    image: "images/products/turmeric-powder.jpg",
    badge: "100% Pure",
    description: "High-curcumin golden turmeric ground from select Salem fingers.",
    inStock: true,
    stockQty: 70
  },
  {
    id: 13,
    name: "Kashmiri Red Chilli Powder",
    category: "spices-masala",
    categoryName: "Spices & Masalas",
    unit: "200g pack",
    price: 65,
    mrp: 78,
    emoji: "🌶️",
    image: "images/products/red-chilli-powder.jpg",
    badge: "Rich Color",
    description: "Imparts natural vibrant red hue with mild, pleasant heat to curries.",
    inStock: true,
    stockQty: 60
  },
  {
    id: 14,
    name: "Panch Phoron (Bengali 5-Spice Blend)",
    category: "spices-masala",
    categoryName: "Spices & Masalas",
    unit: "100g pack",
    price: 32,
    mrp: 40,
    emoji: "🌿",
    image: "images/products/panch-phoron.jpg",
    badge: "Local Special",
    description: "Classic blend of cumin, brown mustard, fenugreek, nigella, and fennel seeds.",
    inStock: true,
    stockQty: 40
  },
  {
    id: 15,
    name: "Iodized Crystal Table Salt",
    category: "spices-masala",
    categoryName: "Spices & Masalas",
    unit: "1 kg packet",
    price: 24,
    mrp: 28,
    emoji: "🧂",
    image: "images/products/table-salt.jpg",
    badge: "Daily Need",
    description: "Vacuum evaporated iodized table salt for healthy daily consumption.",
    inStock: true,
    stockQty: 120
  },

  // Dairy & Breakfast
  {
    id: 16,
    name: "Fresh Toned Milk Pouch",
    category: "dairy-breakfast",
    categoryName: "Dairy & Breakfast",
    unit: "500 ml pouch",
    price: 32,
    mrp: 32,
    emoji: "🥛",
    image: "images/products/milk-pouch.jpg",
    badge: "Fresh Today",
    description: "Pasteurized, homogenized toned milk delivered cold and fresh every morning.",
    inStock: true,
    stockQty: 60
  },
  {
    id: 17,
    name: "Fresh Paneer (Cottage Cheese)",
    category: "dairy-breakfast",
    categoryName: "Dairy & Breakfast",
    unit: "200g block",
    price: 85,
    mrp: 95,
    emoji: "🧀",
    image: "images/products/paneer.jpg",
    badge: "Rich & Soft",
    description: "Velvety fresh malai paneer, perfect for curry, matar paneer, or tikka.",
    inStock: true,
    stockQty: 30
  },
  {
    id: 18,
    name: "Farm Fresh Brown Eggs",
    category: "dairy-breakfast",
    categoryName: "Dairy & Breakfast",
    unit: "Tray of 6 eggs",
    price: 48,
    mrp: 55,
    emoji: "🥚",
    image: "images/products/brown-eggs.jpg",
    badge: "Protein Rich",
    description: "Naturally enriched farm-fresh brown eggs with golden yolks.",
    inStock: true,
    stockQty: 50
  },
  {
    id: 19,
    name: "Rolled Oats Breakfast Cereal",
    category: "dairy-breakfast",
    categoryName: "Dairy & Breakfast",
    unit: "500g pouch",
    price: 95,
    mrp: 110,
    emoji: "🥣",
    image: "images/products/rolled-oats.jpg",
    badge: "Healthy Choice",
    description: "100% whole grain rolled oats rich in soluble beta-glucan fiber.",
    inStock: true,
    stockQty: 35
  },

  // Tea & Snacks
  {
    id: 20,
    name: "Tripura Gold Strong CTC Tea",
    category: "tea-snacks",
    categoryName: "Tea & Snacks",
    unit: "250g box",
    price: 130,
    mrp: 150,
    emoji: "☕",
    image: "images/products/tripura-tea.jpg",
    badge: "Tripura Heritage",
    description: "Directly sourced rich, robust CTC blend from Tripura's lush tea gardens.",
    inStock: true,
    stockQty: 65
  },
  {
    id: 21,
    name: "Crispy Marie Light Biscuits Combo",
    category: "tea-snacks",
    categoryName: "Tea & Snacks",
    unit: "Combo of 2 (300g)",
    price: 45,
    mrp: 55,
    emoji: "🍪",
    image: "images/products/marie-biscuits.jpg",
    badge: "Tea Time",
    description: "Crispy, baked tea biscuits packed with essential vitamins.",
    inStock: true,
    stockQty: 80
  },
  {
    id: 22,
    name: "Salted Roasted Peanuts (Moongfali)",
    category: "tea-snacks",
    categoryName: "Tea & Snacks",
    unit: "200g pouch",
    price: 40,
    mrp: 50,
    emoji: "🥜",
    image: "images/products/roasted-peanuts.jpg",
    badge: "Crispy",
    description: "Lightly salted crunchy roasted peanuts. Zero trans fat.",
    inStock: true,
    stockQty: 45
  },

  // Cleaning & Home
  {
    id: 23,
    name: "Lemon Fresh Dishwash Gel & Scrubber",
    category: "cleaning-home",
    categoryName: "Cleaning & Home",
    unit: "500 ml bottle",
    price: 95,
    mrp: 115,
    emoji: "🧼",
    image: "images/products/dishwash-gel.jpg",
    badge: "Tough on Grease",
    description: "Concentrated lime dish gel with anti-bacterial active degreasers.",
    inStock: true,
    stockQty: 45
  },
  {
    id: 24,
    name: "Advanced Laundry Detergent Powder",
    category: "cleaning-home",
    categoryName: "Cleaning & Home",
    unit: "1 kg value pack",
    price: 118,
    mrp: 140,
    emoji: "🫧",
    image: "images/products/laundry-detergent.jpg",
    badge: "Bright Whites",
    description: "Powerful enzyme stain remover suitable for machine and bucket wash.",
    inStock: true,
    stockQty: 50
  },

  // Fresh Produce
  {
    id: 25,
    name: "Fresh Local Potatoes (Jyoti)",
    category: "fresh-produce",
    categoryName: "Fresh Produce",
    unit: "1 kg net",
    price: 28,
    mrp: 35,
    emoji: "🥔",
    image: "images/products/potatoes.jpg",
    badge: "Farm Fresh",
    description: "Clean, firm fresh local potatoes. Daily kitchen essential.",
    inStock: true,
    stockQty: 100
  },
  {
    id: 26,
    name: "Fresh Red Onions (Nashik)",
    category: "fresh-produce",
    categoryName: "Fresh Produce",
    unit: "1 kg net",
    price: 36,
    mrp: 45,
    emoji: "🧅",
    image: "images/products/red-onions.jpg",
    badge: "Fresh Batch",
    description: "Crisp, pungent red onions, hand-sorted for uniform size and freshness.",
    inStock: true,
    stockQty: 80
  },
  {
    id: 27,
    name: "Fresh Country Ginger (Ada)",
    category: "fresh-produce",
    categoryName: "Fresh Produce",
    unit: "250g pack",
    price: 35,
    mrp: 42,
    emoji: "🫚",
    image: "images/products/fresh-ginger.jpg",
    badge: "Aromatic",
    description: "Fragrant, spicy hill ginger freshly harvested from local Tripura farms.",
    inStock: true,
    stockQty: 40
  },

  // Beverages
  {
    id: 28,
    name: "Thums Up Charged Soft Drink",
    category: "beverages",
    categoryName: "Beverages",
    unit: "750 ml bottle",
    price: 40,
    mrp: 45,
    emoji: "🥤",
    image: "images/products/thums-up.jpg",
    badge: "Chilled Express",
    description: "Strong, fizzy and refreshing carbonated cola beverage. Best served ice-cold.",
    inStock: true,
    stockQty: 40
  },
  {
    id: 29,
    name: "Frooti Fresh 'N' Juicy Mango Drink",
    category: "beverages",
    categoryName: "Beverages",
    unit: "600 ml bottle",
    price: 38,
    mrp: 42,
    emoji: "🥭",
    image: "images/products/mango-drink.jpg",
    badge: "Kids Favorite",
    description: "Made from real ripe mango pulp for an authentic rich sweet mango burst.",
    inStock: true,
    stockQty: 45
  },

  // Ice Creams
  {
    id: 30,
    name: "Amul Vanilla Magic Ice Cream Tub",
    category: "ice-creams",
    categoryName: "Ice Creams",
    unit: "500 ml tub",
    price: 95,
    mrp: 110,
    emoji: "🍨",
    image: "images/products/vanilla-tub.jpg",
    badge: "Cold Chain Safe",
    description: "Rich, creamy vanilla ice cream prepared with pure milk solids and dairy cream.",
    inStock: true,
    stockQty: 25
  },
  {
    id: 31,
    name: "Kwality Wall's Chocolate Cornetto",
    category: "ice-creams",
    categoryName: "Ice Creams",
    unit: "105 ml cone",
    price: 45,
    mrp: 50,
    emoji: "🍦",
    image: "images/products/choco-cone.jpg",
    badge: "Express Chilled",
    description: "Crispy waffle cone layered with creamy chocolate ice cream and topped with crunchy nuts.",
    inStock: true,
    stockQty: 30
  }
];

// Orders are created dynamically by customers
const INITIAL_SEED_ORDERS = [];
