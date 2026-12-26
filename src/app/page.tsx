"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import {
  Sparkles,
  Shield,
  Zap,
  MessageSquare,
  ArrowRight,
  ChefHat,
  Globe,
} from "lucide-react";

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
    <div className="min-h-full bg-background">
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-30">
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
                className="px-5 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity flex items-center gap-2"
              >
                Open Genie <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="px-4 py-2 rounded-xl text-sm font-medium hover:bg-muted transition-colors"
                >
                  Sign in
                </Link>
                <Link
                  href="/signup"
                  className="px-5 py-2 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition-opacity"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <section className="py-24 px-6">
          <div className="max-w-4xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
              <Sparkles className="w-4 h-4" />
              AI-Powered Food Ordering
            </div>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tight leading-[1.1] mb-6">
              Just tell Genie
              <br />
              <span className="text-primary">what you&apos;re craving</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
              Order food from 120+ restaurants across 6 cities with a simple
              conversation. Genie respects your diet, avoids your allergens, and
              finds the perfect meal — every time.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link
                href={user ? "/chat" : "/signup"}
                className="px-8 py-3.5 rounded-2xl bg-primary text-primary-foreground font-semibold text-lg hover:opacity-90 transition-opacity inline-flex items-center gap-2 shadow-lg shadow-primary/20"
              >
                Start ordering <ArrowRight className="w-5 h-5" />
              </Link>
            </div>

            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
              {[
                '"Order something spicy under ₹300, no peanuts"',
                '"Get me a light Jain lunch"',
                '"Chicken biryani for two, quick delivery"',
              ].map((prompt) => (
                <div
                  key={prompt}
                  className="px-5 py-4 rounded-2xl border bg-card text-sm text-muted-foreground italic"
                >
                  {prompt}
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-6 bg-muted/30">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-12">
              Why Genie is different
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: Shield,
                  title: "Safety First",
                  desc: "Diet and allergen restrictions enforced in code, not prompts. Your safety is never a suggestion — it's a guarantee.",
                },
                {
                  icon: MessageSquare,
                  title: "Natural Conversation",
                  desc: 'Multi-turn ordering with context. Say "make it two" or "swap the paneer" and Genie understands.',
                },
                {
                  icon: Zap,
                  title: "Smart & Fast",
                  desc: "Finds restaurants in your city, estimates delivery time, and respects your budget — all automatically.",
                },
                {
                  icon: ChefHat,
                  title: "120+ Restaurants",
                  desc: "South Indian, Chinese, Biryani, Street Food, Healthy, Desserts, North Indian, and Seafood across 6 cities.",
                },
                {
                  icon: Globe,
                  title: "MCP Compatible",
                  desc: "Works with Claude Desktop, Cursor, or any MCP client. Use your favorite AI assistant to order food.",
                },
                {
                  icon: Sparkles,
                  title: "3-Step Ordering",
                  desc: "Preview → Confirm → Place. Every order requires your explicit confirmation. No surprises.",
                },
              ].map(({ icon: Icon, title, desc }) => (
                <div key={title} className="p-6 rounded-2xl border bg-card">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-6">
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-3xl font-bold mb-4">Ready to try?</h2>
            <p className="text-muted-foreground mb-8">
              Create an account in 30 seconds and start ordering with AI.
            </p>
            <Link
              href={user ? "/chat" : "/signup"}
              className="px-8 py-3.5 rounded-2xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity inline-flex items-center gap-2"
            >
              {user ? "Open Genie" : "Create account"}{" "}
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-sm text-muted-foreground">
          <p>Twiggy × Genie — India AI Open 2026</p>
          <p>Built with Next.js, MCP, and Vercel AI SDK</p>
        </div>
      </footer>
    </div>
  );
}
