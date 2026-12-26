"use client";

import { useAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useCallback } from "react";
import { useChat, type UIMessage } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  Send,
  ShoppingCart,
  Sparkles,
  LogOut,
  X,
  Minus,
  Plus,
  Trash2,
  Package,
  MapPin,
  Clock,
  Bot,
  User as UserIcon,
  Loader2,
  ChevronRight,
  Utensils,
} from "lucide-react";

interface CartItem {
  dish_id: string;
  dish_name?: string;
  name?: string;
  restaurant_name?: string;
  price: number;
  quantity: number;
  subtotal: number;
}

interface CartData {
  items: CartItem[];
  total: number;
}

const TOOL_LABELS: Record<string, string> = {
  search_restaurants: "🔍 Searching restaurants",
  get_menu: "📋 Browsing menu",
  add_to_cart: "🛒 Adding to cart",
  view_cart: "🛒 Viewing cart",
  preview_order: "📝 Previewing order",
  place_order: "✅ Placing order",
  track_order: "📦 Tracking order",
  cancel_order: "❌ Cancelling order",
};

const SUGGESTIONS = [
  "Order something spicy under ₹300 🌶️",
  "Find me a light lunch 🥗",
  "What's good for dinner tonight? 🍽️",
  "I want biryani 🍚",
  "Something sweet under ₹150 🍰",
  "Quick snack that arrives in 20 min ⚡",
];

