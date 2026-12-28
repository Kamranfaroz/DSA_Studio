import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { Check, ChevronRight, Moon, Palette, Sparkles, Sun } from "lucide-react";
import { useTheme, THEME_PRESETS, getThemePreset } from "@/lib/theme";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export function ThemeSelector() {
  const {
    mode,
    preset,
    isArtworkEnabled,
    isPreferenceRestored,
    setMode,
    toggle,
    setPreset,
    cyclePreset,
    setIsArtworkEnabled,
  } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const presetButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const isDark = mode === "dark";
  const currentPreset = getThemePreset(preset);
  const activeAccent = isDark ? currentPreset.accentColor.dark : currentPreset.accentColor.light;
  const artworkStatusLabel = !currentPreset.hasArtwork
    ? "No artwork"
    : isArtworkEnabled
      ? "Artwork on"
      : "Artwork off";

  // Global keyboard shortcut: Press "T" outside input to cycle theme atmospheres
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }
      if ((e.key === "t" || e.key === "T") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        cyclePreset();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [cyclePreset]);

  const handlePresetKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = THEME_PRESETS.length;
    if (count === 0) return;

    let nextIndex: number | null = null;
    if (e.key === "ArrowDown") {
      nextIndex = (index + 1) % count;
    } else if (e.key === "ArrowUp") {
      nextIndex = (index - 1 + count) % count;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      presetButtonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      {/* Quick Day / Night Toggle Button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={toggle}
        className="h-[var(--ctrl-sm)] w-[var(--ctrl-sm)] sm:h-[var(--ctrl-md)] sm:w-[var(--ctrl-md)] text-muted-foreground hover:text-foreground cursor-pointer focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={isDark ? "Switch to day mode" : "Switch to night mode"}
        title={isDark ? "Switch to day mode" : "Switch to night mode"}
      >
        {/* The saved mode is only known in the browser. Until it is restored,
            keep the slot empty so a dark-mode user never sees the moon flash (#17). */}
        {!isPreferenceRestored ? (
          <span aria-hidden="true" className="inline-block h-[var(--icon-sm)] w-[var(--icon-sm)]" />
        ) : isDark ? (
          <Sun className="h-[var(--icon-sm)] w-[var(--icon-sm)]" />
        ) : (
          <Moon className="h-[var(--icon-sm)] w-[var(--icon-sm)]" />
        )}
      </Button>

      {/* Theme Library Popover Trigger */}
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-[var(--ctrl-sm)] sm:h-[var(--ctrl-md)] px-1.5 sm:gap-1.5 sm:px-3 text-fluid-xs text-muted-foreground hover:text-foreground cursor-pointer focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Open theme library"
            title={`Atmosphere: ${currentPreset.name} (Press T to cycle)`}
          >
            <Palette className="h-[var(--icon-sm)] w-[var(--icon-sm)] text-primary shrink-0" />
            <span className="hidden sm:inline-flex items-center gap-1.5 font-medium text-foreground">
              {currentPreset.name}
              <span
                className="h-[clamp(0.5rem,0.55vw,0.65rem)] w-[clamp(0.5rem,0.55vw,0.65rem)] rounded-full shrink-0 shadow-xs"
                style={{ backgroundColor: activeAccent }}
              />
            </span>
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          sideOffset={6}
          collisionPadding={8}
          className="flex w-[calc(100vw-1rem)] max-w-[21rem] max-h-[min(80dvh,32rem)] flex-col overflow-hidden p-0 shadow-xl backdrop-blur-md"
        >
          {/* Header & Active State Summary */}
          <div className="shrink-0 border-b px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <Sparkles className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <h3 className="truncate text-sm font-semibold">Theme Library</h3>
              </div>

              <div
                role="group"
                aria-label="Color mode"
                className="inline-flex shrink-0 items-center rounded-md border bg-muted/50 p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={!isDark}
                  onClick={() => setMode("light")}
                  className={`inline-flex min-h-7 items-center gap-1 rounded px-2 text-[11px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    !isDark
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Sun className="h-3 w-3" aria-hidden="true" />
                  <span>Day</span>
                </button>
                <button
                  type="button"
                  aria-pressed={isDark}
                  onClick={() => setMode("dark")}
                  className={`inline-flex min-h-7 items-center gap-1 rounded px-2 text-[11px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isDark
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Moon className="h-3 w-3" aria-hidden="true" />
                  <span>Night</span>
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px]">
              <span
                data-slot="active-theme-summary"
                className="inline-flex min-w-0 items-center gap-1.5 rounded-full border border-border/80 bg-muted/40 px-2 py-0.5 font-medium text-foreground"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: activeAccent }}
                />
                <span className="truncate">{currentPreset.name}</span>
              </span>
              <span
                data-slot="artwork-status"
                className="inline-flex items-center rounded-full border border-border/80 bg-muted/40 px-2 py-0.5 text-muted-foreground"
              >
                {artworkStatusLabel}
              </span>
            </div>
          </div>

          {/* Bounded Scrollable Theme Presets List */}
          <div className="flex min-h-0 flex-1 flex-col px-3 py-2">
            <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
              <p className="text-[11px] font-medium text-muted-foreground">Select environment</p>
              <button
                type="button"
                onClick={cyclePreset}
                className="inline-flex min-h-7 items-center gap-0.5 rounded px-1.5 text-[11px] font-medium text-primary hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                title="Cycle to next theme preset"
              >
                <span>Next</span>
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>

            <div
              role="group"
              aria-label="Theme presets"
              className="max-h-[min(40dvh,15rem)] space-y-1.5 overflow-y-auto overscroll-contain pr-0.5"
            >
              {THEME_PRESETS.map((p, index) => {
                const isSelected = preset === p.id;
                const thumbUrl = p.thumb ? (isDark ? p.thumb.dark : p.thumb.light) : null;
                const accent = isDark ? p.accentColor.dark : p.accentColor.light;

                return (
                  <button
                    key={p.id}
                    ref={(el) => {
                      presetButtonRefs.current[index] = el;
                    }}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setPreset(p.id)}
                    onKeyDown={(e) => handlePresetKeyDown(e, index)}
                    className={`group flex min-h-11 w-full items-center gap-2.5 rounded-lg border px-2 py-1.5 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ${
                      isSelected
                        ? "border-primary bg-primary/5 ring-1 ring-primary/20"
                        : "border-border hover:border-border/80 hover:bg-muted/40"
                    }`}
                  >
                    {/* Compact thumbnail preview (never fetches full-size background artwork) */}
                    <div className="relative h-9 w-14 shrink-0 overflow-hidden rounded-md border border-border/60 bg-muted/60">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt=""
                          width={56}
                          height={36}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-200 to-slate-300 p-1.5 dark:from-slate-800 dark:to-slate-950">
                          <div className="h-4 w-full rounded-sm border border-black/10 bg-white/75 dark:border-white/15 dark:bg-white/10" />
                        </div>
                      )}
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1 left-1 h-2 w-2 rounded-full border border-white/60 shadow-xs"
                        style={{ backgroundColor: accent }}
                      />
                    </div>

                    {/* Preset metadata */}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-foreground">{p.name}</div>
                      <div className="truncate text-[11px] text-muted-foreground">{p.tagline}</div>
                    </div>

                    {/* Active indicator */}
                    {isSelected && (
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        <span className="sr-only">Active</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Background & Effects Section */}
          <div
            data-slot="theme-effects-section"
            className="shrink-0 border-t bg-muted/20 px-3 py-2.5"
          >
            <p className="mb-1.5 text-[11px] font-medium text-muted-foreground">
              Appearance &amp; Effects
            </p>
            <div className="flex min-h-10 items-center justify-between gap-3">
              <div className="min-w-0 space-y-0.5">
                <Label
                  htmlFor="artwork-toggle"
                  className={`block text-xs font-medium ${
                    currentPreset.hasArtwork
                      ? "cursor-pointer text-foreground"
                      : "cursor-not-allowed text-muted-foreground"
                  }`}
                >
                  Background Artwork
                </Label>
                <p className="truncate text-[11px] text-muted-foreground">
                  {!currentPreset.hasArtwork
                    ? "Not used by Clean Slate"
                    : isArtworkEnabled
                      ? "Theme scene visible"
                      : "Scene hidden for focus"}
                </p>
              </div>
              <Switch
                id="artwork-toggle"
                checked={currentPreset.hasArtwork && isArtworkEnabled}
                disabled={!currentPreset.hasArtwork}
                onCheckedChange={setIsArtworkEnabled}
              />
            </div>

            <div className="mt-2 flex items-center justify-between border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
              <span>
                Press{" "}
                <kbd className="rounded border bg-muted/60 px-1 py-0.5 font-mono text-[10px]">
                  T
                </kbd>{" "}
                to cycle
              </span>
              <span>
                <kbd className="rounded border bg-muted/60 px-1 py-0.5 font-mono text-[10px]">
                  Esc
                </kbd>{" "}
                to close
              </span>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
