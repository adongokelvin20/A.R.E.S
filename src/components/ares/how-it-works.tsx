"use client";

const STEPS = [
  {
    num: "01",
    title: "Sign up and pick your business type",
    desc: "Choose from 40+ business types across 10 industries. Your dashboard and assistant adapt to match.",
  },
  {
    num: "02",
    title: "Add your products and share your store link",
    desc: "Upload your catalog with images — the assistant analyzes each one so it can recognize products when customers describe them. Share your store link anywhere.",
  },
  {
    num: "03",
    title: "Your assistant starts working",
    desc: "Customers visit your store link and chat with your assistant. It answers questions, recommends products, takes orders with delivery details, and remembers every customer.",
  },
];

export function AresHowItWorks() {
  return (
    <section id="how" className="relative py-24 sm:py-32 bg-white">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-ares-line bg-ares-foam/50 px-3 py-1 text-[11px] font-medium text-ares-sea-deep">
            How it works
          </div>
          <h2 className="text-balance text-3xl font-semibold leading-tight tracking-tight text-ares-navy sm:text-4xl ares-serif">
            From signup to your first<br />handled order in minutes.
          </h2>
        </div>

        {/* Steps */}
        <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.num} className="relative">
              <div className="font-mono text-5xl font-bold text-ares-sea/20">{s.num}</div>
              <h3 className="mt-3 text-lg font-semibold text-ares-navy">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
