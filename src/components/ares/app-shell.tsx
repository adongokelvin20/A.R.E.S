"use client";

import { useState, useEffect, useCallback } from "react";
import { AresLogo } from "./logo";
import { AresSidebar, NavItem } from "./app-shell/sidebar";
import { AresOverview } from "./app-shell/overview";
import { AresProducts } from "./app-shell/products";
import { AresOrders } from "./app-shell/orders";
import { AresConversations } from "./app-shell/conversations";
import { AresAutomations } from "./app-shell/automations";
import { AresIntegrations } from "./app-shell/integrations";
import { AresAiChatPanel } from "./app-shell/ai-chat";
import { AresSettings } from "./app-shell/settings";
import { AresAudit } from "./app-shell/audit";
import { AresPricing as AresDashboardPricing } from "./app-shell/pricing";
import { AresArchives } from "./app-shell/archives";
import { AresOrderLookup } from "./app-shell/order-lookup";
import { AresPaymentScreenshots } from "./app-shell/payment-screenshots";
import { OnboardingGuide } from "./onboarding-guide";
import { Skeleton } from "@/components/ui/skeleton";
import { signOut } from "next-auth/react";
import { AlertCircle } from "lucide-react";
import { PricingModal } from "./pricing-modal";

interface AppShellProps {
  businessId: string;
  businessName: string;
  businessType: string;
  ownerName: string;
  needsOnboarding: boolean;
  onOnboarded: () => void;
  locked?: boolean;
}

type View =
  | "overview"
  | "products"
  | "orders"
  | "conversations"
  | "ai"
  | "integrations"
  | "pricing"
  | "archives"
  | "payments"
  | "lookup"
  | "audit"
  | "settings";

const NAV: NavItem[] = [
  { id: "overview", label: "Overview", icon: "layout" },
  { id: "products", label: "Products", icon: "package" },
  { id: "orders", label: "Orders", icon: "shopping-bag" },
  { id: "lookup", label: "Order Lookup", icon: "search" },
  { id: "payments", label: "Payments", icon: "image" },
  { id: "conversations", label: "Conversations", icon: "message" },
  { id: "ai", label: "Ask my AI", icon: "sparkles" },
  { id: "integrations", label: "Integrations", icon: "plug" },
  { id: "pricing", label: "Plans", icon: "crown" },
  { id: "archives", label: "Archives", icon: "calendar" },
  { id: "audit", label: "Audit log", icon: "scroll" },
  { id: "settings", label: "Settings", icon: "settings" },
];

