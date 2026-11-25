"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQS = [
  {
    q: "What is ChattBiz?",
    a: "ChattBiz is a digital employee for your business. It's an AI agent that chats with your customers on your store link, takes orders, verifies payments, manages inventory, and runs operations 24/7 — so you can focus on growing your business.",
  },
  {
    q: "How does ChattBiz work?",
    a: "You sign up, add your products with images, and share your store link. When customers visit your link, they chat with your AI agent. The agent greets them by name, recommends products, takes orders with delivery details, verifies payments via screenshot analysis, and logs everything to your dashboard. You get your own custom store link like yourname.chattbiz.com.",
  },
  {
    q: "How does payment verification work?",
    a: "When a customer pays via Mobile Money, they upload a screenshot of their payment. Our AI reads the screenshot and checks 7 things: is it a real payment, the amount matches, the recipient name matches, the order code matches, the date is correct, and more. If all checks pass, the order is auto-verified. You can also manually review all screenshots in the Payments tab.",
  },
  {
    q: "Can customers send voice notes?",
    a: "Yes. Customers can tap the microphone button in the chat to send voice notes. Our AI transcribes their speech and responds naturally — perfect for customers who prefer talking over typing.",
  },
  {
    q: "What's included in the free trial?",
    a: "The 14-day free trial includes everything: full AI agent, unlimited customer chats, voice notes, product management with 3 images each, order logging, VLM payment verification, payment screenshots log, conversations history, CEO dashboard access, onboarding guide, and more. No credit card needed to start.",
  },
  {
    q: "What happens after the free trial?",
    a: "After 14 days, you choose a plan: GHC 120/month or GHC 1,100/year. Both plans include all core features. The annual plan saves you GHC 340 and includes priority support, weekly archives, and global brain (shared learning across all businesses).",
  },
  {
    q: "Can I use my own domain name?",
    a: "Every business automatically gets a custom store link like yourname.chattbiz.com. This is included free with every plan. You can share this link on WhatsApp, Instagram, Facebook, or anywhere else.",
  },
  {
    q: "Does the AI remember returning customers?",
    a: "Yes. When a customer returns to your store, the AI recognizes them by their session and greets them by name. It remembers their previous conversations and preferences — making every interaction feel personal.",
  },
  {
    q: "What types of businesses can use ChattBiz?",
    a: "ChattBiz supports 40+ business types across 8 industries: Retail (clothing, electronics), Food (restaurants, bakeries), Health (pharmacies, clinics), Real Estate, Services (salons, barbershops), and more. Each business type gets a customized dashboard and agent personality.",
  },
  {
    q: "Is my data secure?",
    a: "Yes. Every business gets its own isolated environment. Your products, orders, customers, and conversations are private to your business. The AI agent only learns from your catalog and your conversations — it never shares data between businesses.",
  },
  {
    q: "How do I get support?",
    a: "You can email us at support@chattbiz.com. Annual plan subscribers get priority support. You can also use the 'Ask my AI' tab in your dashboard — your AI assistant can answer questions about the system.",
  },
];

export function AresFAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="py-24 bg-white">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="text-center">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-ares-line bg-ares-foam/50 px-3 py-1 text-xs font-medium text-ares-sea-deep">
            FAQ
          </div>
          <h2 className="text-balance text-3xl font-semibold tracking-tight text-ares-navy sm:text-4xl ares-serif">
            Frequently asked questions
          </h2>
          <p className="mt-4 text-base text-muted-foreground">
            Everything you need to know about ChattBiz. Can't find an answer? Email us at support@chattbiz.com
          </p>
        </div>

        <div className="mt-12 space-y-3">
          {FAQS.map((faq, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-2xl border border-ares-line bg-white"
            >
              <button
                onClick={() => setOpen(open === i ? null : i)}
                className="flex w-full items-center justify-between px-5 py-4 text-left"
              >
                <span className="text-sm font-semibold text-ares-navy">{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                    open === i ? "rotate-180" : ""
                  }`}
                />
              </button>
              {open === i && (
                <div className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
