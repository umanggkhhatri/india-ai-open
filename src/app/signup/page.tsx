"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import {
  Sparkles,
  Leaf,
  ArrowRight,
  ChevronDown,
  MapPin,
  Shield,
  AlertCircle,
  Egg,
  Flower2,
  Beef,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from "lucide-react";

const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];

const DIETS = [
  { value: "veg", label: "Vegetarian", icon: Leaf },
  { value: "nonveg", label: "Non-Vegetarian", icon: Beef },
  { value: "jain", label: "Jain", icon: Flower2 },
  { value: "eggetarian", label: "Eggetarian", icon: Egg },
] as const;

const ALLERGENS = [
  { value: "peanut", label: "Peanut" },
  { value: "tree_nut", label: "Tree Nut" },
  { value: "dairy", label: "Dairy" },
  { value: "egg", label: "Egg" },
  { value: "gluten", label: "Gluten" },
  { value: "soy", label: "Soy" },
  { value: "shellfish", label: "Shellfish" },
];

export default function SignupPage() {
  const { signup } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [city, setCity] = useState("");
  const [diet, setDiet] = useState("");
  const [allergens, setAllergens] = useState<string[]>([]);
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const toggleAllergen = (a: string) =>
    setAllergens((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
    );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signup({ name, email, password, city, diet, allergens, address });
      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh">
      {/* Brand panel */}
      <div className="hidden lg:flex lg:w-5/12 relative overflow-hidden items-center justify-center bg-gradient-to-br from-primary via-orange-600 to-amber-500 dark:from-primary dark:via-orange-500 dark:to-amber-400">
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -right-32 h-[28rem] w-[28rem] rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-20 left-10 h-40 w-40 rounded-full bg-white/5" />

        <div className="relative z-10 max-w-md px-12 text-white animate-fade-in">
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm">
              <Sparkles className="h-6 w-6" />
            </div>
            <span className="text-2xl font-bold tracking-tight">Twiggy Genie</span>
          </div>
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Personalized
            <br />
            just for you
          </h1>
          <p className="mt-4 text-lg text-white/80 leading-relaxed">
            Tell us your dietary preferences and we&apos;ll curate a food
            experience that&apos;s uniquely yours.
          </p>

          <div className="mt-10 space-y-3">
            {[
              { icon: Leaf, text: "Respects your diet" },
              { icon: Shield, text: "Allergen-aware ordering" },
              { icon: MapPin, text: "Delivers to your door" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-white/90">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm">
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="flex w-full items-start justify-center overflow-y-auto px-6 py-10 lg:w-7/12">
        <div className="w-full max-w-lg animate-slide-up">
          {/* Mobile logo */}
          <div className="mb-6 flex items-center gap-2 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight">Twiggy Genie</span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight">Create your account</h2>
          <p className="mt-1.5 text-muted-foreground">
            Set up your profile and food preferences
          </p>

          {/* Error banner */}
          {error && (
            <div className="mt-5 flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive animate-scale-in">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-8">
            {/* ── Section: Basic info ── */}
            <fieldset className="space-y-4">
              <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Account details
              </legend>

              {/* Name */}
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium">
                  Full name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rahul Sharma"
                    className="h-12 w-full rounded-xl border bg-background pl-10 pr-4 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring/30 focus:border-primary"
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-12 w-full rounded-xl border bg-background pl-10 pr-4 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring/30 focus:border-primary"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-12 w-full rounded-xl border bg-background pl-10 pr-12 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring/30 focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-foreground hover:bg-muted"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </fieldset>

            {/* ── Section: Location ── */}
            <fieldset className="space-y-4">
              <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Delivery info
              </legend>

              {/* City */}
              <div className="space-y-2">
                <label htmlFor="city" className="text-sm font-medium">
                  City
                </label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <select
                    id="city"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="h-12 w-full cursor-pointer appearance-none rounded-xl border bg-background pl-10 pr-10 text-sm outline-none transition-shadow focus:ring-2 focus:ring-ring/30 focus:border-primary"
                  >
                    <option value="" disabled>
                      Select your city
                    </option>
                    {CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                </div>
              </div>

              {/* Address */}
              <div className="space-y-2">
                <label htmlFor="address" className="text-sm font-medium">
                  Delivery address
                </label>
                <textarea
                  id="address"
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Flat / building, street, landmark"
                  className="w-full rounded-xl border bg-background px-4 py-3 text-sm outline-none transition-shadow resize-none focus:ring-2 focus:ring-ring/30 focus:border-primary"
                />
              </div>
            </fieldset>

            {/* ── Section: Preferences ── */}
            <fieldset className="space-y-5">
              <legend className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Food preferences
              </legend>

              {/* Diet cards */}
              <div className="space-y-2">
                <span className="text-sm font-medium">Dietary preference</span>
                <div className="grid grid-cols-2 gap-3">
                  {DIETS.map(({ value, label, icon: Icon }) => {
                    const selected = diet === value;
                    return (
                      <label
                        key={value}
                        className={`group relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 p-4 text-center transition-all ${
                          selected
                            ? "border-primary bg-accent text-accent-foreground shadow-sm"
                            : "border-border hover:border-primary/40 hover:bg-muted/50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="diet"
                          value={value}
                          checked={selected}
                          onChange={() => setDiet(value)}
                          className="sr-only"
                        />
                        <div
                          className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors ${
                            selected
                              ? "bg-primary/15 text-primary"
                              : "bg-muted text-muted-foreground group-hover:text-foreground"
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="text-sm font-medium leading-tight">
                          {label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Allergen chips */}
              <div className="space-y-2">
                <span className="text-sm font-medium">
                  Allergens{" "}
                  <span className="font-normal text-muted-foreground">(if any)</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALLERGENS.map(({ value, label }) => {
                    const active = allergens.includes(value);
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => toggleAllergen(value)}
                        className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-all ${
                          active
                            ? "border-destructive/30 bg-destructive/10 text-destructive"
                            : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground"
                        }`}
                      >
                        {active && <AlertCircle className="h-3.5 w-3.5" />}
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </fieldset>

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="relative flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary font-medium text-primary-foreground transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-60 disabled:pointer-events-none"
            >
              {loading ? (
                <span className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-current typing-dot" />
                  <span className="h-1.5 w-1.5 rounded-full bg-current typing-dot" />
                  <span className="h-1.5 w-1.5 rounded-full bg-current typing-dot" />
                </span>
              ) : (
                <>
                  Create account
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-8 pb-8 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-primary underline-offset-4 hover:underline cursor-pointer"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