export function AresAppShell({
  businessId,
  businessName,
  businessType,
  ownerName,
  needsOnboarding,
  onOnboarded,
  locked = false,
}: AppShellProps) {
  const [view, setView] = useState<View>("overview");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [subscription, setSubscription] = useState<any>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);

  // Show onboarding guide on first visit (stored in localStorage)
  useEffect(() => {
    try {
      const seen = localStorage.getItem("chattbiz_onboarding_seen");
      const userBusinessId = localStorage.getItem("chattbiz_business_id");
      // Show if: never seen before OR if the business ID changed (new account)
      if (!seen || userBusinessId !== businessId) {
        setShowOnboarding(true);
        localStorage.setItem("chattbiz_onboarding_seen", "true");
        localStorage.setItem("chattbiz_business_id", businessId);
      }
    } catch {}
  }, [businessId]);
  const [showPricing, setShowPricing] = useState(locked); // if locked server-side, show pricing immediately

  // Check subscription status on mount
  useEffect(() => {
    fetch("/api/subscription/status")
      .then((r) => {
        if (!r.ok) throw new Error("status " + r.status);
        return r.json();
      })
      .then((sub) => {
        if (sub && typeof sub === "object") {
          setSubscription(sub);
          // Show pricing if access is denied
          if (sub.hasAccess === false) {
            setShowPricing(true);
          }
        }
      })
      .catch(() => {
        // If the subscription check fails AND we're already locked (server-side),
        // stay locked. Don't override the server's lock decision.
        if (!locked) {
          setSubscription({ hasAccess: true, status: "TRIAL", daysLeft: 7 });
        }
      });
  }, [locked]);

  // ===== HARDCORE notification system for new orders =====
  // Always requests permission, polls every 15 seconds, shows BOTH browser
  // notifications AND in-app toast notifications. This is a key feature.
  useEffect(() => {
    // Aggressively request notification permission
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission().then((perm) => {
          if (perm === "denied") {
            // If denied, show a toast telling the owner to enable notifications
            toast({
              title: "Enable notifications",
              description: "You'll miss new order alerts. Click the lock icon in your browser → Allow notifications.",
            });
          }
        }).catch(() => {});
      }
    }

    let lastCheck = new Date(Date.now() - 5 * 60 * 1000);
    let seenOrderIds = new Set<string>();

    const checkNewOrders = async () => {
      try {
        const res = await fetch(`/api/notifications?since=${lastCheck.toISOString()}`);
        if (!res.ok) return;
        const data = await res.json();
        lastCheck = new Date(data.checkedAt);

        for (const order of data.orders ?? []) {
          if (!seenOrderIds.has(order.id)) {
            seenOrderIds.add(order.id);
            const symbol = order.currency === "GHS" ? "GH₵" : order.currency;
            const orderText = `${order.customerName} ordered ${order.itemCount} item${order.itemCount === 1 ? "" : "s"} — ${symbol}${order.total.toFixed(2)} via ${order.channel === "WHATSAPP" ? "WhatsApp" : "Store"}`;

            // 1. Browser notification (if permission granted)
            if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
              try {
                new Notification("New order! 🎉", {
                  body: orderText,
                  icon: "/icon.svg",
                  tag: order.id,
                  requireInteraction: true, // stays until the user interacts
                });
              } catch {}
            }

            // 2. In-app toast notification (always shows, even if browser notifications denied)
            toast({
              title: "New order! 🎉",
              description: orderText,
            });

            // 3. Play a sound (if possible)
            try {
              const audio = new Audio("data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=");
              audio.volume = 0.3;
              audio.play().catch(() => {});
            } catch {}
          }
        }
      } catch {}
    };

    // Check immediately, then every 15 seconds (faster)
    checkNewOrders();
    const interval = setInterval(checkNewOrders, 15 * 1000);
    return () => clearInterval(interval);
  }, []);

  // ===== Order time reminders =====
  // Checks for upcoming orders (delivery/pickup within 60 min) every 5 minutes
  useEffect(() => {
    const checkUpcomingOrders = async () => {
      try {
        const res = await fetch("/api/notifications?since=" + new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());
        if (!res.ok) return;
        const data = await res.json();
        const now = new Date();

        for (const order of data.orders ?? []) {
          // Check if this order has a delivery/pickup time coming up
          // The order data doesn't include deliveryTime directly, so we need to
          // check the full order. For now, we'll skip this if the API doesn't return it.
          // This is a placeholder — the real check would parse deliveryTime/deliveryTime
        }
      } catch {}
    };

    // Check every 5 minutes
    const interval = setInterval(checkUpcomingOrders, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/ares/dashboard?t=${Date.now()}`);
      if (res.status === 401) {
        // session expired
        window.location.reload();
        return;
      }
      const text = await res.text();
      if (!text) {
        setLoadError("The dashboard returned an empty response. Please try refreshing.");
        setData(null);
        return;
      }
      let json: any;
      try {
        json = JSON.parse(text);
      } catch {
        setLoadError("Couldn't parse the dashboard response. Please refresh the page.");
        setData(null);
        return;
      }
      if (json?.error) {
        setLoadError(json.error);
        setData(null);
      } else {
        setData(json);
      }
    } catch (e: any) {
      console.error("dashboard load failed", e);
      setLoadError(e?.message ?? "Failed to load dashboard. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (needsOnboarding) {
    return (
      <OnboardingGate
        businessId={businessId}
        ownerName={ownerName}
        onOnboarded={onOnboarded}
      />
    );
  }

  return (
    <div className="flex min-h-screen bg-ares-mist">
      {/* Sidebar */}
      <AresSidebar
        nav={NAV}
        active={view}
        onSelect={(v) => { setView(v as View); setSidebarOpen(false); }}
        businessName={businessName}
        businessType={businessType}
        ownerName={ownerName}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={() => {
          signOut({ redirect: false }).then(() => {
            window.location.href = "/";
          });
        }}
      />

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <div className="flex items-center justify-between border-b border-ares-line bg-white px-4 py-3 lg:hidden">
          <button
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg border border-ares-line p-2 text-ares-navy"
            aria-label="Open menu"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </button>
          <div className="flex items-center gap-2">
            <AresLogo className="h-7 w-7" />
            <span className="font-mono text-sm font-bold tracking-wider text-ares-navy">ChattBiz</span>
          </div>
          <div className="w-9" />
        </div>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {loading ? (
            <div className="space-y-4">
              <Skeleton className="h-24 rounded-2xl" />
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[1,2,3,4].map((i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
              </div>
              <Skeleton className="h-72 rounded-2xl" />
            </div>
          ) : loadError ? (
            <div className="flex min-h-[60vh] items-center justify-center">
              <div className="max-w-md text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                  <AlertCircle className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-semibold text-ares-navy">Couldn't load your dashboard</h2>
                <p className="mt-2 text-sm text-muted-foreground">{loadError}</p>
                <button onClick={load} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-ares-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-ares-sea-deep">
                  Try again
                </button>
              </div>
            </div>
          ) : !data ? (
            <div className="flex min-h-[60vh] items-center justify-center">
              <div className="max-w-md text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-ares-foam text-ares-sea-deep">
                  <AlertCircle className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-semibold text-ares-navy">No data available</h2>
                <p className="mt-2 text-sm text-muted-foreground">We couldn't load your business data. Please try again.</p>
                <button onClick={load} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-ares-navy px-5 py-2.5 text-sm font-semibold text-white hover:bg-ares-sea-deep">
                  Refresh
                </button>
              </div>
            </div>
          ) : (
            <>
              {view === "overview" && <AresOverview data={data} onNavigate={setView} />}
              {view === "products" && <AresProducts data={data} onChanged={load} />}
              {view === "orders" && <AresOrders data={data} onChanged={load} />}
              {view === "conversations" && <AresConversations data={data} />}
              {view === "ai" && <AresAiChatPanel data={data} />}
              {view === "automations" && <AresAutomations data={data} />}
              {view === "integrations" && <AresIntegrations data={data} onChanged={load} />}
              {view === "pricing" && <AresDashboardPricing data={data} onChanged={load} />}
              {view === "lookup" && <AresOrderLookup data={data} />}
              {view === "payments" && <AresPaymentScreenshots />}
              {view === "archives" && <AresArchives />}
              {view === "audit" && <AresAudit data={data} />}
              {view === "settings" && <AresSettings data={data} onChanged={load} />}
            </>
          )}

          {/* Support email footer */}
          <div className="mt-auto border-t border-ares-line bg-ares-mist px-4 py-3 text-center">
            <p className="text-[10px] text-muted-foreground">
              Need help? <a href="mailto:support@chattbiz.com" className="font-medium text-ares-sea-deep underline hover:text-ares-sea">support@chattbiz.com</a>
            </p>
          </div>
        </main>
      </div>

      {/* Trial banner */}
      {subscription?.status === "TRIAL" && subscription.daysLeft <= 3 && subscription.daysLeft > 0 && (
        <div className="fixed bottom-4 right-4 z-40 rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-lg">
          <div className="text-xs font-semibold text-amber-800">
            Free trial ends in {subscription.daysLeft} day{subscription.daysLeft === 1 ? "" : "s"}
          </div>
          <button
            onClick={() => setShowPricing(true)}
            className="mt-1.5 text-[11px] font-medium text-amber-700 underline"
          >
            Choose a plan →
          </button>
        </div>
      )}

      {/* Pricing modal (when trial expired or user clicks upgrade) */}
      {showPricing && (
        <PricingModal
          onClose={() => {
            // Only allow closing if they have access AND not server-locked
            if (subscription?.hasAccess && !locked) setShowPricing(false);
          }}
          onSubscribed={() => {
            setShowPricing(false);
            window.location.reload();
          }}
        />
      )}

      {/* Onboarding guide — shows on first visit, swipeable */}
      <OnboardingGuide open={showOnboarding} onClose={() => setShowOnboarding(false)} />
    </div>
  );
}

function OnboardingGate({
  businessId,
  ownerName,
  onOnboarded,
}: {
  businessId: string;
  ownerName: string;
  onOnboarded: () => void;
}) {
  // Lazy load to keep bundle smaller
  const [Comp, setComp] = useState<React.ComponentType<any> | null>(null);
  useEffect(() => {
    import("./onboarding").then((m) => setComp(() => m.AresOnboarding));
  }, []);
  if (!Comp) return null;
  return (
    <Comp
      businessId={businessId}
      ownerName={ownerName}
      onComplete={onOnboarded}
    />
  );
}
