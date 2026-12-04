"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowDown, ArrowUpRight, Check, Sparkles, X } from "lucide-react";

const TOTAL_FRAMES = 81;
const FRAME_PREFIX = "ffout";
const FRAME_EXT = "gif";
const BG_COLOR = "#000000";

function getFrameUrl(index: number): string {
  const padded = String(index + 1).padStart(3, "0");
  return `/frames/${FRAME_PREFIX}${padded}.${FRAME_EXT}`;
}

/**
 * Maps normalized scroll progress (0 -> 1) onto frame index (0 -> 80).
 * In the captured sequence:
 *   - Frame 0  (ffout001.gif): fully exploded internal components
 *   - Frame 40 (ffout041.gif): mid-separation / expanding
 *   - Frame 80 (ffout081.gif): fully assembled device
 *
 * Scroll choreography:
 *   - 0.00 -> 0.60: disassembles from 80 down to 0 (assembled -> mid-split at 30% -> exploded at 60%)
 *   - 0.60 -> 0.94: smoothly reassembles from 0 up to 80
 *   - 0.94 -> 1.00: rests cleanly on the assembled product (frame 80)
 */
function progressToFrameIndex(progress: number): number {
  const p = Math.max(0, Math.min(1, progress));

  if (p <= 0.6) {
    const t = p / 0.6;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    return Math.round((1 - eased) * (TOTAL_FRAMES - 1));
  }

  if (p <= 0.94) {
    const t = (p - 0.6) / 0.34;
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    return Math.round(eased * (TOTAL_FRAMES - 1));
  }

  return TOTAL_FRAMES - 1;
}

