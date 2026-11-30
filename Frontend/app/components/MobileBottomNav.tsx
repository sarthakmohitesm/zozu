"use client";

import React from "react";
import { Home, Grid, Heart, ShoppingBag, Sparkles } from "lucide-react";
import { useCart } from "../context/CartContext";

export default function MobileBottomNav() {
  const { cartCount, wishlist, setIsCartOpen, setSelectedCategory, setShowWishlistOnly } = useCart();

  const scrollToCategories = () => {
    setSelectedCategory(null);
    const elem = document.getElementById("categories");
    if (elem) {
      elem.scrollIntoView({ behavior: "smooth" });
    }
  };

  const scrollToHome = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToOffers = () => {
    const elem = document.getElementById("offers");
    if (elem) {
      elem.scrollIntoView({ behavior: "smooth" });
    }
  };

  const scrollToPopular = () => {
    const elem = document.getElementById("popular");
    if (elem) {
      elem.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-rose-100/80 px-2 py-1.5 shadow-lg safe-area-pb">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {/* Home */}
        <button
          onClick={scrollToHome}
          className="flex flex-col items-center gap-0.5 text-stone-600 hover:text-rose-500 py-1 px-2.5 transition"
        >
          <Home className="w-4 h-4" />
          <span className="text-[10px] font-medium">Home</span>
        </button>

        {/* Categories */}
        <button
          onClick={scrollToCategories}
          className="flex flex-col items-center gap-0.5 text-stone-600 hover:text-rose-500 py-1 px-2.5 transition"
        >
          <Grid className="w-4 h-4" />
          <span className="text-[10px] font-medium">Categories</span>
        </button>

        {/* Offers */}
        <button
          onClick={scrollToOffers}
          className="relative flex flex-col items-center gap-0.5 text-stone-600 hover:text-rose-500 py-1 px-2.5 transition"
        >
          <Sparkles className="w-4 h-4 text-amber-500" />
          <span className="absolute -top-1 right-2 px-1 rounded-full bg-rose-500 text-white text-[8px] font-black">
            15%
          </span>
          <span className="text-[10px] font-medium">Offers</span>
        </button>

        {/* Wishlist */}
        <button
          onClick={() => {
            setShowWishlistOnly(true);
            scrollToPopular();
          }}
          className="relative flex flex-col items-center gap-0.5 text-stone-600 hover:text-rose-500 py-1 px-2.5 transition"
        >
          <Heart className="w-4 h-4" />
          {wishlist.length > 0 && (
            <span className="absolute -top-0.5 right-2 w-3.5 h-3.5 rounded-full bg-rose-500 text-white text-[8px] font-bold flex items-center justify-center">
              {wishlist.length}
            </span>
          )}
          <span className="text-[10px] font-medium">Wishlist</span>
        </button>

        {/* Cart Bag */}
        <button
          onClick={() => setIsCartOpen(true)}
          className="relative flex flex-col items-center gap-0.5 text-stone-600 hover:text-rose-500 py-1 px-2.5 transition"
        >
          <ShoppingBag className="w-4 h-4" />
          {cartCount > 0 && (
            <span className="absolute -top-0.5 right-2 w-3.5 h-3.5 rounded-full bg-rose-500 text-white text-[8px] font-bold flex items-center justify-center animate-pulse">
              {cartCount}
            </span>
          )}
          <span className="text-[10px] font-medium">Cart</span>
        </button>
      </div>
    </nav>
  );
}
