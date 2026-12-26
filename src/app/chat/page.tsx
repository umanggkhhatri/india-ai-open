"use client";

import { useAuth } from "@/components/auth-provider";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useCallback,
  type ReactNode,
  type KeyboardEvent,
} from "react";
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
  Loader2,
  ChevronDown,
  Utensils,
  UtensilsCrossed,
  Flame,
  Salad,
  Search,
  Zap,
  Cake,
  ArrowUp,
  Check,
  ChefHat,
  CircleDot,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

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

interface ToolInvocation {
  toolCallId: string;
  toolName: string;
  state: string;
  result?: unknown;
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

const TOOL_LABELS: Record<string, { label: string; icon: ReactNode }> = {
  search_restaurants: {
    label: "Searching restaurants",
    icon: <Search className="w-3.5 h-3.5" />,
  },
  get_menu: {
    label: "Browsing menu",
    icon: <Utensils className="w-3.5 h-3.5" />,
  },
  add_to_cart: {
    label: "Adding to cart",
    icon: <ShoppingCart className="w-3.5 h-3.5" />,
  },
  view_cart: {
    label: "Viewing cart",
    icon: <ShoppingCart className="w-3.5 h-3.5" />,
  },
  preview_order: {
    label: "Previewing order",
    icon: <MapPin className="w-3.5 h-3.5" />,
  },
  place_order: {
    label: "Placing order",
    icon: <Check className="w-3.5 h-3.5" />,
  },
  track_order: {
    label: "Tracking order",
    icon: <Package className="w-3.5 h-3.5" />,
  },
  cancel_order: {
    label: "Cancelling order",
    icon: <X className="w-3.5 h-3.5" />,
  },
};

const SUGGESTIONS: { text: string; icon: ReactNode }[] = [
  { text: "Something spicy under ₹300", icon: <Flame className="w-4 h-4" /> },
  { text: "Find me a light lunch", icon: <Salad className="w-4 h-4" /> },
  {
    text: "What's good for dinner?",
    icon: <ChefHat className="w-4 h-4" />,
  },
  { text: "I want biryani", icon: <UtensilsCrossed className="w-4 h-4" /> },
  {
    text: "Something sweet under ₹150",
    icon: <Cake className="w-4 h-4" />,
  },
  {
    text: "Quick snack, 20 min delivery",
    icon: <Zap className="w-4 h-4" />,
  },
];

/* ------------------------------------------------------------------ */
/*  Main page                                                          */
/* ------------------------------------------------------------------ */

export default function ChatPage() {
  const { user, token, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const [cart, setCart] = useState<CartData | null>(null);
  const [showCart, setShowCart] = useState(false);
  const [inputText, setInputText] = useState("");
  const [showUserMenu, setShowUserMenu] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  /* ---- Chat transport ---- */
  const transport = useRef(
    token
      ? new DefaultChatTransport({
          api: "/api/chat",
          headers: { Authorization: `Bearer ${token}` },
        })
      : undefined,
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

  /* ---- Auth guard ---- */
  useEffect(() => {
    if (!authLoading && !user) router.push("/login");
  }, [user, authLoading, router]);

  /* ---- Auto-scroll ---- */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /* ---- Cart fetch ---- */
  const fetchCart = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch("/api/cart", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setCart(await res.json());
    } catch {
      /* ignore */
    }
  }, [token]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const updateCartQuantity = async (dishId: string, quantity: number) => {
    if (!token) return;
    if (quantity <= 0) {
      await fetch("/api/cart", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ dish_id: dishId }),
      });
    } else {
      await fetch("/api/cart", {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ dish_id: dishId, quantity }),
      });
    }
    fetchCart();
  };

  /* ---- Send helpers ---- */
  const handleSend = (text?: string) => {
    const content = text || inputText.trim();
    if (!content || isLoading) return;
    setInputText("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    sendMessage({ role: "user", parts: [{ type: "text", text: content }] });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const resizeTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 128) + "px";
  };

  /* ---- Close user menu on outside click ---- */
  useEffect(() => {
    if (!showUserMenu) return;
    const handler = () => setShowUserMenu(false);
    window.addEventListener("click", handler);
    return () => window.removeEventListener("click", handler);
  }, [showUserMenu]);

  const cartItemCount =
    cart?.items.reduce((s, i) => s + i.quantity, 0) ?? 0;

  /* ---- Loading / auth gate ---- */
  if (authLoading || !user) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center animate-pulse">
            <Sparkles className="w-6 h-6 text-primary" />
          </div>
          <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* ============================================================ */}
      {/*  HEADER                                                      */}
      {/* ============================================================ */}
      <header className="border-b bg-card/80 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 h-14">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-sm">
              <Sparkles className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-base tracking-tight">Genie</span>
            <span className="hidden sm:inline-flex text-[11px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              {user.city}
            </span>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-1.5">
            {/* Cart button */}
            <button
              onClick={() => setShowCart(!showCart)}
              className="cursor-pointer relative p-2.5 rounded-xl hover:bg-muted transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
              aria-label="Cart"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartItemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[20px] h-5 px-1 rounded-full bg-primary text-primary-foreground text-[11px] font-bold flex items-center justify-center animate-cart-badge">
                  {cartItemCount}
                </span>
              )}
            </button>

            {/* User avatar / menu */}
            <div className="relative">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowUserMenu(!showUserMenu);
                }}
                className="cursor-pointer w-9 h-9 rounded-full bg-primary/10 text-primary text-sm font-semibold flex items-center justify-center hover:bg-primary/20 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
                aria-label="User menu"
              >
                {user.name.charAt(0).toUpperCase()}
              </button>

              {showUserMenu && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-card border rounded-xl shadow-lg py-1.5 animate-fade-in z-50">
                  <div className="px-3 py-2 border-b">
                    <p className="text-sm font-medium truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {user.email}
                    </p>
                  </div>
                  <button
                    onClick={logout}
                    className="cursor-pointer w-full flex items-center gap-2 px-3 py-2.5 text-sm text-destructive hover:bg-muted transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ============================================================ */}
      {/*  BODY                                                        */}
      {/* ============================================================ */}
      <div className="flex-1 flex overflow-hidden">
        {/* Chat column */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            <div className="max-w-3xl mx-auto px-4 py-6">
              {messages.length === 0 ? (
                <EmptyState userName={user.name} onSuggestion={handleSend} />
              ) : (
                <div className="space-y-1">
                  {messages.map((msg) => (
                    <MessageBubble
                      key={msg.id}
                      message={msg}
                      isLoading={isLoading}
                      isLast={msg.id === messages[messages.length - 1]?.id}
                    />
                  ))}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* ======================================================== */}
          {/*  INPUT AREA                                               */}
          {/* ======================================================== */}
          <div className="border-t bg-card/80 backdrop-blur-xl">
            <div className="max-w-3xl mx-auto px-4 py-3">
              <div className="flex items-end gap-2">
                <div className="relative flex-1">
                  <textarea
                    ref={textareaRef}
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      resizeTextarea();
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Tell me what you're craving..."
                    rows={1}
                    className="w-full pl-4 pr-4 py-3 rounded-2xl border bg-background text-sm text-foreground outline-none focus:ring-2 focus:ring-ring transition-all duration-200 resize-none leading-relaxed"
                    style={{ minHeight: 48, maxHeight: 128 }}
                  />
                </div>
                <button
                  onClick={() => handleSend()}
                  disabled={!inputText.trim() || isLoading}
                  className="cursor-pointer w-11 h-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 shadow-sm"
                  aria-label="Send message"
                >
                  {isLoading ? (
                    <Loader2 className="w-[18px] h-[18px] animate-spin" />
                  ) : (
                    <ArrowUp className="w-[18px] h-[18px]" />
                  )}
                </button>
              </div>

              {/* Diet & allergen pills + keyboard hint */}
              <div className="flex items-center justify-between mt-2 px-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    <CircleDot className="w-3 h-3" />
                    {user.diet}
                  </span>
                  {user.allergens.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                      Avoids {user.allergens.join(", ")}
                    </span>
                  )}
                </div>
                <span className="hidden sm:block text-[11px] text-muted-foreground/60">
                  Enter ↵ send · Shift+Enter new line
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/*  DESKTOP CART SIDEBAR                                        */}
        {/* ============================================================ */}
        <div
          className={`hidden lg:flex flex-shrink-0 border-l bg-card overflow-hidden transition-all duration-300 ease-in-out ${
            showCart ? "w-80 opacity-100" : "w-0 opacity-0"
          }`}
        >
          {showCart && (
            <div className="w-80 overflow-y-auto scrollbar-thin animate-fade-in">
              <CartPanel
                cart={cart}
                token={token}
                onClose={() => setShowCart(false)}
                onUpdate={updateCartQuantity}
                onRefresh={fetchCart}
              />
            </div>
          )}
        </div>
      </div>

      {/* ============================================================ */}
      {/*  MOBILE CART OVERLAY (bottom sheet)                           */}
      {/* ============================================================ */}
      {showCart && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm animate-fade-in"
            onClick={() => setShowCart(false)}
          />
          <div className="absolute bottom-0 left-0 right-0 max-h-[85vh] bg-card rounded-t-3xl animate-slide-up overflow-y-auto scrollbar-thin shadow-2xl">
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
            </div>
            <CartPanel
              cart={cart}
              token={token}
              onClose={() => setShowCart(false)}
              onUpdate={updateCartQuantity}
              onRefresh={fetchCart}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* ==================================================================== */
/*  EMPTY STATE                                                         */
/* ==================================================================== */

function EmptyState({
  userName,
  onSuggestion,
}: {
  userName: string;
  onSuggestion: (s: string) => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center animate-fade-in">
      {/* Illustration */}
      <div className="relative mb-8">
        <div className="w-24 h-24 rounded-[28px] bg-gradient-to-br from-primary/20 via-primary/10 to-accent flex items-center justify-center">
          <Sparkles className="w-11 h-11 text-primary" />
        </div>
        <div className="absolute -bottom-1.5 -right-1.5 w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-md">
          <UtensilsCrossed className="w-4 h-4 text-primary-foreground" />
        </div>
      </div>

      <h2 className="text-2xl sm:text-3xl font-bold mb-2 tracking-tight">
        What are you craving today, {userName.split(" ")[0]}?
      </h2>
      <p className="text-muted-foreground mb-10 max-w-sm text-[15px] leading-relaxed">
        I&apos;m Genie, your AI food assistant. Tell me what you want and
        I&apos;ll find the perfect meal.
      </p>

      {/* Suggestion chips — 2×3 */}
      <div className="grid grid-cols-2 gap-2.5 max-w-md w-full">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.text}
            onClick={() => onSuggestion(s.text)}
            className="cursor-pointer group flex items-center gap-2.5 text-left px-4 py-3.5 rounded-2xl border bg-card hover:border-primary/40 hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <span className="flex-shrink-0 w-8 h-8 rounded-xl bg-muted group-hover:bg-primary/10 flex items-center justify-center transition-colors duration-200 text-muted-foreground group-hover:text-primary">
              {s.icon}
            </span>
            <span className="text-sm font-medium leading-snug">{s.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ==================================================================== */
/*  MESSAGE BUBBLE                                                      */
/* ==================================================================== */

function MessageBubble({
  message,
  isLoading,
  isLast,
}: {
  message: UIMessage;
  isLoading: boolean;
  isLast: boolean;
}) {
  if (message.role === "user") {
    const textContent =
      message.parts
        ?.filter(
          (p): p is Extract<typeof p, { type: "text" }> => p.type === "text",
        )
        .map((p) => p.text)
        .join("") || "";

    return (
      <div className="flex justify-end mb-4 animate-fade-in">
        <div className="max-w-[80%]">
          <div className="bg-primary text-primary-foreground px-4 py-2.5 rounded-2xl rounded-br-sm shadow-sm">
            <p className="text-sm whitespace-pre-wrap leading-relaxed">
              {textContent}
            </p>
          </div>
        </div>
      </div>
    );
  }

  /* Assistant */
  const textParts =
    message.parts?.filter(
      (p): p is Extract<typeof p, { type: "text" }> => p.type === "text",
    ) || [];
  const toolParts =
    message.parts?.filter((p) => p.type === "tool-invocation") || [];
  const textContent = textParts.map((p) => p.text).join("");

  return (
    <div className="flex justify-start mb-4 animate-fade-in">
      <div className="max-w-[85%] space-y-2">
        {/* Tool calls */}
        {toolParts.length > 0 && (
          <div className="space-y-1.5">
            {toolParts.map((part, i) => {
              if (part.type !== "tool-invocation") return null;
              const inv = part as unknown as {
                type: "tool-invocation";
                toolInvocation: ToolInvocation;
              };
              return (
                <ToolCallCard
                  key={inv.toolInvocation.toolCallId || `tool-${i}`}
                  tool={inv.toolInvocation}
                />
              );
            })}
          </div>
        )}

        {/* Text content */}
        {textContent ? (
          <div className="bg-card border px-4 py-3 rounded-2xl rounded-bl-sm shadow-sm">
            <div className="text-sm whitespace-pre-wrap leading-relaxed">
              {formatContent(textContent)}
            </div>
          </div>
        ) : (
          isLoading &&
          isLast &&
          toolParts.length === 0 && <TypingIndicator />
        )}
      </div>
    </div>
  );
}

/* ==================================================================== */
/*  TYPING INDICATOR                                                    */
/* ==================================================================== */

function TypingIndicator() {
  return (
    <div className="bg-card border px-4 py-3.5 rounded-2xl rounded-bl-sm shadow-sm inline-block">
      <div className="flex items-center gap-1">
        <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground/70" />
        <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground/70" />
        <span className="typing-dot w-2 h-2 rounded-full bg-muted-foreground/70" />
      </div>
    </div>
  );
}

/* ==================================================================== */
/*  FORMAT CONTENT (bold, bullets)                                      */
/* ==================================================================== */

function formatContent(content: string): ReactNode[] {
  const lines = content.split("\n");
  const result: ReactNode[] = [];

  lines.forEach((line, lineIdx) => {
    if (lineIdx > 0) result.push(<br key={`br-${lineIdx}`} />);

    const isBullet = /^[\s]*[-•]\s/.test(line);
    const cleaned = isBullet ? line.replace(/^[\s]*[-•]\s/, "") : line;

    const parts = cleaned.split(/(\*\*.*?\*\*)/g);
    const formatted = parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={`${lineIdx}-${i}`} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });

    if (isBullet) {
      result.push(
        <span key={`line-${lineIdx}`} className="flex items-start gap-1.5">
          <span className="text-primary mt-0.5 select-none">•</span>
          <span>{formatted}</span>
        </span>,
      );
    } else {
      result.push(...formatted);
    }
  });

  return result;
}

/* ==================================================================== */
/*  TOOL CALL CARD                                                      */
/* ==================================================================== */

function ToolCallCard({ tool }: { tool: ToolInvocation }) {
  const [expanded, setExpanded] = useState(false);
  const meta = TOOL_LABELS[tool.toolName] || {
    label: tool.toolName,
    icon: <Sparkles className="w-3.5 h-3.5" />,
  };
  const isDone = tool.state === "result";

  return (
    <div
      className={`rounded-xl text-xs overflow-hidden transition-all duration-200 border ${
        isDone
          ? "bg-accent/40 border-primary/10"
          : "bg-muted/40 border-border"
      }`}
    >
      <button
        onClick={() => setExpanded(!expanded)}
        className="cursor-pointer w-full flex items-center gap-2 px-3 py-2.5 hover:bg-accent/30 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-ring rounded-xl min-h-[36px]"
      >
        {isDone ? (
          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/15 text-primary flex items-center justify-center">
            <Check className="w-3 h-3" />
          </span>
        ) : (
          <span className="flex-shrink-0 w-5 h-5 rounded-full bg-muted flex items-center justify-center">
            <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
          </span>
        )}
        <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
          {meta.icon}
          {meta.label}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 ml-auto text-muted-foreground/60 transition-transform duration-200 ${
            expanded ? "rotate-180" : ""
          }`}
        />
      </button>

      <div
        className={`overflow-hidden transition-all duration-200 ease-in-out ${
          expanded && isDone && tool.result != null
            ? "max-h-48 opacity-100"
            : "max-h-0 opacity-0"
        }`}
      >
        <div className="px-3 pb-2.5 border-t">
          <pre className="mt-2 text-[10px] text-muted-foreground overflow-x-auto whitespace-pre-wrap font-mono leading-relaxed">
            {typeof tool.result === "string"
              ? tool.result
              : JSON.stringify(tool.result, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
}

/* ==================================================================== */
/*  CART PANEL                                                          */
/* ==================================================================== */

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
  const [orderResult, setOrderResult] = useState<{
    order_id: string;
    status: string;
  } | null>(null);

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
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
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

  const itemCount = cart?.items.reduce((s, i) => s + i.quantity, 0) ?? 0;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <h2 className="font-bold text-base flex items-center gap-2">
          <ShoppingCart className="w-4 h-4 text-primary" />
          Cart
          {itemCount > 0 && (
            <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
              {itemCount} {itemCount === 1 ? "item" : "items"}
            </span>
          )}
        </h2>
        <button
          onClick={onClose}
          className="cursor-pointer p-2 rounded-xl hover:bg-muted transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
          aria-label="Close cart"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {/* Order success banner */}
        {orderResult && (
          <div className="p-4 rounded-2xl bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900 animate-fade-in">
            <div className="flex items-center gap-2 text-green-700 dark:text-green-400 font-semibold mb-1">
              <Package className="w-4 h-4" />
              Order Placed!
            </div>
            <p className="text-xs text-green-600 dark:text-green-500">
              ID: {orderResult.order_id.slice(0, 8)}... •{" "}
              {orderResult.status}
            </p>
            <button
              onClick={() => setOrderResult(null)}
              className="cursor-pointer mt-2 text-xs text-green-600 hover:text-green-700 hover:underline transition-colors"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Empty state */}
        {!cart || cart.items.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <div className="w-16 h-16 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto mb-4">
              <Utensils className="w-7 h-7 opacity-40" />
            </div>
            <p className="text-sm font-medium">Your cart is empty</p>
            <p className="text-xs mt-1 text-muted-foreground/70">
              Ask Genie to add something delicious!
            </p>
          </div>
        ) : (
          /* Cart items */
          <div className="space-y-2">
            {cart.items.map((item) => (
              <div
                key={item.dish_id}
                className="flex items-center gap-3 p-3 rounded-xl border bg-background hover:border-primary/10 transition-all duration-200"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm truncate leading-snug">
                    {item.dish_name || item.name}
                  </p>
                  {item.restaurant_name && (
                    <p className="text-xs text-muted-foreground truncate">
                      {item.restaurant_name}
                    </p>
                  )}
                  <p className="text-sm font-semibold mt-0.5 text-primary">
                    ₹{item.subtotal}
                  </p>
                </div>

                {/* Qty controls */}
                <div className="flex items-center gap-0.5 bg-muted rounded-lg p-0.5">
                  <button
                    onClick={() =>
                      onUpdate(item.dish_id, item.quantity - 1)
                    }
                    className="cursor-pointer w-8 h-8 rounded-lg flex items-center justify-center hover:bg-background transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
                    aria-label={
                      item.quantity === 1 ? "Remove item" : "Decrease quantity"
                    }
                  >
                    {item.quantity === 1 ? (
                      <Trash2 className="w-3.5 h-3.5 text-destructive" />
                    ) : (
                      <Minus className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <span className="w-7 text-center text-sm font-semibold tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    onClick={() =>
                      onUpdate(item.dish_id, item.quantity + 1)
                    }
                    className="cursor-pointer w-8 h-8 rounded-lg flex items-center justify-center hover:bg-background transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring"
                    aria-label="Increase quantity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Order preview */}
        {preview && (
          <div className="mt-2 p-4 rounded-2xl border-2 border-primary/20 bg-accent/50 animate-fade-in">
            <h3 className="font-semibold text-sm mb-3">Order Preview</h3>
            <div className="space-y-2 text-xs">
              {preview.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex justify-between text-muted-foreground"
                >
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <span>₹{item.subtotal}</span>
                </div>
              ))}
              <div className="border-t pt-2 mt-2 flex justify-between font-semibold text-sm">
                <span>Total</span>
                <span className="text-primary">₹{preview.total}</span>
              </div>
              <div className="flex items-center gap-1.5 text-muted-foreground mt-2">
                <Clock className="w-3.5 h-3.5" />
                <span>~{preview.delivery_eta_minutes} min delivery</span>
              </div>
            </div>
            {preview.budget_warning && (
              <p className="mt-2.5 text-xs text-amber-600 dark:text-amber-400 font-medium bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1.5 rounded-lg">
                ⚠️ {preview.budget_warning}
              </p>
            )}
            <button
              onClick={handlePlace}
              disabled={placing}
              className="cursor-pointer w-full mt-3 py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            >
              {placing ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Placing order...
                </span>
              ) : (
                "Confirm & Place Order"
              )}
            </button>
          </div>
        )}
      </div>

      {/* Footer — total + preview CTA */}
      {cart && cart.items.length > 0 && !preview && (
        <div className="p-4 border-t bg-card">
          <div className="flex justify-between items-baseline mb-3">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="font-bold text-xl tabular-nums">
              ₹{cart.total}
            </span>
          </div>
          <button
            onClick={handlePreview}
            disabled={previewing}
            className="cursor-pointer w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 disabled:opacity-50 transition-all duration-200 flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            {previewing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <MapPin className="w-4 h-4" />
            )}
            {previewing ? "Calculating..." : "Preview Order"}
          </button>
        </div>
      )}
    </div>
  );
}