export default function SolisScrollCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<(HTMLImageElement | null)[]>([]);
  const currentFrameRef = useRef<number>(TOTAL_FRAMES - 1);
  const rafRef = useRef<number | null>(null);

  const [loadedCount, setLoadedCount] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [reserveOpen, setReserveOpen] = useState(false);
  const [reserved, setReserved] = useState(false);
  const [selectedFinish, setSelectedFinish] = useState<"Ember Orange" | "Raw Titanium">(
    "Ember Orange"
  );

  // Lock page scroll until all 81 sequence frames finish preloading
  useEffect(() => {
    if (!isLoaded) {
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = previousOverflow;
      };
    }
    document.body.style.overflow = "";
  }, [isLoaded]);

  // Preload all 81 GIF sequence frames
  useEffect(() => {
    let isCancelled = false;
    let settled = 0;
    const loadedImages: (HTMLImageElement | null)[] = new Array(TOTAL_FRAMES).fill(null);

    const handleSettled = () => {
      if (isCancelled) return;
      settled += 1;
      setLoadedCount(settled);
      if (settled >= TOTAL_FRAMES) {
        imagesRef.current = loadedImages;
        setIsLoaded(true);
      }
    };

    for (let i = 0; i < TOTAL_FRAMES; i++) {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        loadedImages[i] = img;
        handleSettled();
      };
      img.onerror = () => {
        handleSettled();
      };
      img.src = getFrameUrl(i);
    }

    return () => {
      isCancelled = true;
    };
  }, []);

  // Draw a specific frame centered with contain-fit & soft edge feathering into #000000
  const drawFrame = useCallback((frameIndex: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const img = imagesRef.current[frameIndex];
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssWidth = rect.width || window.innerWidth;
    const cssHeight = rect.height || window.innerHeight;
    const targetWidth = Math.round(cssWidth * dpr);
    const targetHeight = Math.round(cssHeight * dpr);

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    // Contain fit so aspect ratio stays consistent across mobile and desktop
    const scale = Math.min(cssWidth / img.naturalWidth, cssHeight / img.naturalHeight);
    const drawWidth = img.naturalWidth * scale;
    const drawHeight = img.naturalHeight * scale;
    const dx = (cssWidth - drawWidth) / 2;
    const dy = (cssHeight - drawHeight) / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, dx, dy, drawWidth, drawHeight);

    // Subtle perimeter vignette so studio-floor end frames dissolve invisibly into #000000
    const edgeFadeX = Math.max(28, drawWidth * 0.12);
    const edgeFadeY = Math.max(32, drawHeight * 0.1);

    const leftGrad = ctx.createLinearGradient(dx, 0, dx + edgeFadeX, 0);
    leftGrad.addColorStop(0, BG_COLOR);
    leftGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = leftGrad;
    ctx.fillRect(dx - 2, dy - 2, edgeFadeX + 2, drawHeight + 4);

    const rightGrad = ctx.createLinearGradient(dx + drawWidth, 0, dx + drawWidth - edgeFadeX, 0);
    rightGrad.addColorStop(0, BG_COLOR);
    rightGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rightGrad;
    ctx.fillRect(dx + drawWidth - edgeFadeX, dy - 2, edgeFadeX + 2, drawHeight + 4);

    const topGrad = ctx.createLinearGradient(0, dy, 0, dy + edgeFadeY);
    topGrad.addColorStop(0, BG_COLOR);
    topGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = topGrad;
    ctx.fillRect(dx - 2, dy - 2, drawWidth + 4, edgeFadeY + 2);

    const bottomGrad = ctx.createLinearGradient(0, dy + drawHeight, 0, dy + drawHeight - edgeFadeY);
    bottomGrad.addColorStop(0, BG_COLOR);
    bottomGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bottomGrad;
    ctx.fillRect(dx - 2, dy + drawHeight - edgeFadeY, drawWidth + 4, edgeFadeY + 2);
  }, []);

  // Scroll tracking bound to the 400vh outer container
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // High-damping spring removes discrete wheel-step jitter
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    mass: 0.25,
    restDelta: 0.0005,
  });

  // Initial paint and resize handling once images are ready
  useEffect(() => {
    if (!isLoaded) return;

    const initialIndex = progressToFrameIndex(smoothProgress.get());
    currentFrameRef.current = initialIndex;
    drawFrame(initialIndex);

    const handleResize = () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        drawFrame(currentFrameRef.current);
      });
    };

    window.addEventListener("resize", handleResize, { passive: true });
    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isLoaded, drawFrame, smoothProgress]);

  // Render updated frame on every scroll update (gated on isLoaded)
  useMotionValueEvent(smoothProgress, "change", (latest) => {
    if (!isLoaded) return;
    const nextFrame = progressToFrameIndex(latest);
    if (nextFrame === currentFrameRef.current) return;
    currentFrameRef.current = nextFrame;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(() => {
      drawFrame(nextFrame);
    });
  });

  // Narrative section transforms synced to scroll
  // 1) 0% Scroll — Hero Headline (Centered)
  const heroOpacity = useTransform(smoothProgress, [0, 0.14, 0.22], [1, 1, 0]);
  const heroY = useTransform(smoothProgress, [0, 0.22], [0, -32]);

  // 2) 30% Scroll — Feature #1 (Left aligned, product expanding / separating)
  const feat1Opacity = useTransform(smoothProgress, [0.19, 0.27, 0.39, 0.47], [0, 1, 1, 0]);
  const feat1Y = useTransform(smoothProgress, [0.19, 0.27, 0.47], [28, 0, -24]);

  // 3) 60% Scroll — Feature #2 (Right aligned, product fully exploded)
  const feat2Opacity = useTransform(smoothProgress, [0.47, 0.55, 0.67, 0.75], [0, 1, 1, 0]);
  const feat2Y = useTransform(smoothProgress, [0.47, 0.55, 0.75], [28, 0, -24]);

  // 4) 90% Scroll — CTA / Final Message (Centered, product smoothly reassembles)
  const ctaOpacity = useTransform(smoothProgress, [0.78, 0.87, 1], [0, 1, 1]);
  const ctaY = useTransform(smoothProgress, [0.78, 0.87], [28, 0]);
  const ctaScale = useTransform(smoothProgress, [0.78, 0.89], [0.97, 1]);

  // Live telemetry bar scale
  const progressBarScaleX = useTransform(smoothProgress, [0, 1], [0, 1]);

  const loadPercent = Math.round((loadedCount / TOTAL_FRAMES) * 100);

  return (
    <>
      {/* Preloader Overlay — blocks scroll animation until all 81 images load */}
      <AnimatePresence>
        {!isLoaded && (
          <motion.div
            key="solis-preloader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#000000] px-6"
            aria-live="polite"
            aria-label="Loading product sequence"
          >
            <div className="flex flex-col items-center gap-6">
              <div className="relative flex h-14 w-14 items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-white/10" />
                <div className="h-14 w-14 animate-spin rounded-full border-2 border-transparent border-t-[#F26B2B] border-r-[#F26B2B]/40" />
                <span className="font-mono text-[10px] tracking-widest text-white/80">
                  {loadPercent}%
                </span>
              </div>

              <div className="text-center">
                <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-white/90">
                  SOLIS PRO
                </p>
                <p className="mt-1.5 text-xs tracking-tight text-white/50">
                  Calibrating optical teardown · {loadedCount}/{TOTAL_FRAMES} frames
                </p>
              </div>

              <div className="h-[1px] w-48 overflow-hidden bg-white/10">
                <div
                  className="h-full bg-[#F26B2B] transition-all duration-150 ease-out"
                  style={{ width: `${loadPercent}%` }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Outer 400vh Scrollytelling Track */}
      <section
        ref={containerRef}
        id="teardown"
        aria-label="Solis Pro interactive hardware teardown"
        className="relative h-[400vh] w-full bg-[#000000]"
      >
        {/* Sticky Full-Viewport Canvas */}
        <canvas
          ref={canvasRef}
          className="sticky top-0 block h-screen w-full bg-[#000000]"
          aria-hidden="true"
        />

        {/* Sticky Story & Telemetry Overlay Layer */}
        <div className="pointer-events-none sticky top-0 -mt-[100vh] h-screen w-full overflow-hidden">
          {/* Subtle top & bottom HUD progress rail */}
          <div className="absolute inset-x-0 top-0 z-20 h-[2px] bg-white/[0.06]">
            <motion.div
              style={{ scaleX: progressBarScaleX, transformOrigin: "0% 50%" }}
              className="h-full w-full bg-gradient-to-r from-[#F26B2B]/70 via-[#F26B2B] to-white/80"
            />
          </div>

          {/* 0% Scroll — Hero Headline (Centered) */}
          <motion.div
            style={{ opacity: heroOpacity, y: heroY }}
            className="absolute inset-0 flex flex-col items-center justify-between px-6 pb-12 pt-24 text-center sm:pb-14 sm:pt-28"
          >
            <div className="flex flex-col items-center">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1 font-mono text-[10px] uppercase tracking-[0.26em] text-[#F26B2B]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F26B2B]" />
                SOLIS PRO // EDITION 01
              </span>
              <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-white/90 sm:text-6xl md:text-7xl">
                Precision, Unbound.
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed tracking-tight text-white/60 sm:text-base">
                Grade 5 brushed titanium fused with anodized ember glass and 3nm neural silicon.
              </p>
            </div>

            <div className="flex flex-col items-center gap-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-white/50">
                Scroll to Disassemble
              </span>
              <motion.div
                animate={{ y: [0, 6, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-black/50 text-white/70 backdrop-blur-sm"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </motion.div>
            </div>
          </motion.div>

          {/* 30% Scroll — Feature / Message #1 (Left Aligned) */}
          <motion.div
            style={{ opacity: feat1Opacity, y: feat1Y }}
            className="absolute inset-0 flex items-end px-6 pb-16 sm:items-center sm:px-12 sm:pb-0 lg:px-20"
          >
            <div className="max-w-sm rounded-2xl border border-white/10 bg-black/65 p-6 backdrop-blur-md sm:max-w-md sm:border-transparent sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#F26B2B]">
                01 / UNIBODY &amp; POWER MATRIX
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white/90 sm:text-4xl lg:text-5xl">
                Zero wasted millimeter.
              </h2>
              <p className="mt-3.5 text-sm leading-relaxed tracking-tight text-white/60 sm:text-base">
                As the anodized shell lifts, a CNC-milled titanium frame reveals our dual-cell
                L-architecture battery and pure copper inductive array—delivering 48 hours of
                sustained peak output.
              </p>
              <div className="mt-5 flex items-center gap-6 border-t border-white/10 pt-4 font-mono text-[11px] text-white/60">
                <div>
                  <span className="block text-white/90">5,420 mAh</span>
                  <span>Stacked Cell</span>
                </div>
                <div>
                  <span className="block text-white/90">Grade 5 Ti</span>
                  <span>Micro-Blasted</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* 60% Scroll — Feature / Message #2 (Right Aligned) */}
          <motion.div
            style={{ opacity: feat2Opacity, y: feat2Y }}
            className="absolute inset-0 flex items-end justify-end px-6 pb-16 sm:items-center sm:px-12 sm:pb-0 lg:px-20"
          >
            <div className="max-w-sm rounded-2xl border border-white/10 bg-black/65 p-6 text-left backdrop-blur-md sm:max-w-md sm:border-transparent sm:bg-transparent sm:p-0 sm:text-right sm:backdrop-blur-none">
              <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-[#F26B2B]">
                02 / NEURAL SILICON &amp; OPTICS
              </p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white/90 sm:text-4xl lg:text-5xl">
                Every layer in resonance.
              </h2>
              <p className="mt-3.5 text-sm leading-relaxed tracking-tight text-white/60 sm:text-base">
                At full expansion, the S1 Neural logic board sits suspended above a custom
                periscope tri-camera array—18 micro-fasteners, zero adhesives, and vapor-chamber
                thermal dissipation.
              </p>
              <div className="mt-5 flex items-center gap-6 border-t border-white/10 pt-4 font-mono text-[11px] text-white/60 sm:justify-end">
                <div>
                  <span className="block text-white/90">3nm S1 Core</span>
                  <span>45 TOPS NPU</span>
                </div>
                <div>
                  <span className="block text-white/90">120mm Periscope</span>
                  <span>Sensor-Shift OIS</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* 90% Scroll — CTA / Final Message (Centered) */}
          <motion.div
            style={{ opacity: ctaOpacity, y: ctaY, scale: ctaScale }}
            className="absolute inset-0 flex flex-col items-center justify-between px-6 pb-14 pt-24 text-center sm:pb-16 sm:pt-28"
          >
            <div className="flex flex-col items-center">
              <span className="font-mono text-[11px] uppercase tracking-[0.28em] text-[#F26B2B]">
                03 / SOLIS PRO
              </span>
              <h2 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-white/90 sm:text-5xl md:text-6xl">
                Everything returns to form.
              </h2>
              <p className="mt-3.5 max-w-md text-sm leading-relaxed tracking-tight text-white/60 sm:text-base">
                Individually serialized. Shipping Q4 in Anodized Ember &amp; Natural Titanium.
              </p>
            </div>

            <div className="pointer-events-auto flex flex-col items-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => {
                  setReserved(false);
                  setReserveOpen(true);
                }}
                className="group inline-flex items-center gap-2.5 rounded-full bg-[#F26B2B] px-7 py-3.5 text-sm font-medium tracking-tight text-black transition-all hover:bg-[#ff7f42] active:scale-[0.98]"
              >
                <span>Reserve Edition 01 — $1,299</span>
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </button>
              <a
                href="#architecture"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/70 px-6 py-3.5 text-sm font-medium tracking-tight text-white/90 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/[0.06]"
              >
                <span>Technical Dossier</span>
              </a>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Minimalist Reservation Drawer / Modal */}
      <AnimatePresence>
        {reserveOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
            onClick={() => setReserveOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-2xl border border-white/15 bg-[#0A0A0A] p-6 sm:p-8"
            >
              <button
                type="button"
                onClick={() => setReserveOpen(false)}
                aria-label="Close reservation dialog"
                className="absolute right-5 top-5 rounded-full border border-white/10 p-1.5 text-white/60 transition-colors hover:border-white/25 hover:text-white/90"
              >
                <X className="h-4 w-4" />
              </button>

              {!reserved ? (
                <>
                  <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.26em] text-[#F26B2B]">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>EDITION 01 ALLOCATION</span>
                  </div>
                  <h3 className="mt-3 text-2xl font-semibold tracking-tight text-white/90">
                    Reserve Solis Pro
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/60">
                    Select your anodized finish to lock in a serialized first-batch build slot.
                  </p>

                  <div className="mt-6 grid grid-cols-2 gap-3">
                    {(["Ember Orange", "Raw Titanium"] as const).map((finish) => {
                      const active = selectedFinish === finish;
                      return (
                        <button
                          key={finish}
                          type="button"
                          onClick={() => setSelectedFinish(finish)}
                          className={`flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all ${
                            active
                              ? "border-[#F26B2B] bg-[#F26B2B]/10"
                              : "border-white/10 bg-white/[0.02] hover:border-white/25"
                          }`}
                        >
                          <span
                            className={`h-4 w-4 rounded-full border border-white/20 ${
                              finish === "Ember Orange" ? "bg-[#F26B2B]" : "bg-[#A8A8B2]"
                            }`}
                          />
                          <span className="text-xs font-medium tracking-tight text-white/90">
                            {finish}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setReserved(true)}
                    className="mt-6 w-full rounded-full bg-[#F26B2B] py-3.5 text-sm font-medium tracking-tight text-black transition-colors hover:bg-[#ff7f42]"
                  >
                    Confirm Allocation — $1,299
                  </button>
                </>
              ) : (
                <div className="py-4 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F26B2B]/15 text-[#F26B2B]">
                    <Check className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-xl font-semibold tracking-tight text-white/90">
                    Allocation Locked
                  </h3>
                  <p className="mt-2 text-sm text-white/60">
                    Solis Pro ({selectedFinish}) · Serial #01-0482 reserved in your session.
                  </p>
                  <button
                    type="button"
                    onClick={() => setReserveOpen(false)}
                    className="mt-6 rounded-full border border-white/15 px-6 py-2.5 text-xs font-medium tracking-tight text-white/90 transition-colors hover:bg-white/[0.06]"
                  >
                    Return to Teardown
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
