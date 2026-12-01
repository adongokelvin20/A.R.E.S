/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect } from "react";
import { StoreChat } from "@/components/ares/store-chat";
import { AresLogo } from "@/components/ares/logo";
import { MessageCircle, Package, AlertCircle, Loader2, Lock, X, ShoppingCart, Plus, Minus, Trash2, Check } from "lucide-react";

const CURRENCY_SYMBOL: Record<string, string> = {
  GHS: "GH₵", NGN: "₦", KES: "KSh", USD: "$", GBP: "£", ZAR: "R", EUR: "€",
};
function sym(cur: string) {
  return CURRENCY_SYMBOL[cur] ?? cur + " ";
}

export function StorePageClient({ slug }: { slug: string }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [locked, setLocked] = useState(false);
  const [business, setBusiness] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [paymentEnabled, setPaymentEnabled] = useState(true);
  const [galleryProduct, setGalleryProduct] = useState<any>(null);
  const [galleryImageIdx, setGalleryImageIdx] = useState(0);
  const [cart, setCart] = useState<{ id: string; name: string; price: number; currency: string; quantity: number; imageUrl?: string }[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);

  // Cart functions
  const addToCart = (product: any) => addToCartFn(product, cart, setCart);
  const updateCartQty = (id: string, delta: number) => updateCartQtyFn(id, delta, cart, setCart);
  const removeFromCart = (id: string) => removeFromCartFn(id, cart, setCart);
  const cartTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => {
    let mounted = true;
    setLoading(true);

    // First, check the store status (locked or not)
    fetch(`/api/store/${slug}/status`, { cache: "no-store" })
      .then((r) => r.json())
      .then((statusData) => {
        if (!mounted) return;
        if (statusData.locked) {
          setLocked(true);
          setLoading(false);
          return;
        }
        if (statusData.notFound) {
          setNotFound(true);
          setLoading(false);
          return;
        }
        // Not locked — fetch the store data
        return fetch(`/api/store/${slug}`, { cache: "no-store" })
          .then(async (res) => {
            if (res.status === 404) {
              if (mounted) setNotFound(true);
              return null;
            }
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            return res.json();
          })
          .then((data) => {
            if (!mounted || !data) return;
            if (data.locked) {
              if (mounted) setLocked(true);
              if (mounted) setBusiness(data.business);
              return;
            }
            if (mounted) setBusiness(data.business);
            if (mounted) setProducts(data.products ?? []);
            if (mounted) {
              try { const config = JSON.parse(data.business?.configuration || "{}"); setPaymentEnabled(config.paymentEnabled !== false); } catch {}
            }
            // Track visit (fire and forget)
            if (mounted) {
              fetch("/api/store/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug }) }).catch(() => {});
            }
          });
      })
      .catch((e) => {
        if (mounted) setError(e?.message ?? "Failed to load store");
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => { mounted = false; };
  }, [slug]);

  // Loading state
  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-white">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-ares-sea-deep" />
          <p className="mt-3 text-sm text-muted-foreground">Loading store...</p>
        </div>
      </main>
    );
  }

  // Store locked — owner's subscription expired
  if (locked) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ares-mist px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-semibold text-ares-navy">
            Subscription required
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The 14-day free trial for {business?.name ?? "this store"} has ended. The owner needs to subscribe to reactivate the store. Please check back soon.
          </p>
          <a href="/" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-ares-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-ares-sea-deep">
            Go to ChattBiz
          </a>
        </div>
      </main>
    );
  }

  // Not found
  if (notFound) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ares-mist px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-ares-foam text-ares-sea-deep">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-semibold text-ares-navy">Store not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This store doesn&apos;t exist or hasn&apos;t been set up yet. Check the link and try again.
          </p>
          <a href="/" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-ares-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-ares-sea-deep">
            Go to ChattBiz
          </a>
        </div>
      </main>
    );
  }

  // Error state — show helpful message instead of "warming up"
  if (error || !business) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-ares-mist px-4">
        <div className="max-w-md text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-ares-foam text-ares-sea-deep">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-semibold text-ares-navy">Subscription required</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The 14-day free trial has ended. The owner needs to subscribe to reactivate this store. Please check back soon.
          </p>
          <button onClick={() => window.location.reload()} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-ares-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-ares-sea-deep">
            Try again
          </button>
        </div>
      </main>
    );
  }

  // Success — render the store
  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))] as string[];

  // Calculate price range from products
  const prices = products.map((p) => p.price);
  const minPrice = prices.length > 0 ? Math.floor(Math.min(...prices)) : 0;
  const maxPossiblePrice = prices.length > 0 ? Math.ceil(Math.max(...prices)) : 100;

  // Filter products by category and price
  const filteredProducts = products.filter((p) => {
    if (activeCategory && p.category !== activeCategory) return false;
    if (maxPrice !== null && p.price > maxPrice) return false;
    return true;
  });

  return (
    <main className="min-h-screen bg-white">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-ares-line bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5">
            <AresLogo className="h-8 w-8" />
            <div>
              <div className="text-sm font-bold text-ares-navy">{business.name}</div>
              <div className="text-[10px] text-muted-foreground">Online store</div>
            </div>
          </div>
          {business.phone && (
            <a href={`tel:${business.phone}`} className="text-xs font-medium text-ares-sea-deep hover:underline">
              {business.phone}
            </a>
          )}
        </div>
      </header>

      {/* Hero / banner */}
      <section className="border-b border-ares-line bg-gradient-to-br from-ares-mist to-white">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
          <h1 className="text-3xl font-bold tracking-tight text-ares-navy sm:text-4xl ares-serif">
            Welcome to {business.name}
          </h1>
          {business.description && (
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
              {business.description}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => setChatOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-transform hover:scale-105"
            >
              <MessageCircle className="h-4 w-4" />
              Chat with {business.name}
            </button>
            {products.length > 0 && (
              <a href="#products" className="inline-flex items-center gap-2 rounded-xl border border-ares-line bg-white px-5 py-3 text-sm font-semibold text-ares-navy hover:bg-ares-mist">
                <Package className="h-4 w-4" />
                Browse products
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Products */}
      {products.length === 0 ? (
        <section className="mx-auto max-w-5xl px-4 py-16 text-center">
          <Package className="mx-auto h-12 w-12 text-muted-foreground/40" />
          <h2 className="mt-4 text-lg font-semibold text-ares-navy">Products coming soon</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            We&apos;re still setting up our catalog. Chat with {business.name} — we&apos;d love to help.
          </p>
        </section>
      ) : (
        <section id="products" className="mx-auto max-w-5xl px-4 py-12">
          <h2 className="text-xl font-semibold text-ares-navy">Our products</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {filteredProducts.length} item{filteredProducts.length !== 1 ? "s" : ""} · Chat to order
          </p>

          {/* Category filter — clickable buttons */}
          {categories.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => setActiveCategory(null)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                  activeCategory === null
                    ? "bg-ares-navy text-white"
                    : "bg-ares-foam text-ares-sea-deep hover:bg-ares-mist"
                }`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setActiveCategory(activeCategory === c ? null : c)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition-colors ${
                    activeCategory === c
                      ? "bg-ares-navy text-white"
                      : "bg-ares-foam text-ares-sea-deep hover:bg-ares-mist"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}

          {/* Price range filter */}
          {products.length > 0 && (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-ares-line bg-ares-mist px-4 py-3">
              <span className="text-xs font-medium text-ares-sea-deep">Max price:</span>
              <input
                type="range"
                min={minPrice}
                max={maxPossiblePrice}
                value={maxPrice ?? maxPossiblePrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="flex-1 accent-ares-sea"
              />
              <span className="text-xs font-semibold text-ares-navy">
                {maxPrice !== null ? `GHS ${maxPrice}` : "All"}
              </span>
              {maxPrice !== null && maxPrice < maxPossiblePrice && (
                <button
                  onClick={() => setMaxPrice(null)}
                  className="text-[10px] text-muted-foreground hover:text-ares-sea-deep underline"
                >
                  Reset
                </button>
              )}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((p) => {
              const images = [p.imageUrl, p.image2Url, p.image3Url].filter(Boolean);
              return (
              <article
                key={p.id}
                onClick={() => {
                  window.dispatchEvent(new CustomEvent("ares-product-click", { detail: { productName: p.name } }));
                }}
                className="cursor-pointer overflow-hidden rounded-2xl border border-ares-line bg-white transition-shadow hover:shadow-md"
              >
                <div
                  className="relative aspect-square overflow-hidden bg-ares-mist"
                  onClick={(e) => {
                    if (images.length > 0) {
                      e.stopPropagation();
                      setGalleryProduct(p);
                      setGalleryImageIdx(0);
                    }
                  }}
                >
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt={p.imageAlt || p.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Package className="h-10 w-10 text-muted-foreground/30" />
                    </div>
                  )}
                  {images.length > 1 && (
                    <span className="absolute right-2 top-2 rounded-full bg-ares-navy/80 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                      {images.length} photos
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <div className="text-sm font-semibold text-ares-navy line-clamp-1">{p.name}</div>
                  {p.description && <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-2">{p.description}</p>}
                  <div className="mt-2 flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-ares-sea-deep">
                      {sym(p.currency)}{p.price.toFixed(2)}
                    </span>
                    <span className={`text-[10px] font-medium ${p.inStock ? "text-emerald-600" : "text-muted-foreground"}`}>
                      {p.inStock ? "In stock" : "Out"}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(p);
                      }}
                      disabled={!p.inStock}
                      className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#25D366] py-1.5 text-[10px] font-semibold text-white transition-colors hover:bg-[#1da851] disabled:opacity-40"
                    >
                      <ShoppingCart className="h-3 w-3" />
                      Add to cart
                    </button>
                  </div>
                </div>
              </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Full-screen image gallery */}
      {galleryProduct && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setGalleryProduct(null)}
        >
          <button
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            onClick={() => setGalleryProduct(null)}
          >
            <X className="h-5 w-5" />
          </button>
          <div className="relative max-h-[90vh] max-w-2xl" onClick={(e) => e.stopPropagation()}>
            {(() => {
              const images = [galleryProduct.imageUrl, galleryProduct.image2Url, galleryProduct.image3Url].filter(Boolean);
              const current = images[galleryImageIdx] || images[0];
              return (
                <>
                  <img src={current} alt={galleryProduct.name} className="max-h-[80vh] w-auto rounded-xl object-contain" />
                  <div className="mt-3 text-center text-white">
                    <div className="text-sm font-semibold">{galleryProduct.name}</div>
                    <div className="text-xs text-white/70">{sym(galleryProduct.currency)}{galleryProduct.price.toFixed(2)}</div>
                  </div>
                  {images.length > 1 && (
                    <div className="mt-3 flex justify-center gap-2">
                      {images.map((img, idx) => (
                        <button
                          key={idx}
                          onClick={() => setGalleryImageIdx(idx)}
                          className={`h-2 rounded-full transition-all ${idx === galleryImageIdx ? "w-8 bg-white" : "w-2 bg-white/40 hover:bg-white/60"}`}
                        />
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-ares-line bg-ares-mist py-6">
        <div className="mx-auto max-w-5xl px-4 text-center">
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <AresLogo className="h-5 w-5" />
            <span>Powered by ChattBiz</span>
          </div>
          <div className="mt-2 text-[10px] text-muted-foreground/50">
            Questions? <a href="mailto:support@chattbiz.com" className="underline hover:text-ares-sea-deep">support@chattbiz.com</a>
          </div>
        </div>
      </footer>

      {/* Floating chat */}
      <StoreChat
        slug={business.slug}
        businessName={business.name}
        agentName={business.agentName || business.name}
        products={products}
        externalOpen={chatOpen}
        onOpenChange={setChatOpen}
        paymentEnabled={paymentEnabled}
      />

      {/* Floating cart button */}
      {cart.length > 0 && (
        <button
          onClick={() => setShowCart(true)}
          className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-full bg-ares-navy px-5 py-3 text-sm font-semibold text-white shadow-lg hover:bg-ares-sea-deep"
        >
          <ShoppingCart className="h-4 w-4" />
          Cart ({cart.reduce((s, i) => s + i.quantity, 0)})
        </button>
      )}

      {/* Cart modal */}
      {showCart && (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onClick={() => setShowCart(false)}>
          <div className="w-full max-w-md rounded-t-2xl bg-white sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-ares-line p-4">
              <h3 className="text-sm font-bold text-ares-navy">Your Cart</h3>
              <button onClick={() => setShowCart(false)} className="rounded-lg p-1 text-muted-foreground hover:bg-ares-mist"><X className="h-4 w-4" /></button>
            </div>
            <div className="max-h-[50vh] overflow-y-auto p-4">
              {cart.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">Your cart is empty</p>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center gap-3 rounded-lg border border-ares-line p-2">
                      {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-10 w-10 rounded object-cover" /> : <Package className="h-10 w-10 text-muted-foreground/30" />}
                      <div className="flex-1 min-w-0">
                        <div className="truncate text-xs font-semibold text-ares-navy">{item.name}</div>
                        <div className="text-[11px] text-muted-foreground">{sym(item.currency)}{item.price.toFixed(2)}</div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateCartQty(item.id, -1)} className="flex h-6 w-6 items-center justify-center rounded bg-ares-mist text-ares-navy"><Minus className="h-3 w-3" /></button>
                        <span className="w-6 text-center text-xs font-semibold">{item.quantity}</span>
                        <button onClick={() => updateCartQty(item.id, 1)} className="flex h-6 w-6 items-center justify-center rounded bg-ares-mist text-ares-navy"><Plus className="h-3 w-3" /></button>
                        <button onClick={() => removeFromCart(item.id)} className="ml-1 flex h-6 w-6 items-center justify-center rounded text-rose-500 hover:bg-rose-50"><Trash2 className="h-3 w-3" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {cart.length > 0 && (
              <div className="border-t border-ares-line p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-semibold text-ares-navy">Total</span>
                  <span className="font-mono text-lg font-bold text-ares-sea-deep">{sym(cart[0]?.currency || "GHS")}{cartTotal.toFixed(2)}</span>
                </div>
                <button onClick={() => { setShowCart(false); setShowCheckout(true); }} className="w-full rounded-xl bg-ares-navy py-3 text-sm font-semibold text-white hover:bg-ares-sea-deep">
                  Checkout
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Checkout modal */}
      {showCheckout && (
        <CheckoutModal
          cart={cart}
          total={cartTotal}
          currency={cart[0]?.currency || "GHS"}
          businessSlug={business.slug}
          paymentEnabled={paymentEnabled}
          businessConfig={business.configuration}
          onClose={() => setShowCheckout(false)}
          onClearCart={() => setCart([])}
        />
      )}
    </main>
  );
}

// ===== Cart helper functions =====
function addToCartFn(product: any, cart: any[], setCart: any) {
  const existing = cart.find((i) => i.id === product.id);
  if (existing) {
    setCart(cart.map((i) => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
  } else {
    setCart([...cart, {
      id: product.id,
      name: product.name,
      price: product.price,
      currency: product.currency,
      quantity: 1,
      imageUrl: product.imageUrl,
    }]);
  }
}

function updateCartQtyFn(id: string, delta: number, cart: any[], setCart: any) {
  setCart(cart.map((i) => {
    if (i.id === id) {
      const newQty = i.quantity + delta;
      return newQty <= 0 ? null : { ...i, quantity: newQty };
    }
    return i;
  }).filter(Boolean));
}

function removeFromCartFn(id: string, cart: any[], setCart: any) {
  setCart(cart.filter((i) => i.id !== id));
}

// ===== Checkout Modal =====
function CheckoutModal({ cart, total, currency, businessSlug, paymentEnabled, businessConfig, onClose, onClearCart }: any) {
  const [fulfillmentType, setFulfillmentType] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryLocation, setDeliveryLocation] = useState("");
  const [deliveryTime, setDeliveryTime] = useState("");
  const [loading, setLoading] = useState(false);
  const [orderCode, setOrderCode] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!customerName.trim()) { setError("Please enter your name"); return; }
    if (fulfillmentType === "DELIVERY" && !deliveryLocation.trim()) { setError("Please enter your delivery location"); return; }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/store/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: businessSlug,
          items: cart.map((i: any) => ({ productName: i.name, quantity: i.quantity, unitPrice: i.price })),
          fulfillmentType,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          deliveryLocation: deliveryLocation.trim(),
          deliveryTime: deliveryTime.trim(),
          total,
        }),
      });
      const data = await res.json();
      if (data.orderCode) {
        setOrderCode(data.orderCode);
        onClearCart();
      } else {
        setError(data.error || "Failed to place order");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (orderCode) {
    // Parse payment info from business config
    let paymentInfo = ""; let momoAccountName = "";
    try { const c = JSON.parse(businessConfig || "{}"); paymentInfo = c.paymentInfo || ""; momoAccountName = c.momoAccountName || ""; } catch {}

    return (
      <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
        <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center" onClick={(e) => e.stopPropagation()}>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
            <Check className="h-8 w-8 text-emerald-600" />
          </div>
          <h3 className="text-lg font-bold text-ares-navy">Order placed!</h3>
          <p className="mt-2 text-sm text-muted-foreground">Your order code is</p>
          <div className="my-3 text-3xl font-bold text-ares-sea-deep font-mono">{orderCode}</div>
          <p className="text-xs text-muted-foreground">Use this as your payment reference.</p>
          {paymentEnabled && paymentInfo && (
            <div className="mt-4 rounded-lg bg-ares-mist p-4 text-left text-xs">
              <div className="font-semibold text-ares-navy">Payment Methods</div>
              <div className="mt-1 text-muted-foreground">{paymentInfo}</div>
              {momoAccountName && <div className="mt-1 text-muted-foreground">Account Name: {momoAccountName}</div>}
              <div className="mt-2 text-[11px] text-ares-sea-deep">Send a screenshot of your payment to confirm.</div>
            </div>
          )}
          <button onClick={onClose} className="mt-4 w-full rounded-xl bg-ares-navy py-3 text-sm font-semibold text-white hover:bg-ares-sea-deep">
            Done
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-t-2xl bg-white sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-ares-line p-4">
          <h3 className="text-sm font-bold text-ares-navy">Checkout</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-muted-foreground hover:bg-ares-mist"><X className="h-4 w-4" /></button>
        </div>
        <form onSubmit={submitOrder} className="max-h-[70vh] overflow-y-auto p-4 space-y-4">
          {/* Order summary */}
          <div className="rounded-lg bg-ares-mist p-3">
            <div className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Order Summary</div>
            {cart.map((item: any) => (
              <div key={item.id} className="mt-1 flex justify-between text-xs">
                <span className="text-ares-navy">{item.quantity}× {item.name}</span>
                <span className="text-muted-foreground">{sym(currency)}{(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
            <div className="mt-2 flex justify-between border-t border-ares-line pt-2 text-sm font-semibold">
              <span className="text-ares-navy">Total</span>
              <span className="text-ares-sea-deep">{sym(currency)}{total.toFixed(2)}</span>
            </div>
          </div>

          {/* Customer name */}
          <div>
            <label className="mb-1 block text-xs font-medium text-ares-navy">Your name *</label>
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Enter your name" className="w-full rounded-lg border border-ares-line px-3 py-2 text-sm focus:border-ares-sea focus:outline-none" />
          </div>

          {/* Phone */}
          <div>
            <label className="mb-1 block text-xs font-medium text-ares-navy">Phone number</label>
            <input value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} placeholder="0240000000" className="w-full rounded-lg border border-ares-line px-3 py-2 text-sm focus:border-ares-sea focus:outline-none" />
          </div>

          {/* Pickup or Delivery */}
          <div>
            <label className="mb-1 block text-xs font-medium text-ares-navy">Pickup or delivery? *</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setFulfillmentType("PICKUP")} className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${fulfillmentType === "PICKUP" ? "border-ares-sea bg-ares-foam text-ares-sea-deep" : "border-ares-line text-muted-foreground"}`}>Pickup</button>
              <button type="button" onClick={() => setFulfillmentType("DELIVERY")} className={`flex-1 rounded-lg border py-2 text-xs font-semibold ${fulfillmentType === "DELIVERY" ? "border-ares-sea bg-ares-foam text-ares-sea-deep" : "border-ares-line text-muted-foreground"}`}>Delivery</button>
            </div>
          </div>

          {fulfillmentType === "DELIVERY" && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-ares-navy">Delivery location *</label>
                <input value={deliveryLocation} onChange={(e) => setDeliveryLocation(e.target.value)} placeholder="e.g. East Legon, Accra" className="w-full rounded-lg border border-ares-line px-3 py-2 text-sm focus:border-ares-sea focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-ares-navy">Preferred delivery time</label>
                <input value={deliveryTime} onChange={(e) => setDeliveryTime(e.target.value)} placeholder="e.g. Tomorrow 3pm" className="w-full rounded-lg border border-ares-line px-3 py-2 text-sm focus:border-ares-sea focus:outline-none" />
              </div>
            </>
          )}

          {error && <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{error}</div>}

          <button type="submit" disabled={loading} className="w-full rounded-xl bg-ares-navy py-3 text-sm font-semibold text-white hover:bg-ares-sea-deep disabled:opacity-50">
            {loading ? "Placing order..." : `Place order · ${sym(currency)}${total.toFixed(2)}`}
          </button>
        </form>
      </div>
    </div>
  );
}