export default function ChatPage() {
  const { user, token, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [cart, setCart] = useState<CartData | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [inputText, setInputText] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const transport = useRef(
    token
      ? new DefaultChatTransport({
          api: "/api/chat",
          headers: { Authorization: `Bearer ${token}` },
        })
      : undefined
  );

  useEffect(() => {
    if (token) {
      transport.current = new DefaultChatTransport({
        api: "/api/chat",
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  }, [token]);

  const { messages, sendMessage, status } = useChat({
    transport: transport.current,
    onFinish: () => {
      fetchCart();
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchCart = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch("/api/cart", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setCart(await res.json());
    } catch {}
  }, [token]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const updateCartQuantity = async (dishId: string, quantity: number) => {
    if (!token) return;
    if (quantity <= 0) {
      await fetch("/api/cart", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ dish_id: dishId }),
      });
    } else {
      await fetch("/api/cart", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ dish_id: dishId, quantity }),
      });
    }
    fetchCart();
  };

  const handleSend = (text?: string) => {
    const content = text || inputText.trim();
    if (!content || isLoading) return;
    setInputText("");
    sendMessage({ role: "user", parts: [{ type: "text", text: content }] });
  };

  const sendSuggestion = (text: string) => {
    const clean = text.replace(/\s*[\u{1F300}-\u{1FAFF}]/gu, "").trim();
    handleSend(clean);
  };

  if (authLoading || !user) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 h-16">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="font-bold text-lg leading-tight">Genie</h1>
              <p className="text-xs text-muted-foreground">by Twiggy • {user.city}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCart(!showCart)}
              className="relative p-2.5 rounded-xl hover:bg-muted transition-colors"
            >
              <ShoppingCart className="w-5 h-5" />
              {cart && cart.items.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                  {cart.items.reduce((s, i) => s + i.quantity, 0)}
                </span>
              )}
            </button>
            <button
              onClick={logout}
              className="p-2.5 rounded-xl hover:bg-muted transition-colors text-muted-foreground"
              title="Sign out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Chat */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            <div className="max-w-3xl mx-auto px-4 py-6 space-y-1">
              {messages.length === 0 && (
                <EmptyState userName={user.name} onSuggestion={sendSuggestion} />
              )}
              {messages.map((msg) => (
                <MessageBubble key={msg.id} message={msg} isLoading={isLoading} isLast={msg.id === messages[messages.length - 1]?.id} />
              ))}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Input */}
          <div className="border-t bg-card/80 backdrop-blur-sm p-4">
            <div className="max-w-3xl mx-auto">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <textarea
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder="Tell me what you're craving..."
                    rows={1}
                    className="w-full px-4 py-3 rounded-2xl border bg-background text-foreground outline-none focus:ring-2 focus:ring-ring transition-shadow resize-none"
                    style={{ minHeight: "48px", maxHeight: "120px" }}
                    onInput={(e) => {
                      const t = e.target as HTMLTextAreaElement;
                      t.style.height = "auto";
                      t.style.height = Math.min(t.scrollHeight, 120) + "px";
                    }}
                  />
                </div>
                <button
                  onClick={() => handleSend()}
                  disabled={!inputText.trim() || isLoading}
                  className="p-3 rounded-2xl bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground text-center mt-2">
                Genie respects your {user.diet} diet
                {user.allergens.length > 0 && ` and avoids ${user.allergens.join(", ")}`}
              </p>
            </div>
          </div>
        </div>

        {/* Desktop cart sidebar */}
        {showCart && (
          <div className="w-80 border-l bg-card overflow-y-auto scrollbar-thin animate-slide-in-right flex-shrink-0 hidden lg:block">
            <CartPanel cart={cart} token={token} onClose={() => setShowCart(false)} onUpdate={updateCartQuantity} onRefresh={fetchCart} />
          </div>
        )}
      </div>

      {/* Mobile cart overlay */}
      {showCart && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowCart(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-80 bg-card animate-slide-in-right overflow-y-auto">
            <CartPanel cart={cart} token={token} onClose={() => setShowCart(false)} onUpdate={updateCartQuantity} onRefresh={fetchCart} />
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ userName, onSuggestion }: { userName: string; onSuggestion: (s: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-fade-in">
      <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-6">
        <Sparkles className="w-10 h-10 text-primary" />
      </div>
      <h2 className="text-2xl font-bold mb-2">Hey {userName.split(" ")[0]}! 👋</h2>
      <p className="text-muted-foreground mb-8 max-w-md">
        I&apos;m Genie, your AI food ordering assistant. Tell me what you&apos;re craving and I&apos;ll find the perfect meal.
      </p>
      <div className="grid grid-cols-2 gap-2 max-w-lg w-full">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            onClick={() => onSuggestion(s)}
            className="text-left px-4 py-3 rounded-xl border bg-card hover:border-primary/30 hover:bg-accent transition-colors text-sm"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ message, isLoading, isLast }: { message: UIMessage; isLoading: boolean; isLast: boolean }) {
  if (message.role === "user") {
    const textContent = message.parts
      ?.filter((p): p is Extract<typeof p, { type: "text" }> => p.type === "text")
      .map((p) => p.text)
      .join("") || "";

    return (
      <div className="flex justify-end mb-4 animate-fade-in">
        <div className="flex items-start gap-2 max-w-[80%]">
          <div className="bg-primary text-primary-foreground px-4 py-2.5 rounded-2xl rounded-br-md">
            <p className="text-sm whitespace-pre-wrap">{textContent}</p>
          </div>
          <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
            <UserIcon className="w-3.5 h-3.5 text-primary" />
          </div>
        </div>
      </div>
    );
  }

  const textParts = message.parts?.filter((p): p is Extract<typeof p, { type: "text" }> => p.type === "text") || [];
  const toolParts = message.parts?.filter((p) => p.type === "tool-invocation") || [];
  const textContent = textParts.map((p) => p.text).join("");

  return (
    <div className="flex justify-start mb-4 animate-fade-in">
      <div className="flex items-start gap-2 max-w-[85%]">
        <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Bot className="w-3.5 h-3.5 text-primary" />
        </div>
        <div className="space-y-2">
          {toolParts.length > 0 && (
            <div className="space-y-1.5">
              {toolParts.map((part, i) => {
                if (part.type !== "tool-invocation") return null;
                const inv = part as unknown as { type: "tool-invocation"; toolInvocation: { toolCallId: string; toolName: string; state: string; result?: unknown } };
                return <ToolCallCard key={inv.toolInvocation.toolCallId || `tool-${i}`} tool={inv.toolInvocation} />;
              })}
            </div>
          )}
          {textContent ? (
            <div className="bg-card border px-4 py-2.5 rounded-2xl rounded-bl-md shadow-sm">
              <div className="text-sm whitespace-pre-wrap">{formatContent(textContent)}</div>
            </div>
          ) : (
            isLoading && isLast && toolParts.length === 0 && (
              <div className="bg-card border px-4 py-3 rounded-2xl rounded-bl-md shadow-sm">
                <div className="flex gap-1">
                  <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground" />
                  <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground" />
                  <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground" />
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}

function formatContent(content: string) {
  const parts = content.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    return part;
  });
}

function ToolCallCard({ tool }: { tool: { toolCallId: string; toolName: string; state: string; result?: unknown } }) {
  const [expanded, setExpanded] = useState(false);
  const label = TOOL_LABELS[tool.toolName] || tool.toolName;
  const isDone = tool.state === "result";

  return (
    <div className={`border rounded-xl text-xs overflow-hidden transition-colors ${isDone ? "bg-accent/50 border-primary/10" : "bg-muted/50 border-border"}`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-accent/30 transition-colors"
      >
        {isDone ? (
          <span className="text-primary">✓</span>
        ) : (
          <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
        )}
        <span className="font-medium">{label}</span>
        <ChevronRight className={`w-3 h-3 ml-auto text-muted-foreground transition-transform ${expanded ? "rotate-90" : ""}`} />
      </button>
      {expanded && isDone && tool.result != null && (
        <div className="px-3 pb-2 border-t">
          <pre className="mt-2 text-[10px] text-muted-foreground overflow-x-auto max-h-40 whitespace-pre-wrap">
            {typeof tool.result === "string" ? tool.result : JSON.stringify(tool.result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

function CartPanel({
  cart,
  token,
  onClose,
  onUpdate,
  onRefresh,
}: {
  cart: CartData | null;
  token: string | null;
  onClose: () => void;
  onUpdate: (dishId: string, qty: number) => void;
  onRefresh: () => void;
}) {
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState<{
    confirmation_id: string;
    total: number;
    items: Array<{ name: string; quantity: number; subtotal: number }>;
    delivery_eta_minutes: number;
    budget_warning?: string | null;
  } | null>(null);
  const [placing, setPlacing] = useState(false);
  const [orderResult, setOrderResult] = useState<{ order_id: string; status: string } | null>(null);

  const handlePreview = async () => {
    if (!token) return;
    setPreviewing(true);
    try {
      const res = await fetch("/api/orders/preview", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setPreview(await res.json());
    } finally {
      setPreviewing(false);
    }
  };

  const handlePlace = async () => {
    if (!token || !preview) return;
    setPlacing(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation_id: preview.confirmation_id }),
      });
      if (res.ok) {
        const data = await res.json();
        setOrderResult(data.order);
        setPreview(null);
        onRefresh();
      }
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="font-bold flex items-center gap-2">
          <ShoppingCart className="w-4 h-4" /> Cart
        </h2>
        <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {orderResult && (
          <div className="mb-4 p-4 rounded-xl bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900">
            <div className="flex items-center gap-2 text-green-700 dark:text-green-400 font-semibold mb-1">
              <Package className="w-4 h-4" /> Order Placed!
            </div>
            <p className="text-xs text-green-600 dark:text-green-500">
              ID: {orderResult.order_id.slice(0, 8)}... • {orderResult.status}
            </p>
            <button onClick={() => setOrderResult(null)} className="mt-2 text-xs text-green-600 hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {!cart || cart.items.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Utensils className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-medium">Cart is empty</p>
            <p className="text-xs mt-1">Ask Genie to add something!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {cart.items.map((item) => (
              <div key={item.dish_id} className="flex items-start gap-3 p-3 rounded-xl border bg-background">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate">{item.dish_name || item.name}</p>
                  {item.restaurant_name && (
                    <p className="text-xs text-muted-foreground truncate">{item.restaurant_name}</p>
                  )}
                  <p className="text-sm font-semibold mt-1">₹{item.subtotal}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => onUpdate(item.dish_id, item.quantity - 1)}
                    className="w-7 h-7 rounded-lg border flex items-center justify-center hover:bg-muted transition-colors"
                  >
                    {item.quantity === 1 ? <Trash2 className="w-3 h-3 text-destructive" /> : <Minus className="w-3 h-3" />}
                  </button>
                  <span className="w-6 text-center text-sm font-medium">{item.quantity}</span>
                  <button
                    onClick={() => onUpdate(item.dish_id, item.quantity + 1)}
                    className="w-7 h-7 rounded-lg border flex items-center justify-center hover:bg-muted transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {preview && (
          <div className="mt-4 p-4 rounded-xl border-2 border-primary/20 bg-accent/50">
            <h3 className="font-semibold text-sm mb-2">Order Preview</h3>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Items</span>
                <span>{preview.items.length}</span>
              </div>
              <div className="flex justify-between font-semibold text-sm">
                <span>Total</span>
                <span>₹{preview.total}</span>
              </div>
              <div className="flex items-center gap-1 text-muted-foreground mt-2">
                <Clock className="w-3 h-3" />
                <span>~{preview.delivery_eta_minutes} min delivery</span>
              </div>
            </div>
            {preview.budget_warning && (
              <p className="mt-2 text-xs text-amber-600 font-medium">⚠️ {preview.budget_warning}</p>
            )}
            <button
              onClick={handlePlace}
              disabled={placing}
              className="w-full mt-3 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
            >
              {placing ? "Placing..." : "Confirm & Place Order"}
            </button>
          </div>
        )}
      </div>

      {cart && cart.items.length > 0 && !preview && (
        <div className="p-4 border-t">
          <div className="flex justify-between mb-3 text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-bold text-lg">₹{cart.total}</span>
          </div>
          <button
            onClick={handlePreview}
            disabled={previewing}
            className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2"
          >
            {previewing ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
            {previewing ? "Calculating..." : "Preview Order"}
          </button>
        </div>
      )}
    </div>
  );
}
