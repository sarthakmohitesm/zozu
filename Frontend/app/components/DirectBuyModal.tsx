'use client';

import React, { useState } from 'react';
import { useCart } from '../context/CartContext';
import {
  X,
  ShieldCheck,
  Lock,
  ArrowRight,
  Truck,
  Plus,
  Minus,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { BearLogo } from './Icons';

// Admin Store WhatsApp configuration
const ADMIN_WHATSAPP_NUMBER = '919209498788'; // Store admin WhatsApp number

export default function DirectBuyModal() {
  const {
    isCheckoutOpen,
    closeCheckout,
    checkoutItems,
    updateCheckoutQuantity,
    isDirectSingleBuy,
    clearCart,
  } = useCart();

  // Form State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');

  // Order Placement State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isOrderPlaced, setIsOrderPlaced] = useState(false);
  const [orderId, setOrderId] = useState('');

  if (!isCheckoutOpen) return null;

  const subtotal = checkoutItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const shippingFee = 0; // Free express shipping
  const finalTotal = subtotal + shippingFee;

  const buildWhatsAppMessage = (currentOrderId: string) => {
    return `*🍼 NEW ORDER from BabyGlow!*
*Order ID:* #${currentOrderId}

*📦 Items Ordered:*
${checkoutItems.map((i) => `• ${i.quantity}x ${i.product.name} (₹${i.product.price * i.quantity})`).join('\n')}

*Total Amount:* ₹${finalTotal}

*📍 Delivery Address:*
*Name:* ${fullName.trim()}
*Phone:* ${phone.trim()}
*Address:* ${address.trim()}, ${city.trim() || 'Local'} - ${pinCode.trim()}

---------------------------------
Hello! I would like to place this order. Please share your payment details with me here so I can complete payment and receive my tracking ID! 🚚`;
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName || !phone || !address || !pinCode) {
      alert('Please fill in your delivery details (Full Name, Phone Number, Street Address, and Pincode).');
      return;
    }

    setIsSubmitting(true);

    const generatedId = `BG-${Math.floor(100000 + Math.random() * 900000)}`;
    setOrderId(generatedId);

    // Build WhatsApp URL and open immediately in the click event
    const waMessage = buildWhatsAppMessage(generatedId);
    const waUrl = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(waMessage)}`;
    window.open(waUrl, '_blank');

    // Save order in MongoDB Compass
    const orderPayload = {
      customer: {
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim() || 'Local',
        pinCode: pinCode.trim(),
      },
      items: checkoutItems.map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        brand: item.product.brand,
        price: item.product.price,
        quantity: item.quantity,
        image: item.product.image,
      })),
      subtotal,
      shippingFee,
      totalAmount: finalTotal,
      paymentMethod: 'WhatsApp Direct Order',
    };

    try {
      await fetch('http://localhost:5000/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      });
    } catch {
      // Ignored for offline fallback
    }

    setIsOrderPlaced(true);
    setIsSubmitting(false);
    if (!isDirectSingleBuy) {
      clearCart();
    }
  };

  const handleFinish = () => {
    setIsOrderPlaced(false);
    closeCheckout();
  };

  const currentWaUrl = `https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    buildWhatsAppMessage(orderId || 'PENDING')
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-950/70 backdrop-blur-xs transition-opacity duration-300"
        onClick={closeCheckout}
      />

      {/* Main Modal Card */}
      <div className="relative z-10 w-full max-w-xl bg-white rounded-3xl shadow-2xl border border-rose-100 overflow-hidden my-auto animate-in fade-in-50 zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-rose-50 to-pink-50 border-b border-rose-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-white p-1 shadow-xs flex items-center justify-center">
              <BearLogo className="w-7 h-7" />
            </div>
            <div>
              <h3 className="font-extrabold text-gray-900 text-base leading-tight flex items-center gap-1.5">
                <span>BabyGlow Direct Order</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#25D366] text-white">
                  WhatsApp
                </span>
              </h3>
              <p className="text-[11px] text-gray-500 flex items-center gap-1 font-medium">
                <Lock className="w-3 h-3 text-emerald-600" />
                <span>Zero Gateway Fees • Direct Chat</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeCheckout}
            className="w-8 h-8 rounded-full bg-white hover:bg-rose-100 text-gray-400 hover:text-gray-700 flex items-center justify-center shadow-xs transition"
            aria-label="Close checkout"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isOrderPlaced ? (
          /* ================================================================
             SUCCESS / WHATSAPP CHAT CONFIRMATION SCREEN
             ================================================================ */
          <div className="p-6 sm:p-8 text-center space-y-4 max-h-[82vh] overflow-y-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#25D366] flex items-center justify-center mx-auto shadow-inner">
              <MessageCircle className="w-9 h-9 fill-current" />
            </div>

            <div>
              <span className="text-xs font-bold text-[#25D366] uppercase tracking-widest block mb-1">
                Order Sent to WhatsApp
              </span>
              <h4 className="text-xl sm:text-2xl font-black text-gray-900">
                Thank you, {fullName}! 🍼
              </h4>
              <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                Your order details and delivery destination have been forwarded to our WhatsApp support at <strong>+91 9209498788</strong>.
              </p>
            </div>

            {/* Order Details Card */}
            <div className="bg-emerald-50/60 rounded-2xl p-4 text-left border border-emerald-100 space-y-2 text-xs">
              <div className="flex justify-between items-center pb-2 border-b border-emerald-100">
                <span className="text-gray-500">Order ID</span>
                <span className="font-extrabold text-gray-900 font-mono text-sm">#{orderId}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-500">Order Value</span>
                <span className="font-extrabold text-emerald-700 text-sm">₹{finalTotal}</span>
              </div>
              <div className="pt-2 text-[11px] text-gray-600 border-t border-emerald-100">
                <span className="text-gray-500 block mb-0.5">Delivering to:</span>
                <strong className="text-gray-900 block">{fullName} ({phone})</strong>
                <span className="text-gray-700">{address}, {city} - {pinCode}</span>
              </div>
            </div>

            {/* What's next note */}
            <div className="bg-amber-50 rounded-2xl p-3.5 border border-amber-200 text-xs text-amber-900 text-left space-y-1">
              <span className="font-bold block">💬 Next Steps on WhatsApp:</span>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                1. Our admin will share payment options directly in your WhatsApp chat.<br />
                2. Send payment confirmation in the chat.<br />
                3. Your parcel will be dispatched and the <strong>Courier Tracking ID</strong> will be shared right with you!
              </p>
            </div>

            <div className="space-y-2.5 pt-2 max-w-md mx-auto">
              <a
                href={currentWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-4 rounded-full bg-[#25D366] hover:bg-[#20ba5a] text-white font-extrabold text-sm shadow-md shadow-emerald-200 flex items-center justify-center gap-2 transition transform active:scale-98"
              >
                <MessageCircle className="w-5 h-5 fill-current" />
                <span>Open WhatsApp Chat Again</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <button
                type="button"
                onClick={handleFinish}
                className="w-full py-2.5 rounded-full text-xs font-bold text-gray-500 hover:text-gray-800 transition"
              >
                Return to Store
              </button>
            </div>
          </div>
        ) : (
          /* ================================================================
             CHECKOUT FORM (NO PAYMENT / NO QR / NO COD / NO CARD)
             ================================================================ */
          <form onSubmit={handleSubmitOrder} className="max-h-[75vh] overflow-y-auto p-5 space-y-5">
            
            {/* Section 1: Product Summary in Checkout */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                  Order Items ({checkoutItems.length})
                </span>
                <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                  <Truck className="w-3 h-3" /> Free Express Delivery
                </span>
              </div>

              <div className="space-y-2 bg-rose-50/40 rounded-2xl p-3 border border-rose-100/80 max-h-48 overflow-y-auto">
                {checkoutItems.map((item) => (
                  <div key={item.product.id} className="flex items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-rose-50 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        suppressHydrationWarning
                        className="w-12 h-12 object-cover rounded-lg border border-rose-100 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider block truncate">
                          {item.product.brand}
                        </span>
                        <h4 className="text-xs font-bold text-gray-800 truncate">
                          {item.product.name}
                        </h4>
                        <span className="text-xs font-black text-gray-900">
                          ₹{item.product.price}
                        </span>
                      </div>
                    </div>

                    {/* Quantity controls */}
                    <div className="flex items-center border border-rose-200 rounded-full bg-rose-50/40 px-1 py-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCheckoutQuantity(item.product.id, item.quantity - 1)}
                        className="w-5 h-5 rounded-full flex items-center justify-center text-gray-600 hover:bg-white transition"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center text-xs font-bold text-gray-800">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCheckoutQuantity(item.product.id, item.quantity + 1)}
                        className="w-5 h-5 rounded-full flex items-center justify-center text-gray-600 hover:bg-white transition"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 2: Delivery Destination Details */}
            <div className="space-y-3">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wide block">
                Delivery Details
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Priya Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Phone Number (WhatsApp) *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9820123456"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Delivery Street Address *
                </label>
                <input
                  type="text"
                  required
                  placeholder="House / Flat No., Building, Street Name, Area"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    City / Town
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Pune"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                    Pincode *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="e.g. 411001"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-gray-200 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-200"
                  />
                </div>
              </div>
            </div>

            {/* Price Breakdown */}
            <div className="p-3.5 bg-gray-50 rounded-2xl space-y-1.5 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>Items Subtotal</span>
                <span className="font-semibold text-gray-900">₹{subtotal}</span>
              </div>
              <div className="flex justify-between text-emerald-600 font-semibold">
                <span>Express Baby Delivery</span>
                <span className="uppercase text-[11px]">Free</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-gray-900 pt-2 border-t border-gray-200">
                <span>Total Amount</span>
                <span className="text-emerald-700 text-base">₹{finalTotal}</span>
              </div>
            </div>

            {/* Order via WhatsApp Button */}
            <button
              type="submit"
              disabled={isSubmitting || checkoutItems.length === 0}
              className="w-full py-4 rounded-full bg-[#25D366] hover:bg-[#20ba5a] text-white font-extrabold text-sm shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 transition transform active:scale-98 disabled:opacity-50"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Connecting to WhatsApp...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 fill-current" />
                  <span>Order via WhatsApp • ₹{finalTotal}</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Direct WhatsApp confirmation • 100% Genuine Baby Cosmetics</span>
            </div>

          </form>
        )}

      </div>
    </div>
  );
}
