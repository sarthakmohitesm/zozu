const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

// Load env
require('dotenv').config ? require('dotenv').config() : null;

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/babyglow';
const JWT_SECRET = process.env.JWT_SECRET || 'babyglow_admin_secret_key_2026';
const PORT = process.env.PORT || 5000;

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer storage setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'product-' + uniqueSuffix + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  },
});

// --- Mongoose Product Schema ---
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

// --- Mongoose Wishlist Schema ---
const wishlistSchema = new mongoose.Schema({
  productId: { type: String, required: true, unique: true },
  name: { type: String },
  brand: { type: String },
  price: { type: Number },
  image: { type: String },
}, { timestamps: true });

const Wishlist = mongoose.model('Wishlist', wishlistSchema);

// --- Mongoose Order Schema ---
const orderSchema = new mongoose.Schema({
  orderId: { type: String, required: true, unique: true },
  customer: {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    pinCode: { type: String, required: true },
  },
  items: [
    {
      productId: { type: String },
      name: { type: String, required: true },
      brand: { type: String },
      price: { type: Number, required: true },
      quantity: { type: Number, required: true, default: 1 },
      image: { type: String },
    },
  ],
  subtotal: { type: Number, required: true },
  shippingFee: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  paymentMethod: { type: String, default: 'UPI QR Payment' },
  status: {
    type: String,
    enum: ['Payment Pending', 'Pending', 'Processing', 'Dispatched', 'Delivered', 'Cancelled'],
    default: 'Payment Pending',
  },
  trackingId: { type: String, default: '' },
  courierName: { type: String, default: '' },
  notes: { type: String },
}, { timestamps: true });

const Order = mongoose.model('Order', orderSchema);

// --- Express App ---
const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

// --- Auth Middleware ---
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET);
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ==================== PUBLIC ROUTES ====================

// GET all products (public)
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    // Map to frontend-compatible format
    const mapped = products.map(p => ({
      id: p.productId,
      name: p.name,
      brand: p.brand,
      category: p.category,
      price: p.price,
      originalPrice: p.originalPrice,
      discount: p.discount,
      rating: p.rating,
      reviewsCount: p.reviewsCount,
      image: p.image,
      badge: p.badge,
      tagline: p.tagline,
      inStock: p.inStock,
    }));
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== WISHLIST ROUTES (COMPASS SYNC) ====================

