"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import {
  Shield,
  MessageCircle,
  Search,
  Store,
  Globe,
  CheckCircle2,
  Send,
  Bot,
  User,
  ShoppingBag,
  Truck,
  Utensils,
} from "lucide-react";

function ChatPreview() {
  return (
    <div className="w-full max-w-sm mx-auto rounded-2xl border border-border bg-card shadow-xl shadow-black/5 overflow-hidden">
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border bg-muted/50">
        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
          <Bot className="w-3.5 h-3.5 text-primary" />
        </div>
        <span className="text-sm font-semibold">Genie</span>
        <span className="ml-auto w-2 h-2 rounded-full bg-green-500" />
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div className="self-start rounded-2xl rounded-tl-sm bg-muted px-3.5 py-2 text-sm max-w-[85%]">
          Something spicy under ₹300, no peanuts
        </div>
        <div className="self-end rounded-2xl rounded-tr-sm bg-primary/10 px-3.5 py-2 text-sm max-w-[85%]">
          Found 3 options! Schezwan Noodles from Dragon Wok — ₹249, 30 min.
        </div>
        <div className="self-start rounded-2xl rounded-tl-sm bg-muted px-3.5 py-2 text-sm max-w-[85%]">
          Add a cold coffee too
        </div>
      </div>
      <div className="flex items-center gap-2 px-4 py-3 border-t border-border">
        <div className="flex-1 rounded-full bg-muted px-4 py-2 text-xs text-muted-foreground">
          Tell Genie what you want...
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
    title: "Describe your craving",
    desc: "Cuisine, budget, dietary needs — say it however you want.",
  },
  {
    icon: ShoppingBag,
    title: "Review and tweak",
    desc: "Genie finds matches. Adjust quantities, swap dishes, confirm.",
  },
  {
    icon: Truck,
    title: "Track delivery",
    desc: "Your food is on its way. Follow it until it reaches your door.",
  },
];

const features = [
  {
    icon: Shield,
    title: "Diet and allergen safety",
    desc: "Restrictions enforced in code. Veg, Jain, allergen-free — the system blocks violations before they reach your cart.",
  },
  {
    icon: MessageCircle,
    title: "Conversational ordering",
    desc: "Multi-turn context. \"Make it two\", \"swap the paneer\", \"add a dessert\" — Genie follows along.",
  },
  {
    icon: Search,
    title: "Automatic search and ETA",
    desc: "Restaurants filtered by city, cuisine, budget. Delivery times calculated from real distance.",
  },
  {
    icon: Store,
    title: "120 restaurants, 6 cities",
    desc: "South Indian, Chinese, Biryani, Street Food, Healthy, Desserts, North Indian, Seafood.",
  },
  {
    icon: Globe,
    title: "Works with MCP clients",
    desc: "Connect from Claude Desktop, Cursor, or any MCP-compatible assistant with a bearer token.",
  },
  {
    icon: CheckCircle2,
    title: "Preview before you pay",
    desc: "Every order goes through preview and explicit confirmation. No accidental charges.",
  },
];

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center">
        <Utensils className="w-6 h-6 animate-pulse text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-full bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 h-16">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Utensils className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg">Twiggy</span>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/chat"
                className="cursor-pointer px-5 py-2.5 min-h-[44px] rounded-full bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-all duration-200 flex items-center"
              >
                Open Genie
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
        <section className="py-20 md:py-28 px-6">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
              <div className="text-center lg:text-left">
                <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight leading-[1.08] mb-5">
                  Order food with a conversation
                </h1>
                <p className="text-lg text-muted-foreground max-w-lg mx-auto lg:mx-0 mb-8 leading-relaxed">
                  Genie understands your cravings, respects your diet, skips your
                  allergens, and finds the right meal from 120 restaurants across
                  6 Indian cities.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
                  <Link
                    href={user ? "/chat" : "/signup"}
                    className="cursor-pointer w-full sm:w-auto px-8 py-3.5 min-h-[48px] rounded-full bg-primary text-primary-foreground font-semibold text-base hover:opacity-90 transition-all duration-200 inline-flex items-center justify-center"
                  >
                    Start ordering
                  </Link>
                  <a
                    href="#how-it-works"
                    className="cursor-pointer w-full sm:w-auto px-8 py-3.5 min-h-[48px] rounded-full border border-border font-semibold text-base hover:bg-muted transition-all duration-200 inline-flex items-center justify-center"
                  >
                    How it works
                  </a>
                </div>
              </div>
              <div className="flex justify-center lg:justify-end">
                <ChatPreview />
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="py-20 md:py-24 px-6 scroll-mt-20">
          <div className="max-w-4xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-center mb-14">
              How it works
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 relative">
              <div className="hidden md:block absolute top-10 left-[calc(16.67%+24px)] right-[calc(16.67%+24px)] border-t-2 border-dashed border-border" />

              {steps.map(({ icon: Icon, title, desc }) => (
                <div key={title} className="relative flex flex-col items-center text-center px-4">
                  <div className="relative z-10 w-20 h-20 rounded-2xl bg-muted flex items-center justify-center mb-5">
                    <Icon className="w-8 h-8 text-foreground" />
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

        {/* Features */}
        <section className="py-20 md:py-24 px-6 border-y border-border">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-center mb-14">
              Built for real orders
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
              {features.map(({ icon: Icon, title, desc }) => (
                <div key={title}>
                  <Icon className="w-5 h-5 text-primary mb-3" />
                  <h3 className="font-semibold text-base mb-1.5">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 md:py-32 px-6">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
              Try it now
            </h2>
            <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
              Sign up, tell Genie what you want, and place your first order
              in under a minute.
            </p>
            <Link
              href={user ? "/chat" : "/signup"}
              className="cursor-pointer px-8 py-3.5 min-h-[48px] rounded-full bg-primary text-primary-foreground font-semibold text-base hover:opacity-90 transition-all duration-200 inline-flex items-center"
            >
              {user ? "Open Genie" : "Create account"}
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-sm text-muted-foreground">
          <p>Twiggy Genie</p>
          <p>India AI Open 2026</p>
        </div>
      </footer>
    </div>
  );
}
