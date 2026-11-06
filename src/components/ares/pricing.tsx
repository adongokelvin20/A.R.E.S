"use client";

import { Check, Crown, Calendar, Sparkles, X } from "lucide-react";
import Link from "next/link";

const PLANS = [
  {
    name: "Free Trial",
    price: "GHC 0",
    period: "14 days",
    description: "Try everything free for 14 days. No card needed.",
    features: [
      "Full AI assistant for 14 days",
      "Unlimited customer chats",
      "Store link + WhatsApp",
      "All features unlocked",
    ],
    cta: "Start free trial",
    href: "/auth",
    highlight: false,
    icon: Sparkles,
  },
  {
    name: "Annual",
    price: "GHC 1,100",
    period: "per year",
    description: "Best value — save GHC 340 vs monthly.",
    features: [
      "Everything in trial, forever",
      "Weekly performance archives",
      "Global brain — gets smarter over time",
      "Priority support",
      "Save GHC 340 vs monthly",
    ],
    cta: "Get annual",
    href: "/auth",
    highlight: true,
    icon: Crown,
  },
  {
    name: "Monthly",
    price: "GHC 120",
    period: "per month",
    description: "Flexible month-to-month. Cancel anytime.",
    features: [
      "Everything in annual",
      "Month-to-month flexibility",
      "Cancel anytime",
      "Weekly archives",
    ],
    cta: "Get monthly",
    href: "/auth",
    highlight: false,
    icon: Calendar,
  },
];

// Feature comparison table — what you get with each plan
const COMPARISON = [
  { feature: "AI Agent (24/7 chat)", trial: true, annual: true, monthly: true },
  { feature: "Unlimited customer conversations", trial: true, annual: true, monthly: true },
  { feature: "Voice notes (speech-to-text)", trial: true, annual: true, monthly: true },
  { feature: "Product management (3 images each)", trial: true, annual: true, monthly: true },
  { feature: "AI image analysis (auto descriptions)", trial: true, annual: true, monthly: true },
  { feature: "Order logging with negotiated prices", trial: true, annual: true, monthly: true },
  { feature: "VLM payment verification (7 checks)", trial: true, annual: true, monthly: true },
  { feature: "Payment screenshots log", trial: true, annual: true, monthly: true },
  { feature: "Conversations history", trial: true, annual: true, monthly: true },
  { feature: "CEO dashboard access", trial: true, annual: true, monthly: true },
  { feature: "Weekly archives + dashboard reset", trial: false, annual: true, monthly: true },
  { feature: "Global Brain (shared learning)", trial: false, annual: true, monthly: true },
  { feature: "Priority AI response speed", trial: false, annual: true, monthly: false },
  { feature: "Embeddable chat widget", trial: true, annual: true, monthly: true },
  { feature: "Multi-sector support", trial: true, annual: true, monthly: true },
  { feature: "Onboarding guide", trial: true, annual: true, monthly: true },
  { feature: "Google Search Console integration", trial: true, annual: true, monthly: true },
  { feature: "Custom store link (yourname.chattbiz.com)", trial: true, annual: true, monthly: true },
  { feature: "Priority support", trial: false, annual: true, monthly: false },
  { feature: "Cancel anytime", trial: false, annual: true, monthly: true },
];

export function AresPricing() {
  return (
    <section id="pricing" className="relative py-24 bg-ares-mist">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-ares-sea/20 bg-white px-3 py-1 text-xs font-medium text-ares-sea-deep">
            Pricing
          </div>
          <h2 className="text-balance text-3xl font-semibold tracking-tight text-ares-navy sm:text-4xl ares-serif">
            Simple, honest pricing.
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Start free for 14 days. Then choose a plan that works for you. No credit card needed to start.
          </p>
        </div>

        {/* Pricing cards */}
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`relative overflow-hidden rounded-3xl border-2 p-6 ${
                plan.highlight
                  ? "border-ares-sea bg-white shadow-[0_8px_32px_-8px_rgba(2,132,166,0.2)]"
                  : "border-ares-line bg-white"
              }`}
            >
              {plan.highlight && (
                <div className="absolute right-4 top-4 rounded-full bg-ares-sea px-2.5 py-1 text-[10px] font-semibold text-white">
                  BEST VALUE
                </div>
              )}
              <div className="flex items-center gap-2">
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${plan.highlight ? "bg-ares-foam text-ares-sea-deep" : "bg-ares-mist text-ares-navy"}`}>
                  <plan.icon className="h-5 w-5" />
                </div>
                <div className="text-sm font-semibold text-ares-navy">{plan.name}</div>
              </div>

              <div className="mt-5">
                <span className="font-mono text-3xl font-bold text-ares-navy">{plan.price}</span>
                <span className="ml-1.5 text-sm text-muted-foreground">{plan.period}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{plan.description}</p>

              <ul className="mt-5 space-y-2">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs text-ares-navy">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    {f}
                  </li>
                ))}
              </ul>

              <Link
                href={plan.href}
                className={`mt-6 flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                  plan.highlight
                    ? "bg-ares-navy text-white hover:bg-ares-sea-deep"
                    : "border border-ares-line bg-white text-ares-navy hover:bg-ares-mist"
                }`}
              >
                {plan.cta} →
              </Link>
            </div>
          ))}
        </div>

        {/* Feature comparison table */}
        <div className="mt-16 overflow-hidden rounded-2xl border border-ares-line bg-white">
          <div className="border-b border-ares-line bg-ares-mist px-6 py-4">
            <h3 className="text-sm font-bold text-ares-navy">What you get with each plan</h3>
            <p className="mt-1 text-xs text-muted-foreground">Full feature breakdown — no hidden costs, no surprises</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-ares-line">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-ares-navy">Feature</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-ares-navy">Free Trial</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-ares-sea-deep bg-ares-foam/50">Annual</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-ares-navy">Monthly</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row, i) => (
                  <tr key={i} className={i % 2 === 0 ? "bg-white" : "bg-ares-mist/30"}>
                    <td className="px-6 py-2.5 text-xs text-ares-navy">{row.feature}</td>
                    <td className="px-4 py-2.5 text-center">
                      {row.trial ? (
                        <Check className="mx-auto h-4 w-4 text-emerald-600" />
                      ) : (
                        <X className="mx-auto h-4 w-4 text-slate-300" />
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center bg-ares-foam/20">
                      {row.annual ? (
                        <Check className="mx-auto h-4 w-4 text-emerald-600" />
                      ) : (
                        <X className="mx-auto h-4 w-4 text-slate-300" />
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-center">
                      {row.monthly ? (
                        <Check className="mx-auto h-4 w-4 text-emerald-600" />
                      ) : (
                        <X className="mx-auto h-4 w-4 text-slate-300" />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