// GET all wishlisted products
app.get('/api/wishlist', async (req, res) => {
  try {
    const items = await Wishlist.find().sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST toggle product in wishlist
app.post('/api/wishlist/toggle', async (req, res) => {
  try {
    const { productId, name, brand, price, image } = req.body;
    if (!productId) {
      return res.status(400).json({ error: 'productId is required' });
    }

    const existing = await Wishlist.findOne({ productId });
    if (existing) {
      await Wishlist.deleteOne({ productId });
      const current = await Wishlist.find().sort({ createdAt: -1 });
      return res.json({ action: 'removed', productId, items: current });
    } else {
      const newItem = new Wishlist({
        productId,
        name: name || '',
        brand: brand || '',
        price: price || 0,
        image: image || '',
      });
      await newItem.save();
      const current = await Wishlist.find().sort({ createdAt: -1 });
      return res.json({ action: 'added', productId, items: current });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE remove from wishlist
app.delete('/api/wishlist/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    await Wishlist.deleteOne({ productId });
    const current = await Wishlist.find().sort({ createdAt: -1 });
    res.json({ action: 'removed', productId, items: current });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== ORDERS ROUTES (DIRECT COD / NO GATEWAY) ====================

// POST /api/orders — place order (no payment gateway, saved to MongoDB Compass)
app.post('/api/orders', async (req, res) => {
  try {
    const { customer, items, subtotal, shippingFee, totalAmount, paymentMethod, notes } = req.body;

    if (!customer || !customer.fullName || !customer.phone || !customer.address || !customer.pinCode) {
      return res.status(400).json({
        error: 'Please provide full delivery details (Full Name, Phone, Street Address, and Pincode)',
      });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item' });
    }

    const orderId = `BG-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const order = new Order({
      orderId,
      customer: {
        fullName: customer.fullName.trim(),
        phone: customer.phone.trim(),
        address: customer.address.trim(),
        city: customer.city ? customer.city.trim() : '',
        pinCode: customer.pinCode.trim(),
      },
      items,
      subtotal: subtotal || 0,
      shippingFee: shippingFee || 0,
      totalAmount: totalAmount || subtotal || 0,
      paymentMethod: paymentMethod || 'Cash on Delivery (Pay on Delivery)',
      status: 'Pending',
      notes: notes || undefined,
    });

    await order.save();
    console.log(`📦 New Order Placed: ${orderId} by ${customer.fullName} to ${customer.city || ''} (${customer.pinCode})`);

    res.status(201).json({
      success: true,
      orderId,
      order,
      message: 'Order placed successfully! Delivery details recorded.',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to place order' });
  }
});

// ==================== ADMIN ORDERS ROUTES ====================

// GET all customer orders
app.get('/api/admin/orders', authMiddleware, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update order status
app.put('/api/admin/orders/:id/status', authMiddleware, async (req, res) => {
  try {
    const { status, trackingId, courierName } = req.body;
    const updateData = { status };
    if (trackingId !== undefined) updateData.trackingId = trackingId;
    if (courierName !== undefined) updateData.courierName = courierName;

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true }
    );
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT dispatch order with tracking ID
app.put('/api/admin/orders/:id/dispatch', authMiddleware, async (req, res) => {
  try {
    const { trackingId, courierName } = req.body;
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          trackingId: trackingId ? trackingId.trim() : '',
          courierName: courierName ? courierName.trim() : 'Standard Courier',
          status: 'Dispatched',
        },
      },
      { new: true }
    );
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json(order);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE remove order
app.delete('/api/admin/orders/:id', authMiddleware, async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) return res.status(404).json({ error: 'Order not found' });
    res.json({ message: 'Order removed successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== ADMIN AUTH ====================

// POST /api/admin/login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;

  // Hardcoded admin credentials
  if (username === 'admin' && password === 'admin123') {
    const token = jwt.sign({ username: 'admin', role: 'admin' }, JWT_SECRET, {
      expiresIn: '24h',
    });
    return res.json({ token, message: 'Login successful' });
  }

  return res.status(401).json({ error: 'Invalid username or password' });
});

// GET /api/admin/verify — verify token is valid
app.get('/api/admin/verify', authMiddleware, (req, res) => {
  res.json({ valid: true, admin: req.admin });
});

// POST /api/admin/upload — upload product image
app.post('/api/admin/upload', authMiddleware, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select an image file to upload' });
    }
    const imageUrl = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    res.json({
      imageUrl,
      filename: req.file.filename,
      message: 'Image uploaded successfully',
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Image upload failed' });
  }
});

// ==================== ADMIN CRUD ROUTES ====================

// GET all products (admin — same data but includes _id)
app.get('/api/admin/products', authMiddleware, async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST — add new product
app.post('/api/admin/products', authMiddleware, async (req, res) => {
  try {
    const { name, brand, category, price, originalPrice, discount, rating, reviewsCount, image, badge, tagline, inStock } = req.body;

    // Generate a unique productId
    const productId = 'prod-' + Date.now();

    const product = new Product({
      productId,
      name,
      brand,
      category,
      price,
      originalPrice: originalPrice || undefined,
      discount: discount || undefined,
      rating: rating || 0,
      reviewsCount: reviewsCount || '0',
      image,
      badge: badge || undefined,
      tagline: tagline || undefined,
      inStock: inStock !== undefined ? inStock : true,
    });

    await product.save();
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// PUT — update product
app.put('/api/admin/products/:id', authMiddleware, async (req, res) => {
  try {
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json(product);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE — delete product
app.delete('/api/admin/products/:id', authMiddleware, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found' });
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== START SERVER ====================

mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('✅ Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`🚀 Backend server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });
