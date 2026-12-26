"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import {
  Sparkles,
  Shield,
  MessageCircle,
  Search,
  Store,
  Globe,
  CheckCircle2,
  ArrowRight,
  Send,
  Bot,
  User,
  ShoppingBag,
  Truck,
} from "lucide-react";

function ChatPreview() {
  return (
    <div className="w-full max-w-sm mx-auto rounded-2xl border border-border bg-card shadow-xl shadow-primary/5 overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border bg-muted/50">
        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
          <Bot className="w-3.5 h-3.5 text-primary" />
        </div>
        <span className="text-sm font-semibold">Genie</span>
        <span className="ml-auto w-2 h-2 rounded-full bg-green-500" />
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-2">
          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
            <User className="w-3 h-3 text-muted-foreground" />
          </div>
          <div className="rounded-2xl rounded-tl-sm bg-muted px-3.5 py-2 text-sm max-w-[85%]">
            Something spicy under ₹300, no peanuts
          </div>
        </div>
        <div className="flex items-start gap-2 flex-row-reverse">
          <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
            <Bot className="w-3 h-3 text-primary" />
          </div>
          <div className="rounded-2xl rounded-tr-sm bg-primary/10 px-3.5 py-2 text-sm max-w-[85%]">
            Found 3 options! Here&apos;s a Schezwan Noodles bowl from Dragon Wok — ₹249, 30 min delivery.
          </div>
        </div>
        <div className="flex items-start gap-2">
          <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
            <User className="w-3 h-3 text-muted-foreground" />
          </div>
          <div className="rounded-2xl rounded-tl-sm bg-muted px-3.5 py-2 text-sm max-w-[85%]">
            Add a cold coffee too!
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2 px-4 py-3 border-t border-border">
        <div className="flex-1 rounded-full bg-muted px-4 py-2 text-xs text-muted-foreground">
          Tell Genie what you&apos;re craving...
        </div>
        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
          <Send className="w-3.5 h-3.5 text-primary-foreground" />
        </div>
      </div>
    </div>
  );
}

const steps = [
  {
    icon: MessageCircle,
    title: "Tell Genie",
    desc: "Describe your craving in plain language — cuisine, budget, dietary needs, anything.",
  },
  {
    icon: ShoppingBag,
    title: "Review Cart",
    desc: "Genie finds the best matches. Review your order, tweak it, and confirm.",
  },
  {
    icon: Truck,
    title: "Get Delivered",
    desc: "Your food is on its way. Track it in real-time until it arrives at your door.",
  },
];

const features = [
  {
    icon: Shield,
    title: "Safety First",
    desc: "Diet and allergen restrictions enforced in code, not prompts. Your safety is a guarantee.",
  },
  {
    icon: MessageCircle,
    title: "Natural Language",
    desc: "Multi-turn ordering with context. Say \"make it two\" or \"swap the paneer\" naturally.",
  },
  {
    icon: Search,
    title: "Smart Search",
    desc: "Finds restaurants, estimates delivery, and respects your budget — all automatically.",
  },
  {
    icon: Store,
    title: "120+ Restaurants",
    desc: "South Indian, Chinese, Biryani, Street Food, Healthy, Desserts across 6 cities.",
  },
  {
    icon: Globe,
    title: "MCP Compatible",
    desc: "Works with Claude Desktop, Cursor, or any MCP client. Use your favorite AI to order.",
  },
  {
    icon: CheckCircle2,
    title: "3-Step Ordering",
    desc: "Preview, confirm, place. Every order requires your explicit confirmation. No surprises.",
  },
];

const stats = [
  { value: "120+", label: "Restaurants" },
  { value: "3,000+", label: "Dishes" },
  { value: "6", label: "Cities" },
  { value: "8", label: "AI Tools" },
];

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center">
        <Sparkles className="w-8 h-8 animate-pulse text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background scroll-smooth">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 h-16">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-primary" />
            </div>
            <span className="font-bold text-lg">Twiggy</span>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/chat"
                className="cursor-pointer px-5 py-2.5 min-h-[44px] rounded-full bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all duration-200 flex items-center gap-2"
              >
                Open Genie <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="cursor-pointer px-4 py-2.5 min-h-[44px] rounded-full text-sm font-medium hover:bg-muted transition-all duration-200 flex items-center"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="cursor-pointer px-5 py-2.5 min-h-[44px] rounded-full bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all duration-200 flex items-center"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden py-20 md:py-28 px-6">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/[0.04] via-transparent to-transparent" />
          <div className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-primary/[0.03] blur-3xl" />

          <div className="relative max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              <div className="text-center lg:text-left">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
                  <Sparkles className="w-3.5 h-3.5" />
                  AI-Powered Food Ordering
                </div>
                <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08] mb-5">
                  Order food with
                  <br />
                  <span className="text-primary">just a conversation</span>
                </h1>
                <p className="text-lg text-muted-foreground max-w-lg mx-auto lg:mx-0 mb-8 leading-relaxed">
                  Genie understands your cravings, respects your diet, skips your allergens, and finds the perfect meal from 120+ restaurants across India.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                  <Link
                    href={user ? "/chat" : "/signup"}
                    className="cursor-pointer w-full sm:w-auto px-8 py-3.5 min-h-[48px] rounded-full bg-primary text-primary-foreground font-semibold text-base hover:opacity-90 transition-all duration-200 inline-flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
                  >
                    Start ordering <ArrowRight className="w-5 h-5" />
                  </Link>
                  <a
                    href="#how-it-works"
                    className="cursor-pointer w-full sm:w-auto px-8 py-3.5 min-h-[48px] rounded-full border border-border font-semibold text-base hover:bg-muted transition-all duration-200 inline-flex items-center justify-center gap-2"
                  >
                    See how it works
                  </a>
                </div>
              </div>

              <div className="flex justify-center lg:justify-end">
                <div className="relative">
                  <div className="pointer-events-none absolute -inset-8 rounded-full bg-primary/[0.06] blur-2xl" />
                  <div className="relative">
                    <ChatPreview />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-20 md:py-24 px-6 scroll-mt-20">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-3">How it works</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                Three steps to your next meal
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 relative">
              <div className="hidden md:block absolute top-10 left-[calc(16.67%+24px)] right-[calc(16.67%+24px)] border-t-2 border-dashed border-border" />

              {steps.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="relative flex flex-col items-center text-center px-4">
                  <div className="relative z-10 w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
                    <Icon className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-[260px]">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-20 md:py-24 px-6 bg-muted/30">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-14">
              <p className="text-sm font-semibold text-primary uppercase tracking-widest mb-3">Features</p>
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">
                Why Genie is different
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {features.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="group p-6 rounded-2xl bg-card/60 hover:bg-card hover:shadow-lg hover:shadow-primary/[0.04] transition-all duration-200 cursor-default"
                >
                  <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/15 transition-colors duration-200">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="font-semibold text-base mb-1.5">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stats Bar */}
        <section className="py-14 md:py-16 px-6 border-y border-border bg-card/50">
          <div className="max-w-4xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {stats.map(({ value, label }) => (
                <div key={label} className="text-center">
                  <div className="text-3xl md:text-4xl font-bold tracking-tight text-primary mb-1">
                    {value}
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">
                    {label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative py-24 md:py-32 px-6 overflow-hidden">
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-primary/[0.04] blur-3xl" />

          <div className="relative max-w-2xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Ready to order?
            </h2>
            <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
              Create an account in 30 seconds and start ordering with AI.
            </p>
            <Link
              href={user ? "/chat" : "/signup"}
              className="cursor-pointer px-8 py-3.5 min-h-[48px] rounded-full bg-primary text-primary-foreground font-semibold text-base hover:opacity-90 transition-all duration-200 inline-flex items-center gap-2 shadow-lg shadow-primary/20"
            >
              {user ? "Open Genie" : "Create account"}{" "}
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>Twiggy × Genie — India AI Open 2026</p>
          <p>Built with Next.js, MCP, Vercel AI SDK</p>
        </div>
      </footer>
    </div>
  );
}
