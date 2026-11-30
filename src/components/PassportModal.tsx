"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, PanInfo, animate, useMotionValue } from "framer-motion";
import { FaTimes, FaChevronLeft, FaChevronRight, FaStar, FaRegStar } from "react-icons/fa";
import { useLetterModal } from "@/context/LetterModalContext";
import { Ink, passportBio, passportShows, passportStamps, passportTravel } from "@/data/passport";

const DRAG_RANGE = 170; // px of drag needed to fully turn a page
const FLIP_EASE: [number, number, number, number] = [0.45, 0, 0.2, 1];
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

const PAGE_SIZE =
  "w-[118px] h-[172px] sm:w-[160px] sm:h-[232px] md:w-[218px] md:h-[318px]";

const INK: Record<Ink, { text: string; border: string; bg: string }> = {
  red: { text: "#9c2f24", border: "rgba(156,47,36,0.55)", bg: "rgba(156,47,36,0.1)" },
  blue: { text: "#204a7a", border: "rgba(32,74,122,0.5)", bg: "rgba(32,74,122,0.1)" },
  green: { text: "#2d6b4a", border: "rgba(45,107,74,0.5)", bg: "rgba(45,107,74,0.1)" },
  amber: { text: "#9c6b1f", border: "rgba(156,107,31,0.5)", bg: "rgba(156,107,31,0.1)" },
};

