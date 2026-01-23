import { useState, useCallback, memo } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronUp, Calculator } from "lucide-react";
import { cn } from "@/lib/utils";

interface MathKeyboardProps {
  onInsert: (symbol: string) => void;
  className?: string;
  compact?: boolean;
}

// Symbol categories organized for easy access
const SYMBOL_CATEGORIES = {
  basic: {
    label: "Basic",
    symbols: ["+", "−", "×", "÷", "=", "≠", "≈", "±"],
  },
  powers: {
    label: "Powers",
    symbols: ["²", "³", "⁴", "ⁿ", "√", "∛", "^", "√()"],
  },
  trig: {
    label: "Trig",
    symbols: ["sin", "cos", "tan", "cot", "sec", "cosec", "sin⁻¹", "cos⁻¹"],
  },
  greek: {
    label: "Greek",
    symbols: ["π", "θ", "α", "β", "γ", "Δ", "λ", "σ", "μ", "Ω", "φ"],
  },
  comparison: {
    label: "Compare",
    symbols: ["<", ">", "≤", "≥", "≪", "≫", "∝"],
  },
  calculus: {
    label: "Calculus",
    symbols: ["∫", "∑", "∏", "∂", "∞", "lim", "d/dx", "→"],
  },
  sets: {
    label: "Sets",
    symbols: ["∈", "∉", "⊂", "⊃", "∪", "∩", "∀", "∃", "∅"],
  },
  fractions: {
    label: "Fractions",
    symbols: ["½", "⅓", "¼", "⅔", "¾", "⅕", "⅛", "/"],
  },
  misc: {
    label: "Other",
    symbols: ["°", "%", "‰", "ℕ", "ℤ", "ℚ", "ℝ", "ℂ", "′", "″", "⟨", "⟩"],
  },
};

// Quick insert templates that include cursor positioning
const QUICK_TEMPLATES = [
  { label: "x²", insert: "x²", description: "squared" },
  { label: "√()", insert: "√()", cursorOffset: -1, description: "square root" },
  { label: "sin(θ)", insert: "sin(θ)", description: "sine theta" },
  { label: "cos(θ)", insert: "cos(θ)", description: "cosine theta" },
  { label: "a/b", insert: "a/b", description: "fraction" },
  { label: "x→∞", insert: "x→∞", description: "limit" },
  { label: "∫dx", insert: "∫dx", description: "integral" },
  { label: "Σᵢ", insert: "Σᵢ", description: "summation" },
];

// Common subscript and superscript characters
const SUBSCRIPTS: Record<string, string> = {
  "0": "₀", "1": "₁", "2": "₂", "3": "₃", "4": "₄",
  "5": "₅", "6": "₆", "7": "₇", "8": "₈", "9": "₉",
  "i": "ᵢ", "j": "ⱼ", "n": "ₙ", "m": "ₘ", "x": "ₓ",
};

const SUPERSCRIPTS: Record<string, string> = {
  "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
  "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
  "n": "ⁿ", "x": "ˣ", "y": "ʸ", "+": "⁺", "-": "⁻",
};

const MathKeyboard = memo(function MathKeyboard({ 
  onInsert, 
  className,
  compact = false 
}: MathKeyboardProps) {
  const [isExpanded, setIsExpanded] = useState(!compact);
  const [activeCategory, setActiveCategory] = useState<keyof typeof SYMBOL_CATEGORIES>("basic");

  const handleSymbolClick = useCallback((symbol: string) => {
    onInsert(symbol);
  }, [onInsert]);

  const handleTemplateClick = useCallback((template: typeof QUICK_TEMPLATES[0]) => {
    onInsert(template.insert);
  }, [onInsert]);

  // Render a single symbol button
  const SymbolButton = memo(function SymbolButton({ 
    symbol, 
    size = "default" 
  }: { 
    symbol: string; 
    size?: "default" | "sm" 
  }) {
    return (
      <Button
        type="button"
        variant="outline"
        size={size === "sm" ? "sm" : "default"}
        onClick={() => handleSymbolClick(symbol)}
        className={cn(
          "font-mono transition-all hover:scale-105 active:scale-95",
          size === "sm" ? "h-8 min-w-[2rem] px-1.5 text-sm" : "h-10 min-w-[2.5rem] px-2 text-base"
        )}
        title={`Insert ${symbol}`}
      >
        {symbol}
      </Button>
    );
  });

  // Collapsed view - just a toggle button
  if (!isExpanded) {
    return (
      <div className={cn("w-full", className)}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setIsExpanded(true)}
          className="w-full flex items-center justify-center gap-2 bg-muted/50 hover:bg-muted border-dashed"
        >
          <Calculator className="w-4 h-4" />
          <span>Math Symbols</span>
          <ChevronDown className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className={cn(
      "w-full rounded-lg border bg-card p-3 space-y-3 shadow-sm",
      className
    )}>
      {/* Header with collapse button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Math Symbols</span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(false)}
          className="h-7 px-2"
        >
          <ChevronUp className="w-4 h-4" />
        </Button>
      </div>

      {/* Quick Templates Row */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_TEMPLATES.map((template) => (
          <Button
            key={template.label}
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleTemplateClick(template)}
            className="h-7 px-2 text-xs font-mono bg-primary/10 hover:bg-primary/20 text-primary"
            title={template.description}
          >
            {template.label}
          </Button>
        ))}
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-1">
        {Object.entries(SYMBOL_CATEGORIES).map(([key, category]) => (
          <Button
            key={key}
            type="button"
            variant={activeCategory === key ? "default" : "ghost"}
            size="sm"
            onClick={() => setActiveCategory(key as keyof typeof SYMBOL_CATEGORIES)}
            className={cn(
              "h-7 px-2 text-xs",
              activeCategory === key && "bg-primary text-primary-foreground"
            )}
          >
            {category.label}
          </Button>
        ))}
      </div>

      {/* Symbol Grid */}
      <div className="flex flex-wrap gap-1.5 min-h-[3rem]">
        {SYMBOL_CATEGORIES[activeCategory].symbols.map((symbol) => (
          <SymbolButton key={symbol} symbol={symbol} size="sm" />
        ))}
      </div>

      {/* Subscript/Superscript helper - shown for powers category */}
      {activeCategory === "powers" && (
        <div className="pt-2 border-t space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground w-16">Superscript:</span>
            {Object.entries(SUPERSCRIPTS).slice(0, 10).map(([key, value]) => (
              <Button
                key={`sup-${key}`}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleSymbolClick(value)}
                className="h-6 w-6 p-0 text-xs font-mono"
                title={`Superscript ${key}`}
              >
                {value}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-muted-foreground w-16">Subscript:</span>
            {Object.entries(SUBSCRIPTS).slice(0, 10).map(([key, value]) => (
              <Button
                key={`sub-${key}`}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleSymbolClick(value)}
                className="h-6 w-6 p-0 text-xs font-mono"
                title={`Subscript ${key}`}
              >
                {value}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Usage hint */}
      <p className="text-xs text-muted-foreground">
        💡 Click any symbol to insert at cursor position
      </p>
    </div>
  );
});

export default MathKeyboard;
