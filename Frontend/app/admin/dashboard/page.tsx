'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdminOrder, AdminProduct, ApiError } from '../../lib/api';
import {
  useAdminProductsQuery,
  useAdminOrdersQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
  useUploadImageMutation,
  useUpdateOrderStatusMutation,
  useDispatchOrderMutation,
  useDeleteOrderMutation,
} from '../../hooks/useStoreQueries';
import {
  Plus,
  Pencil,
  Trash2,
  LogOut,
  Package,
  Search,
  ExternalLink,
  CheckCircle,
  AlertCircle,
  X,
  Sparkles,
  ShoppingBag,
  Upload,
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  Truck,
  MapPin,
  Phone,
  Clock,
  ClipboardList,
  CheckCircle2,
  RotateCcw,
  ReceiptText,
  Filter,
  Calendar,
  MessageCircle,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'skincare', label: 'Skincare & Lotions' },
  { id: 'shampoos', label: 'Shampoos & Washes' },
  { id: 'creams', label: 'Creams & Moisturizers' },
  { id: 'diaper', label: 'Diaper Care' },
  { id: 'sun', label: 'Sun Care' },
  { id: 'kits', label: 'Baby Care Kits' },
];

export default function AdminDashboardPage() {
  const router = useRouter();
  const [hasToken, setHasToken] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    if (!token) {
      router.push('/admin/login');
    } else {
      setHasToken(true);
    }
  }, [router]);

  const {
    data: products = [],
    isLoading: loading,
    error: productsError,
  } = useAdminProductsQuery(hasToken);

  const {
    data: orders = [],
    isLoading: ordersLoading,
    refetch: fetchOrders,
  } = useAdminOrdersQuery(hasToken);

  const createProductMutation = useCreateProductMutation();
  const updateProductMutation = useUpdateProductMutation();
  const deleteProductMutation = useDeleteProductMutation();
  const uploadImageMutation = useUploadImageMutation();
  const updateOrderStatusMutation = useUpdateOrderStatusMutation();
  const dispatchOrderMutation = useDispatchOrderMutation();
  const deleteOrderMutation = useDeleteOrderMutation();

  useEffect(() => {
    if (productsError instanceof ApiError && productsError.status === 401) {
      localStorage.removeItem('admin_token');
      router.push('/admin/login');
    }
  }, [productsError, router]);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProduct | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    category: 'skincare',
    price: '',
    originalPrice: '',
    discount: '',
    rating: '5.0',
    reviewsCount: '1k+',
    image: '',
    badge: '',
    tagline: '',
    inStock: true,
  });

  const uploadingImage = uploadImageMutation.isPending;
  const [imageTab, setImageTab] = useState<'upload' | 'url'>('upload');

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const data = await uploadImageMutation.mutateAsync(file);
      setFormData((prev) => ({ ...prev, image: data.imageUrl }));
      setFeedback({ type: 'success', message: 'Image uploaded successfully!' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Image upload error';
      setFeedback({ type: 'error', message });
    }
  };

  // Orders Management State
  const [activeTab, setActiveTab] = useState<'products' | 'orders'>('products');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');

  const updateOrderStatus = async (id: string, status: string) => {
    try {
      await updateOrderStatusMutation.mutateAsync({ id, status });
      setFeedback({ type: 'success', message: `Order status updated to "${status}"!` });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Status update failed';
      setFeedback({ type: 'error', message });
    }
  };

  const handleDeleteOrder = async (id: string, orderId: string) => {
    if (!confirm(`Are you sure you want to delete order ${orderId}?`)) return;
    try {
      await deleteOrderMutation.mutateAsync(id);
      setFeedback({ type: 'success', message: `Order ${orderId} removed successfully!` });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error deleting order';
      setFeedback({ type: 'error', message });
    }
  };

  const [dispatchModalOrder, setDispatchModalOrder] = useState<AdminOrder | null>(null);
  const [trackingIdInput, setTrackingIdInput] = useState('');
  const [courierNameInput, setCourierNameInput] = useState('Delhivery');

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispatchModalOrder) return;

    try {
      await dispatchOrderMutation.mutateAsync({
        id: dispatchModalOrder._id,
        trackingId: trackingIdInput.trim(),
        courierName: courierNameInput.trim(),
      });

      // Compose WhatsApp tracking message to customer
      const cleanPhone = dispatchModalOrder.customer.phone.replace(/[^0-9]/g, '');
      const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
      const trackingMessage = `🎉 *Hello ${dispatchModalOrder.customer.fullName}!*
Your BabyGlow order *#${dispatchModalOrder.orderId}* has been dispatched! 🚚

📦 *Courier Partner:* ${courierNameInput.trim()}
🔍 *Tracking ID / AWB:* ${trackingIdInput.trim()}
📍 *Delivering to:* ${dispatchModalOrder.customer.address}, ${dispatchModalOrder.customer.city} - ${dispatchModalOrder.customer.pinCode}

Thank you for shopping with BabyGlow! If you have any questions, feel free to reply right here 💕`;

      const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(trackingMessage)}`;
      window.open(waUrl, '_blank');

      setFeedback({
        type: 'success',
        message: `Order #${dispatchModalOrder.orderId} marked as Dispatched & WhatsApp tracking opened!`,
      });
      setDispatchModalOrder(null);
      setTrackingIdInput('');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Dispatch update failed';
      setFeedback({ type: 'error', message });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    router.push('/admin/login');
  };

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      brand: '',
      category: 'skincare',
      price: '',
      originalPrice: '',
      discount: '',
      rating: '4.8',
      reviewsCount: '1k+',
      image: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80',
      badge: '',
      tagline: '',
      inStock: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product: AdminProduct) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: product.price.toString(),
      originalPrice: product.originalPrice ? product.originalPrice.toString() : '',
      discount: product.discount || '',
      rating: product.rating.toString(),
      reviewsCount: product.reviewsCount || '0',
      image: product.image,
      badge: product.badge || '',
      tagline: product.tagline || '',
      inStock: product.inStock,
    });
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return;

    try {
      await deleteProductMutation.mutateAsync(id);
      setFeedback({ type: 'success', message: `"${name}" removed successfully!` });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error deleting product';
      setFeedback({ type: 'error', message });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.image.trim()) {
      setFeedback({ type: 'error', message: 'Please upload an image file or provide an image URL.' });
      return;
    }

    const payload = {
      name: formData.name.trim(),
      brand: formData.brand.trim(),
      category: formData.category,
      price: parseFloat(formData.price) || 0,
      originalPrice: formData.originalPrice ? parseFloat(formData.originalPrice) : undefined,
      discount: formData.discount ? formData.discount.trim() : undefined,
      rating: parseFloat(formData.rating) || 4.5,
      reviewsCount: formData.reviewsCount.trim() || '1k+',
      image: formData.image.trim(),
      badge: formData.badge ? formData.badge.trim() : undefined,
      tagline: formData.tagline ? formData.tagline.trim() : undefined,
      inStock: formData.inStock,
    };

    try {
      if (editingProduct) {
        await updateProductMutation.mutateAsync({ id: editingProduct._id, payload });
      } else {
        await createProductMutation.mutateAsync(payload);
      }

      setIsModalOpen(false);
      setFeedback({
        type: 'success',
        message: editingProduct ? 'Product updated successfully!' : 'New product added successfully!',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error saving product';
      setFeedback({ type: 'error', message });
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Top Navbar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white shadow-sm">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-lg tracking-tight text-slate-900">BabyGlow Admin</h1>
                <span className="text-xs bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full font-semibold">Protected</span>
              </div>
              <p className="text-xs text-slate-500">Live Product Catalog Manager</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-rose-600 bg-slate-100 px-3 py-2 rounded-xl transition"
            >
              <span>View Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 px-3 py-2 rounded-xl transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Banner Alert Feedback */}
        {feedback && (
          <div
            className={`mb-6 p-4 rounded-2xl flex items-center justify-between border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {feedback.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm font-semibold">{feedback.message}</span>
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Top Navigation Tabs */}
        <div className="flex items-center gap-3 mb-6 border-b border-slate-200 pb-3">
          <button
            onClick={() => setActiveTab('products')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition ${
              activeTab === 'products'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Products Catalog</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                activeTab === 'products' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {products.length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTab('orders');
              fetchOrders();
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition ${
              activeTab === 'orders'
                ? 'bg-rose-500 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>Customer Orders</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                orders.filter((o) => o.status === 'Payment Pending' || o.status === 'Pending').length > 0
                  ? 'bg-amber-400 text-slate-900 animate-pulse'
                  : activeTab === 'orders'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {orders.length}
            </span>
          </button>
        </div>

        {activeTab === 'products' ? (
          <>
            {/* Stats & Actions Row */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Product Management</h2>
                <p className="text-sm text-slate-500">
                  Total {products.length} products stored in local MongoDB Compass database
                </p>
              </div>

              <button
                onClick={openAddModal}
                className="inline-flex items-center gap-2 bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl shadow-md transition transform active:scale-95"
              >
                <Plus className="w-4 h-4" />
                <span>Add New Product</span>
              </button>
            </div>

            {/* Search & Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs mb-6 flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative w-full md:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by title, brand..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-400"
                />
              </div>

              <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`text-xs px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition ${
                    selectedCategory === 'all'
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All Categories
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`text-xs px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition ${
                      selectedCategory === cat.id
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Products Table */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
              {loading ? (
                <div className="p-12 text-center text-slate-500">
                  <div className="animate-spin w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full mx-auto mb-3" />
                  <p className="text-sm font-medium">Loading products from MongoDB Compass...</p>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="p-12 text-center text-slate-500">
                  <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <p className="text-base font-semibold text-slate-700">No products found</p>
                  <p className="text-xs text-slate-400 mt-1">Try tweaking your search term or add a new product</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50/75 border-b border-slate-200 text-slate-500 text-xs uppercase font-semibold">
                      <tr>
                        <th className="py-3.5 px-4">Product</th>
                        <th className="py-3.5 px-4">Category</th>
                        <th className="py-3.5 px-4">Price</th>
                        <th className="py-3.5 px-4">Rating / Reviews</th>
                        <th className="py-3.5 px-4">Stock Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredProducts.map((p) => (
                        <tr key={p._id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={p.image}
                                alt={p.name}
                                className="w-12 h-12 rounded-xl object-cover bg-rose-50 border border-slate-200/60 shrink-0"
                                onError={(e) => {
                                  (e.target as any).src = 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80';
                                }}
                              />
                              <div>
                                <span className="text-[11px] font-semibold text-rose-600 block uppercase tracking-wider">
                                  {p.brand}
                                </span>
                                <span className="font-bold text-slate-900 block leading-tight">
                                  {p.name}
                                </span>
                                {p.badge && (
                                  <span className="inline-block mt-1 text-[10px] font-semibold bg-pink-100 text-pink-700 px-2 py-0.5 rounded-full">
                                    {p.badge}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 capitalize text-slate-600">
                            {p.category}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-baseline gap-1.5">
                              <span className="font-extrabold text-slate-900">₹{p.price}</span>
                              {p.originalPrice && (
                                <span className="text-xs text-slate-400 line-through">₹{p.originalPrice}</span>
                              )}
                            </div>
                            {p.discount && (
                              <span className="text-[10px] font-bold text-emerald-600">
                                {p.discount}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600">
                            <div className="flex items-center gap-1 font-semibold text-slate-900">
                              <span>★ {p.rating}</span>
                              <span className="text-xs text-slate-400 font-normal">({p.reviewsCount})</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`text-xs font-semibold px-2.5 py-1 rounded-full inline-block ${
                                p.inStock
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-red-100 text-red-700'
                              }`}
                            >
                              {p.inStock ? 'In Stock' : 'Out of Stock'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openEditModal(p)}
                                className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                                title="Edit Product"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteProduct(p._id, p.name)}
                                className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="Delete Product"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        ) : (
          /* ================================================================
             CUSTOMER ORDERS & TRACKING MANAGEMENT TAB
             ================================================================ */
          <div className="space-y-6">
            {/* Orders Header & Summary Stats */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900">Customer Orders</h2>
                <p className="text-sm text-slate-500">
                  Verify WhatsApp payment screenshots, view delivery addresses, and share Tracking IDs
                </p>
              </div>

              <button
                onClick={() => fetchOrders()}
                className="inline-flex items-center gap-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs px-3.5 py-2 rounded-xl shadow-2xs transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Refresh Orders</span>
              </button>
            </div>

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
                <span className="text-xs font-semibold text-slate-500 block">Total Orders</span>
                <span className="text-2xl font-black text-slate-900">{orders.length}</span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/40 shadow-2xs">
                <span className="text-xs font-semibold text-amber-700 block">Awaiting Verification</span>
                <span className="text-2xl font-black text-amber-800">
                  {orders.filter((o) => o.status === 'Payment Pending' || o.status === 'Pending').length}
                </span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-blue-200 bg-blue-50/40 shadow-2xs">
                <span className="text-xs font-semibold text-blue-700 block">Dispatched Orders</span>
                <span className="text-2xl font-black text-blue-800">
                  {orders.filter((o) => o.status === 'Dispatched').length}
                </span>
              </div>
              <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-2xs">
                <span className="text-xs font-semibold text-emerald-700 block">Total Sales Value</span>
                <span className="text-2xl font-black text-emerald-800">
                  ₹{orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0)}
                </span>
              </div>
            </div>

            {/* Search & Status Filter Bar */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
              <div className="relative w-full md:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by Order ID, Name, Phone, City, Pincode..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
                {['all', 'Payment Pending', 'Dispatched', 'Delivered', 'Cancelled'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setOrderStatusFilter(status)}
                    className={`text-xs px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition ${
                      orderStatusFilter === status
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {status === 'all' ? 'All Orders' : status}
                  </button>
                ))}
              </div>
            </div>

            {/* Orders Cards List */}
            {ordersLoading ? (
              <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
                <div className="animate-spin w-8 h-8 border-4 border-rose-500 border-t-transparent rounded-full mx-auto mb-3" />
                <p className="text-sm font-medium">Loading orders from MongoDB Compass...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="p-12 text-center text-slate-500 bg-white rounded-2xl border border-slate-200">
                <ClipboardList className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-base font-semibold text-slate-700">No orders placed yet</p>
                <p className="text-xs text-slate-400 mt-1">When customers place orders, they will show up here</p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders
                  .filter((o) => {
                    const q = orderSearch.toLowerCase();
                    const matchesSearch =
                      !q ||
                      o.orderId.toLowerCase().includes(q) ||
                      o.customer.fullName.toLowerCase().includes(q) ||
                      o.customer.phone.toLowerCase().includes(q) ||
                      o.customer.city.toLowerCase().includes(q) ||
                      o.customer.pinCode.toLowerCase().includes(q);
                    const matchesStatus = orderStatusFilter === 'all' || o.status === orderStatusFilter;
                    return matchesSearch && matchesStatus;
                  })
                  .map((order) => {
                    const cleanPhone = order.customer.phone.replace(/[^0-9]/g, '');
                    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

                    return (
                      <div
                        key={order._id}
                        className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs hover:shadow-md transition space-y-4"
                      >
                        {/* Order Top Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono font-extrabold text-base text-slate-900">
                              #{order.orderId}
                            </span>
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              {new Date(order.createdAt).toLocaleString('en-IN', {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                              })}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Status Badge */}
                            <span
                              className={`text-xs font-bold px-3 py-1 rounded-full ${
                                order.status === 'Payment Pending' || order.status === 'Pending'
                                  ? 'bg-amber-100 text-amber-800'
                                  : order.status === 'Dispatched'
                                  ? 'bg-blue-100 text-blue-800'
                                  : order.status === 'Delivered'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-red-100 text-red-800'
                              }`}
                            >
                              {order.status}
                            </span>

                            {/* Status Changer Select */}
                            <select
                              value={order.status}
                              onChange={(e) => updateOrderStatus(order._id, e.target.value)}
                              className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-medium text-slate-700 focus:outline-none"
                            >
                              <option value="Payment Pending">Payment Pending</option>
                              <option value="Pending">Pending</option>
                              <option value="Processing">Processing</option>
                              <option value="Dispatched">Dispatched</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>

                            <button
                              onClick={() => handleDeleteOrder(order._id, order.orderId)}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                              title="Delete Order"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Order Body Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                          {/* Left: Customer & Delivery Destination */}
                          <div className="space-y-3">
                            <div>
                              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                Customer Details
                              </span>
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-900 text-sm">
                                  {order.customer.fullName}
                                </span>
                                <a
                                  href={`https://wa.me/${waPhone}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-bold text-[#25D366] hover:underline"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 fill-current" />
                                  <span>Chat on WhatsApp</span>
                                </a>
                              </div>
                              <p className="text-xs text-slate-600 flex items-center gap-1 mt-0.5">
                                <Phone className="w-3 h-3 text-slate-400" />
                                <a href={`tel:${order.customer.phone}`} className="hover:text-rose-600">
                                  {order.customer.phone}
                                </a>
                              </p>
                            </div>

                            {/* Delivery Address Destination Box */}
                            <div className="bg-amber-50/70 border border-amber-200/90 rounded-xl p-3.5 space-y-1">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                                <MapPin className="w-4 h-4 text-amber-700" />
                                <span>Deliver To Destination:</span>
                              </div>
                              <p className="text-sm font-semibold text-slate-900 leading-snug">
                                {order.customer.address}
                              </p>
                              <p className="text-xs text-slate-600">
                                City: <strong className="text-slate-800">{order.customer.city}</strong> • Pincode:{' '}
                                <strong className="text-slate-800">{order.customer.pinCode}</strong>
                              </p>
                            </div>

                            {/* Tracking Details (if already dispatched) */}
                            {order.trackingId && (
                              <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3 text-xs space-y-1">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-blue-900 flex items-center gap-1">
                                    <Truck className="w-3.5 h-3.5" /> Dispatched via {order.courierName || 'Courier'}
                                  </span>
                                  <span className="font-mono font-black text-blue-700">{order.trackingId}</span>
                                </div>
                                <p className="text-[11px] text-blue-600">Tracking ID shared with customer on WhatsApp</p>
                              </div>
                            )}
                          </div>

                          {/* Right: Ordered Items & Total */}
                          <div className="space-y-3 bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80 flex flex-col justify-between">
                            <div>
                              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                                Ordered Items ({order.items.length})
                              </span>
                              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                                {order.items.map((item, idx) => (
                                  <div key={idx} className="flex items-center justify-between text-xs bg-white p-2 rounded-lg border border-slate-200/60 shadow-2xs">
                                    <div className="flex items-center gap-2 min-w-0">
                                      {item.image && (
                                        <img
                                          src={item.image}
                                          alt={item.name}
                                          className="w-8 h-8 rounded-md object-cover bg-rose-50 border border-slate-200 shrink-0"
                                        />
                                      )}
                                      <div className="min-w-0">
                                        <span className="font-bold text-slate-800 truncate block">
                                          {item.name}
                                        </span>
                                        <span className="text-[11px] text-slate-400">
                                          Qty: {item.quantity} × ₹{item.price}
                                        </span>
                                      </div>
                                    </div>
                                    <span className="font-bold text-slate-900 shrink-0">
                                      ₹{item.price * item.quantity}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                              <div>
                                <span className="text-xs text-slate-500 block">Total Amount:</span>
                                <span className="text-lg font-black text-slate-900">₹{order.totalAmount}</span>
                              </div>

                              {/* Dispatch & Send Tracking Button */}
                              <button
                                onClick={() => {
                                  setDispatchModalOrder(order);
                                  setTrackingIdInput(order.trackingId || '');
                                  setCourierNameInput(order.courierName || 'Delhivery Express');
                                }}
                                className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-sm transition"
                              >
                                <Truck className="w-3.5 h-3.5" />
                                <span>{order.trackingId ? 'Update Tracking' : 'Dispatch & Share Tracking'}</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Dispatch Tracking Modal */}
      {dispatchModalOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50 to-indigo-50">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Dispatch Order #{dispatchModalOrder.orderId}
                </h3>
                <p className="text-xs text-slate-500">
                  Customer: {dispatchModalOrder.customer.fullName} ({dispatchModalOrder.customer.phone})
                </p>
              </div>
              <button
                onClick={() => setDispatchModalOrder(null)}
                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-700 flex items-center justify-center shadow-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleDispatchSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Courier Partner *</label>
                <input
                  type="text"
                  required
                  value={courierNameInput}
                  onChange={(e) => setCourierNameInput(e.target.value)}
                  placeholder="e.g. Delhivery, BlueDart, DTDC, India Post"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tracking ID / AWB Number *</label>
                <input
                  type="text"
                  required
                  value={trackingIdInput}
                  onChange={(e) => setTrackingIdInput(e.target.value)}
                  placeholder="e.g. DEL123456789IN"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-mono"
                />
              </div>

              <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-xs text-amber-900">
                <span className="font-bold block mb-0.5">Destination:</span>
                {dispatchModalOrder.customer.address}, {dispatchModalOrder.customer.city} - {dispatchModalOrder.customer.pinCode}
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDispatchModalOrder(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-md transition flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4 fill-current" />
                  <span>Confirm & Send on WhatsApp</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-100 my-8 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-rose-50 to-pink-50">
              <h3 className="font-extrabold text-lg text-slate-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white text-slate-400 hover:text-slate-700 flex items-center justify-center shadow-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Product Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Johnson's Baby Lotion"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="e.g. Johnson's Baby"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Badge (Optional)</label>
                  <input
                    type="text"
                    value={formData.badge}
                    onChange={(e) => setFormData({ ...formData, badge: e.target.value })}
                    placeholder="e.g. Bestseller, 20% OFF"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Sale Price (₹) *</label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="399"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Original Price (₹)</label>
                  <input
                    type="number"
                    value={formData.originalPrice}
                    onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                    placeholder="499"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Discount Tag</label>
                  <input
                    type="text"
                    value={formData.discount}
                    onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                    placeholder="e.g. 20% OFF"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Rating (0 - 5)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    value={formData.rating}
                    onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Reviews Count</label>
                  <input
                    type="text"
                    value={formData.reviewsCount}
                    onChange={(e) => setFormData({ ...formData, reviewsCount: e.target.value })}
                    placeholder="12k+"
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                  />
                </div>
              </div>

              {/* Product Image Uploader */}
              <div className="bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80">
                <div className="flex items-center justify-between mb-3">
                  <label className="block text-xs font-bold text-slate-800">
                    Product Image *
                  </label>
                  <div className="flex items-center gap-1 bg-slate-200/60 p-0.5 rounded-lg text-xs">
                    <button
                      type="button"
                      onClick={() => setImageTab('upload')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition flex items-center gap-1.5 ${
                        imageTab === 'upload'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload File</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageTab('url')}
                      className={`px-2.5 py-1 rounded-md font-semibold transition flex items-center gap-1.5 ${
                        imageTab === 'url'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      <span>Image URL</span>
                    </button>
                  </div>
                </div>

                {imageTab === 'upload' ? (
                  <div>
                    <label
                      htmlFor="productImageUploadInput"
                      className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-5 cursor-pointer transition ${
                        uploadingImage
                          ? 'border-rose-400 bg-rose-50/50 cursor-wait'
                          : 'border-slate-300 hover:border-rose-400 hover:bg-rose-50/30'
                      }`}
                    >
                      <input
                        id="productImageUploadInput"
                        type="file"
                        accept="image/*"
                        disabled={uploadingImage}
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                      {uploadingImage ? (
                        <div className="flex flex-col items-center gap-2 text-rose-600">
                          <Loader2 className="w-8 h-8 animate-spin" />
                          <span className="text-xs font-semibold">Uploading to server...</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-center">
                          <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center">
                            <Upload className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-800">
                              Click to choose an image file
                            </span>
                            <span className="text-[11px] text-slate-400 block mt-0.5">
                              Supports JPG, PNG, WEBP (Up to 10MB)
                            </span>
                          </div>
                        </div>
                      )}
                    </label>
                  </div>
                ) : (
                  <div>
                    <input
                      type="url"
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                    />
                  </div>
                )}

                {/* Image Preview */}
                {formData.image && (
                  <div className="mt-3 flex items-center gap-3 p-2 bg-white rounded-xl border border-slate-200/80">
                    <img
                      src={formData.image}
                      alt="Preview"
                      className="w-14 h-14 object-cover rounded-lg border border-slate-200 bg-rose-50 shrink-0"
                      onError={(e) => {
                        (e.target as any).src = 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=600&q=80';
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>Image Ready</span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5" title={formData.image}>
                        {formData.image}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, image: '' })}
                      className="text-slate-400 hover:text-red-500 p-1.5 rounded-lg transition"
                      title="Clear image"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tagline / Short description</label>
                <input
                  type="text"
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  placeholder="e.g. 24-hour delicate moisture"
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="inStockCheck"
                  checked={formData.inStock}
                  onChange={(e) => setFormData({ ...formData, inStock: e.target.checked })}
                  className="w-4 h-4 text-rose-600 rounded-sm focus:ring-rose-500"
                />
                <label htmlFor="inStockCheck" className="text-sm font-semibold text-slate-700 cursor-pointer">
                  In Stock & Available for Order
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 rounded-xl shadow-md transition"
                >
                  {editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