const GRAIN_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'>
      <filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter>
      <rect width='100%' height='100%' filter='url(#n)'/>
    </svg>`
  );

const PAPER_BG =
  "radial-gradient(ellipse at 15% 10%, rgba(120,90,40,0.14), transparent 32%)," +
  "radial-gradient(ellipse at 85% 18%, rgba(100,70,30,0.12), transparent 30%)," +
  "radial-gradient(ellipse at 18% 85%, rgba(120,90,40,0.12), transparent 32%)," +
  "radial-gradient(ellipse at 82% 92%, rgba(100,70,30,0.14), transparent 32%)," +
  "linear-gradient(160deg, #f7efd9 0%, #eddfbc 50%, #e2d0a5 100%)";

const COVER_BG = "linear-gradient(155deg, #4a1414 0%, #2e0d0d 55%, #1c0808 100%)";
const HAND_FONT = "'Caveat', cursive";

// Deckled, torn-paper edge — a worn journal page, not a clean rectangle.
function buildDeckleClip(steps = 16, amp = 2.4) {
  const left: string[] = [];
  const right: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const y = (i / steps) * 100;
    const jitter = Math.sin(i * 2.1 + 0.3) * 0.5 + Math.sin(i * 4.9 + 1.1) * 0.3;
    const inset = 1 + amp * 0.5 + jitter * amp * 0.5;
    left.push(`${inset.toFixed(2)}% ${y.toFixed(2)}%`);
    right.push(`${(100 - inset).toFixed(2)}% ${y.toFixed(2)}%`);
  }
  return `polygon(0% 0%, 100% 0%, ${right.join(", ")}, 100% 100%, 0% 100%, ${left
    .slice()
    .reverse()
    .join(", ")})`;
}
const TORN_CLIP = buildDeckleClip();

function WashiTape({
  top,
  left,
  rotate,
  width = 64,
  color = "#d98c8c",
}: {
  top: number | string;
  left: number | string;
  rotate: number;
  width?: number;
  color?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className="absolute pointer-events-none"
      style={{
        top,
        left,
        width,
        height: 20,
        transform: `rotate(${rotate}deg)`,
        background: `repeating-linear-gradient(45deg, ${color} 0 6px, rgba(255,255,255,0.35) 6px 12px)`,
        opacity: 0.6,
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
      }}
    />
  );
}

function KraftTag({ label, note, rotate }: { label: string; note: string; rotate: number }) {
  return (
    <div className="relative inline-block" style={{ transform: `rotate(${rotate}deg)` }}>
      <div
        aria-hidden="true"
        className="absolute left-1/2 -top-2.5 w-px h-3"
        style={{ background: "#8a7554" }}
      />
      <div
        className="rounded-[5px] px-3 py-2 shadow-sm"
        style={{ background: "#c9a876", boxShadow: "0 3px 6px rgba(0,0,0,0.22)" }}
      >
        <div
          className="text-[14px] leading-none"
          style={{ fontFamily: HAND_FONT, color: "#3a2d16", fontWeight: 600 }}
        >
          {label}
        </div>
        <div className="text-[9px] uppercase tracking-[1px] mt-1" style={{ color: "#5c4a2a" }}>
          {note}
        </div>
      </div>
    </div>
  );
}

function Stamp({ label, note, rotate, ink }: { label: string; note: string; rotate: number; ink: Ink }) {
  const c = INK[ink];
  return (
    <div
      className="rounded-lg border-2 border-dashed px-2.5 py-2 select-none"
      style={{ transform: `rotate(${rotate}deg)`, borderColor: c.border, backgroundColor: c.bg, color: c.text }}
    >
      <div className="text-[10px] font-bold uppercase tracking-[1px] leading-none mb-1">{label}</div>
      <div className="text-[9px] leading-snug opacity-80">{note}</div>
    </div>
  );
}

function Polaroid({ rotate }: { rotate: number }) {
  return (
    <div
      className="inline-block bg-white"
      style={{ padding: "5px 5px 16px 5px", borderRadius: 2, boxShadow: "0 5px 12px rgba(0,0,0,0.28)", transform: `rotate(${rotate}deg)` }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/headshot.jpg" alt="Parham Ailia" className="block w-[72px] h-[72px] object-cover" />
    </div>
  );
}

function PageSurface({ children, tone = "paper" }: { children: React.ReactNode; tone?: "paper" | "cover" }) {
  return (
    <div className="relative w-full h-full" style={{ filter: "drop-shadow(0 6px 16px rgba(0,0,0,0.4))" }}>
      <div
        className="absolute inset-0"
        style={{ clipPath: TORN_CLIP, background: tone === "cover" ? COVER_BG : PAPER_BG }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none mix-blend-multiply"
          style={{
            backgroundImage: `url("${GRAIN_SVG}")`,
            backgroundSize: "200px 200px",
            opacity: tone === "cover" ? 0.22 : 0.12,
          }}
        />
        <div className="relative h-full overflow-y-auto px-3.5 py-4 md:px-4 md:py-5">{children}</div>
      </div>
    </div>
  );
}

const LABEL_CLS = "text-[9px] tracking-[2px] uppercase mb-1";
const LABEL_COLOR = { color: "rgba(43,34,16,0.45)" };

function CoverFace() {
  return (
    <PageSurface tone="cover">
      <div className="h-full flex flex-col items-center justify-center text-center gap-3">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center"
          style={{ border: "2px solid rgba(212,175,55,0.65)", boxShadow: "0 0 14px rgba(212,175,55,0.25)" }}
        >
          <span style={{ color: "#d4af37", fontSize: 18 }}>✦</span>
        </div>
        <div>
          <p className="text-[10px] tracking-[5px] uppercase font-semibold" style={{ color: "rgba(212,175,55,0.85)" }}>
            Passport
          </p>
          <p className="font-display text-xl md:text-2xl font-bold mt-2" style={{ color: "#f0dca0" }}>
            Parham Ailia
          </p>
          <p className="text-[9px] tracking-[1.5px] uppercase mt-2" style={{ color: "rgba(240,220,160,0.5)" }}>
            No. 0001 · Designer
          </p>
        </div>
      </div>
    </PageSurface>
  );
}

function BlankFace() {
  return (
    <PageSurface>
      <div className="relative h-full flex items-center justify-center">
        <WashiTape top={10} left="20%" rotate={-8} color="#9fb89f" />
        <WashiTape top="78%" left="55%" rotate={6} color="#e0b989" />
        <p
          className="text-[15px] text-center px-2"
          style={{ fontFamily: HAND_FONT, color: "rgba(58,45,22,0.55)" }}
        >
          (turn the page…)
        </p>
      </div>
    </PageSurface>
  );
}

function BioFace() {
  return (
    <PageSurface>
      <div className="relative">
        <WashiTape top={-6} left={38} rotate={-5} width={46} color="#d98c8c" />
        <div className="flex justify-center mb-3">
          <Polaroid rotate={-4} />
        </div>
        <p className={LABEL_CLS} style={LABEL_COLOR}>
          Bio Data
        </p>
        <div className="space-y-1.5 mb-3">
          {passportBio.fields.slice(0, 4).map((f) => (
            <div key={f.label} className="text-[10px]">
              <span style={{ color: "rgba(43,34,16,0.45)" }}>{f.label}: </span>
              <span className="font-semibold" style={{ color: "#2b2210" }}>
                {f.value}
              </span>
            </div>
          ))}
        </div>
        <p className="text-[11px] leading-relaxed" style={{ color: "#3a2d16" }}>
          {passportBio.bio}
        </p>
      </div>
    </PageSurface>
  );
}

function HobbiesFace() {
  return (
    <PageSurface>
      <p className={LABEL_CLS} style={LABEL_COLOR}>
        Entry Stamps
      </p>
      <p className="text-[10px] mb-3" style={{ color: "rgba(43,34,16,0.55)" }}>
        Fields I&apos;ve been stamped into.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {passportStamps.map((s) => (
          <Stamp key={s.label} {...s} />
        ))}
      </div>
    </PageSurface>
  );
}

function TravelFace() {
  return (
    <PageSurface>
      <p className={LABEL_CLS} style={LABEL_COLOR}>
        Visited Territories
      </p>
      <div className="flex flex-col items-start gap-4 mt-3">
        {passportTravel.map((t) => (
          <KraftTag key={t.place} label={t.place} note={t.note} rotate={t.rotate} />
        ))}
      </div>
    </PageSurface>
  );
}

function ShowsFace() {
  return (
    <PageSurface>
      <p className={LABEL_CLS} style={LABEL_COLOR}>
        Currently Watching
      </p>
      <div className="space-y-2.5 mt-2">
        {passportShows.map((s) => (
          <div key={s.title} className="pb-2" style={{ borderBottom: "1px dashed rgba(43,34,16,0.2)" }}>
            <div className="text-[11px] font-semibold" style={{ color: "#2b2210" }}>
              {s.title}
            </div>
            <div className="flex gap-0.5 mt-1">
              {Array.from({ length: 5 }).map((_, i) =>
                i < s.rating ? (
                  <FaStar key={i} size={9} color="#9c6b1f" />
                ) : (
                  <FaRegStar key={i} size={9} color="rgba(156,107,31,0.4)" />
                )
              )}
            </div>
          </div>
        ))}
      </div>
    </PageSurface>
  );
}

function ClosingFace({ onSendLetter }: { onSendLetter: () => void }) {
  return (
    <PageSurface>
      <div className="h-full flex flex-col items-center justify-center text-center gap-3">
        <WashiTape top={8} left="30%" rotate={7} color="#9fb89f" />
        <p className={LABEL_CLS} style={LABEL_COLOR}>
          End of Document
        </p>
        <p className="text-[11px] leading-relaxed max-w-[170px]" style={{ color: "#3a2d16" }}>
          That&apos;s the unfiltered me. Resonate with any of this? Say hi.
        </p>
        <button
          type="button"
          onClick={onSendLetter}
          className="mt-1 px-4 py-2 rounded-full text-[11px] font-semibold tracking-wide transition-transform hover:scale-105"
          style={{ background: "#2b2210", color: "#f0dca0" }}
        >
          Send me a letter
        </button>
      </div>
    </PageSurface>
  );
}

type Dir = "next" | "prev";
type LeafKey = "A" | "B";
type FlipState = { dir: Dir; leaf: LeafKey } | null;

function StackEdge({ side }: { side: "left" | "right" }) {
  return (
    <div
      aria-hidden="true"
      className="absolute top-1.5 bottom-1.5 pointer-events-none"
      style={{ [side]: -3, width: 6 } as React.CSSProperties}
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="absolute inset-0 rounded-sm"
          style={{
            background: i % 2 === 0 ? "#e4d5ac" : "#d8c598",
            transform: `translateX(${side === "left" ? -(i + 1) * 2 : (i + 1) * 2}px) rotate(${
              side === "left" ? -1 : 1
            }deg)`,
            zIndex: -i,
          }}
        />
      ))}
    </div>
  );
}

export default function PassportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [index, setIndex] = useState(0); // 0 = closed cover, 1..3 = spreads
  const [flip, setFlip] = useState<FlipState>(null);
  const [mounted, setMounted] = useState(false);
  const angle = useMotionValue(0);
  const { openLetter } = useLetterModal();

  const flipRef = useRef<FlipState>(null);
  const startXRef = useRef<number | null>(null);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (open) {
      setIndex(0);
      setFlip(null);
      flipRef.current = null;
      angle.set(0);
    }
  }, [open, angle]);

  const leaves = useMemo(
    () => ({
      A: { front: <BioFace />, back: <HobbiesFace /> },
      B: { front: <TravelFace />, back: <ShowsFace /> },
    }),
    []
  );

  const handleSendLetter = useCallback(() => {
    onClose();
    setTimeout(openLetter, 350);
  }, [onClose, openLetter]);

  const staticContent: Record<number, { left: React.ReactNode; right: React.ReactNode }> = {
    1: { left: <BlankFace />, right: <BioFace /> },
    2: { left: <HobbiesFace />, right: <TravelFace /> },
    3: { left: <ShowsFace />, right: <ClosingFace onSendLetter={handleSendLetter} /> },
  };

  const triggerFlip = (dir: Dir, leaf: LeafKey) => {
    if (flipRef.current) return;
    flipRef.current = { dir, leaf };
    setFlip({ dir, leaf });
    angle.set(dir === "next" ? 0 : -180);
    animRef.current = animate(angle, dir === "next" ? -180 : 0, {
      duration: 0.55,
      ease: FLIP_EASE,
      onComplete: () => {
        setIndex((i) => (dir === "next" ? i + 1 : i - 1));
        flipRef.current = null;
        setFlip(null);
      },
    });
  };

  const beginDrag = (e: React.PointerEvent, dir: Dir, leaf: LeafKey) => {
    if (flipRef.current) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    flipRef.current = { dir, leaf };
    setFlip({ dir, leaf });
    angle.set(dir === "next" ? 0 : -180);
    startXRef.current = e.clientX;
  };

  const onDragMove = (e: React.PointerEvent) => {
    if (!flipRef.current || startXRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    const { dir } = flipRef.current;
    const progress = dir === "next" ? clamp(-dx / DRAG_RANGE, 0, 1) : clamp(dx / DRAG_RANGE, 0, 1);
    angle.set(dir === "next" ? -180 * progress : -180 + 180 * progress);
  };

  const onDragRelease = () => {
    if (!flipRef.current) return;
    const { dir } = flipRef.current;
    const current = angle.get();
    const progress = dir === "next" ? current / -180 : (current + 180) / 180;
    const commit = progress > 0.4;
    const target = commit ? (dir === "next" ? -180 : 0) : dir === "next" ? 0 : -180;
    animate(angle, target, {
      duration: 0.32,
      ease: "easeOut",
      onComplete: () => {
        if (commit) {
          const { dir: d } = flipRef.current as NonNullable<FlipState>;
          setIndex((i) => (d === "next" ? i + 1 : i - 1));
        }
        flipRef.current = null;
        setFlip(null);
        startXRef.current = null;
      },
    });
  };

  const handleCoverDragEnd = (_e: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -60 || info.velocity.x < -400) setIndex(1);
  };

  if (!mounted) return null;

  // which leaf/content to reveal under the flipping overlay
  let leftTarget: React.ReactNode = null;
  let rightTarget: React.ReactNode = null;
  if (flip && index >= 1 && index <= 3) {
    if (flip.dir === "prev") {
      leftTarget = index === 2 ? staticContent[1].left : index === 3 ? staticContent[2].left : null;
    }
    if (flip.dir === "next") {
      rightTarget = index === 1 ? staticContent[2].right : index === 2 ? staticContent[3].right : null;
    }
  }

  const activeLeaf = flip ? leaves[flip.leaf] : null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[10040] flex items-center justify-center p-5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <motion.div
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Close passport"
            className="absolute top-5 right-5 md:top-7 md:right-7 w-10 h-10 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition-colors"
          >
            <FaTimes size={15} />
          </button>

          <motion.div
            className="relative"
            initial={{ opacity: 0, scale: 0.75, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 30 }}
            transition={{ type: "spring", stiffness: 230, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 md:gap-5">
              <button
                type="button"
                onClick={() => {
                  if (flip) return;
                  if (index === 1) setIndex(0);
                  else if (index === 2) triggerFlip("prev", "A");
                  else if (index === 3) triggerFlip("prev", "B");
                }}
                disabled={index === 0 || !!flip}
                aria-label="Previous page"
                className="shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white/80 disabled:opacity-15 disabled:pointer-events-none transition-all"
              >
                <FaChevronLeft size={12} />
              </button>

              <AnimatePresence mode="wait" initial={false}>
                {index === 0 ? (
                  <motion.div
                    key="cover"
                    className={`relative ${PAGE_SIZE}`}
                    style={{ perspective: 1800 }}
                    initial={{ opacity: 0, rotateY: 60 }}
                    animate={{ opacity: 1, rotateY: 0 }}
                    exit={{ opacity: 0, rotateY: -60 }}
                    transition={{ duration: 0.4, ease: FLIP_EASE }}
                  >
                    <motion.div
                      className="absolute inset-0 cursor-grab active:cursor-grabbing"
                      drag="x"
                      dragConstraints={{ left: 0, right: 0 }}
                      dragElastic={0.2}
                      onDragEnd={handleCoverDragEnd}
                      onClick={() => setIndex(1)}
                    >
                      <CoverFace />
                    </motion.div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="spread"
                    className="relative flex"
                    style={{ perspective: 2000 }}
                    initial={{ opacity: 0, rotateY: -60 }}
                    animate={{ opacity: 1, rotateY: 0 }}
                    exit={{ opacity: 0, rotateY: 60 }}
                    transition={{ duration: 0.4, ease: FLIP_EASE }}
                  >
                    {/* LEFT page */}
                    <div className={`relative ${PAGE_SIZE}`}>
                      <StackEdge side="left" />
                      {leftTarget ?? staticContent[index].left}
                      {index > 1 && (
                        <div
                          className="absolute inset-0 cursor-grab active:cursor-grabbing z-10"
                          onPointerDown={(e) => beginDrag(e, "prev", index === 2 ? "A" : "B")}
                          onPointerMove={onDragMove}
                          onPointerUp={onDragRelease}
                        />
                      )}
                    </div>

                    {/* spine crease */}
                    <div
                      aria-hidden="true"
                      className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-4 pointer-events-none z-40"
                      style={{
                        background:
                          "linear-gradient(to right, transparent, rgba(0,0,0,0.3), transparent)",
                      }}
                    />

                    {/* RIGHT page */}
                    <div className={`relative ${PAGE_SIZE}`}>
                      <StackEdge side="right" />
                      {rightTarget ?? staticContent[index].right}
                      {index < 3 && (
                        <div
                          className="absolute inset-0 cursor-grab active:cursor-grabbing z-10"
                          onPointerDown={(e) => beginDrag(e, "next", index === 1 ? "A" : "B")}
                          onPointerMove={onDragMove}
                          onPointerUp={onDragRelease}
                        />
                      )}

                      {flip && activeLeaf && (
                        <motion.div
                          className="absolute inset-0 z-20 pointer-events-none"
                          style={{ transformStyle: "preserve-3d", transformOrigin: "0% 50%", rotateY: angle }}
                        >
                          <div className="absolute inset-0" style={{ backfaceVisibility: "hidden" }}>
                            {activeLeaf.front}
                          </div>
                          <div
                            className="absolute inset-0"
                            style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                          >
                            {activeLeaf.back}
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => {
                  if (index === 0) setIndex(1);
                  else if (index === 1) triggerFlip("next", "A");
                  else if (index === 2) triggerFlip("next", "B");
                }}
                disabled={index === 3 || !!flip}
                aria-label="Next page"
                className="shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white/80 disabled:opacity-15 disabled:pointer-events-none transition-all"
              >
                <FaChevronRight size={12} />
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 mt-5">
              {[0, 1, 2, 3].map((i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (!flip) setIndex(i);
                  }}
                  aria-label={`Go to page ${i + 1}`}
                  className="transition-all duration-300 rounded-full h-1.5"
                  style={{
                    width: i === index ? 20 : 6,
                    backgroundColor: i === index ? "rgba(255,255,255,0.8)" : "rgba(255,255,255,0.2)",
                  }}
                />
              ))}
            </div>

            <p className="text-center text-[11px] mt-3" style={{ color: "rgba(255,255,255,0.35)" }}>
              {index === 0 ? "swipe or tap to open" : "drag a page to turn it"}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
