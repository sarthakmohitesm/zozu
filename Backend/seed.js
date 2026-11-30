const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/babyglow';

const productSchema = new mongoose.Schema({
  productId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  brand: { type: String, required: true },
  category: { type: String, required: true },
  price: { type: Number, required: true },
  originalPrice: { type: Number },
  discount: { type: String },
  rating: { type: Number, default: 0 },
  reviewsCount: { type: String, default: '0' },
  image: { type: String, required: true },
  badge: { type: String },
  tagline: { type: String },
  inStock: { type: Boolean, default: true },
}, { timestamps: true });

const Product = mongoose.model('Product', productSchema);

const wishlistSchema = new mongoose.Schema({
  productId: { type: String, required: true, unique: true },
  name: { type: String },
  brand: { type: String },
  price: { type: Number },
  image: { type: String },
}, { timestamps: true });

const Wishlist = mongoose.model('Wishlist', wishlistSchema);

const SEED_PRODUCTS = [
  {
    productId: 'prod-1',
    name: "Johnson's Baby Lotion",
    brand: "Johnson's Baby",
    category: 'skincare',
    price: 399,
    originalPrice: 499,
    discount: '20% OFF',
    rating: 4.8,
    reviewsCount: '12k+',
    image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
    badge: 'Bestseller',
    tagline: '24-hour delicate moisture',
    inStock: true,
  },
  {
    productId: 'prod-2',
    name: 'Himalaya Baby Shampoo',
    brand: 'Himalaya Baby',
    category: 'shampoos',
    price: 289,
    originalPrice: 340,
    discount: '15% OFF',
    rating: 4.7,
    reviewsCount: '8k+',
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=600&q=80',
    badge: 'Tear-Free',
    tagline: 'Gentle chickpea & hibiscus nourish',
    inStock: true,
  },
  {
    productId: 'prod-3',
    name: 'Cetaphil Baby Wash',
    brand: 'Cetaphil Baby',
    category: 'shampoos',
    price: 549,
    rating: 4.8,
    reviewsCount: '10k+',
    image: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?auto=format&fit=crop&w=600&q=80',
    badge: 'Pediatrician Pick',
    tagline: 'Soothing organic calendula wash',
    inStock: true,
  },
  {
    productId: 'prod-4',
    name: 'Mamaearth Diaper Rash Cream',
    brand: 'Mamaearth',
    category: 'diaper',
    price: 299,
    originalPrice: 349,
    rating: 4.7,
    reviewsCount: '6k+',
    image: 'https://images.unsplash.com/photo-1608248597359-597545b73e51?auto=format&fit=crop&w=600&q=80',
    badge: 'Zinc Oxide',
    tagline: 'Rapid soothing barrier with shea butter',
    inStock: true,
  },
  {
    productId: 'prod-5',
    name: 'Aveeno Baby Daily Moisturizer',
    brand: 'Aveeno Baby',
    category: 'creams',
    price: 599,
    rating: 4.8,
    reviewsCount: '7k+',
    image: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80',
    badge: 'Natural Oat',
    tagline: 'Clinically proven colloidal oatmeal',
    inStock: true,
  },
  {
    productId: 'prod-6',
    name: 'Zozu Gentle Baby Care Kit',
    brand: 'Zozu',
    category: 'kits',
    price: 999,
    originalPrice: 1299,
    discount: '23% OFF',
    rating: 4.9,
    reviewsCount: '3k+',
    image: 'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?auto=format&fit=crop&w=600&q=80',
    badge: 'Complete Hamper',
    tagline: 'Deluxe gift hamper with 4 essentials',
    inStock: true,
  },
  {
    productId: 'prod-7',
    name: 'Zozu Mineral Baby Sunscreen SPF 50+',
    brand: 'Zozu',
    category: 'sun',
    price: 499,
    originalPrice: 599,
    discount: '17% OFF',
    rating: 4.9,
    reviewsCount: '2k+',
    image: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=600&q=80',
    badge: 'SPF 50+ Broad',
    tagline: 'Non-nano zinc oxide water-resistant',
    inStock: true,
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing products
    await Product.deleteMany({});
    console.log('Cleared existing products');

    // Insert seed data
    await Product.insertMany(SEED_PRODUCTS);
    console.log(`✅ Seeded ${SEED_PRODUCTS.length} products`);

    // Seed initial wishlist
    await Wishlist.deleteMany({});
    await Wishlist.create({
      productId: 'prod-1',
      name: "Johnson's Baby Lotion",
      brand: "Johnson's Baby",
      price: 399,
      image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
    });
    console.log('✅ Seeded initial wishlist item');

    await mongoose.disconnect();
    console.log('Done!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed error:', err.message);
    process.exit(1);
  }
}

seed();
