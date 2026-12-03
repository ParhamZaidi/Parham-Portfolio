"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import AnimatedBackground from "@/components/AnimatedBackground";

const STORAGE_KEY = "intro-gate-seen";

type Phase = "play" | "won" | "reveal" | "exit";
type Mark = "X" | "O" | null;

// Center cell (index 4) is the only empty one — filling it completes the
// 0-4-8 diagonal without any other line already being (or becoming) a win.
const BOARD: Mark[] = ["X", "O", "O", "X", null, "O", "O", "X", "X"];
const LIVE_CELL = 4;
const CELL_ROTATE = [-4, 3, -2, 2, 0, -3, 4, -2, 3];

const X_COLOR = "#8b5cf6";
const O_COLOR = "#3b82f6";
const GOLD = "#FACC15";

const PRICES = [
  "One (1) genuine smile 😄",
  "Your full attention for the next 3 minutes",
  "A coffee ☕ — I'm buying, you owe me one back",
  "Absolutely nothing. You already beat the house.",
  "One referral, if you're feeling generous",
  "A good first impression — try not to blink",
];

export default function IntroGate() {
  const [show, setShow] = useState(true);
  const [phase, setPhase] = useState<Phase>("play");
  const [cells, setCells] = useState<Mark[]>(BOARD);

  const price = useMemo(() => PRICES[Math.floor(Math.random() * PRICES.length)], []);

  useEffect(() => {
    if (sessionStorage.getItem(STORAGE_KEY)) {
      setShow(false);
      return;
    }
    sessionStorage.setItem(STORAGE_KEY, "1");
  }, []);

  useEffect(() => {
    if (phase !== "reveal") return;
    const t = setTimeout(() => finish(), 4200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  useEffect(() => {
    if (!show) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [show]);

  const finish = () => {
    setPhase("exit");
    setTimeout(() => setShow(false), 500);
  };

  const handleWin = () => {
    if (phase !== "play") return;
    const next = [...cells];
    next[LIVE_CELL] = "X";
    setCells(next);
    setPhase("won");
    setTimeout(() => setPhase("reveal"), 900);
  };

  const showWinLine = phase === "won" || phase === "reveal" || phase === "exit";
  const inGame = phase === "play" || phase === "won";

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-[99999] flex items-center justify-center overflow-hidden"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <AnimatedBackground />

          {phase !== "reveal" && phase !== "exit" && (
            <button
              type="button"
              onClick={finish}
              className="absolute bottom-6 right-6 sm:bottom-8 sm:right-8 z-20 text-xs sm:text-sm tracking-wide text-fg/35 hover:text-fg/70 transition-colors"
            >
              Skip →
            </button>
          )}

          <div className="relative z-10 flex w-full flex-col items-center gap-7 px-6 text-center">
            <AnimatePresence mode="wait">
              {inGame ? (
                <motion.div
                  key="game"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.4, ease: "easeInOut" }}
                  className="flex flex-col items-center gap-7"
                >
                  <div className="flex flex-col items-center gap-4">
                    <span className="inline-flex items-center gap-2 rounded-full border border-fg/15 bg-fg/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.15em] text-fg/55">
                      wait — one thing first
                    </span>
                    <h1 className="font-display text-3xl sm:text-4xl font-semibold leading-tight text-fg max-w-sm">
                      Every good portfolio
                      <br />
                      has a price.
                    </h1>
                    <p className="text-sm sm:text-base text-fg/55 max-w-[320px]">
                      Real talk: you&apos;ve basically already won. That glowing
                      square is the only move left — tap it to finish the game.
                    </p>
                  </div>

                  <div className="relative grid grid-cols-3 gap-2.5 sm:gap-3">
                    {cells.map((mark, i) => {
                      const isLive = i === LIVE_CELL;
                      return (
                        <button
                          key={i}
                          type="button"
                          disabled={!isLive || phase !== "play"}
                          onClick={isLive ? handleWin : undefined}
                          aria-label={isLive ? "Tap to make your winning move" : undefined}
                          className={`relative flex items-center justify-center w-[72px] h-[72px] sm:w-24 sm:h-24 rounded-xl border bg-surface-card border-surface-border ${
                            isLive && phase === "play" ? "cursor-pointer" : "cursor-default"
                          }`}
                        >
                          {isLive && phase === "play" && (
                            <motion.span
                              className="absolute inset-2 rounded-lg border-2 border-dashed"
                              style={{ borderColor: GOLD }}
                              animate={{ opacity: [0.35, 0.9, 0.35], scale: [0.94, 1, 0.94] }}
                              transition={{ duration: 1.3, repeat: Infinity, ease: "easeInOut" }}
                            />
                          )}
                          {mark === "X" && (
                            <motion.span
                              initial={isLive ? { scale: 0 } : false}
                              animate={{ scale: 1, rotate: CELL_ROTATE[i] }}
                              transition={{ type: "spring", stiffness: 320, damping: 14 }}
                              className="font-display text-3xl sm:text-4xl font-bold select-none"
                              style={{ color: X_COLOR }}
                            >
                              ✕
                            </motion.span>
                          )}
                          {mark === "O" && (
                            <span
                              className="font-display text-3xl sm:text-4xl font-bold select-none"
                              style={{ color: O_COLOR, transform: `rotate(${CELL_ROTATE[i]}deg)`, display: "inline-block" }}
                            >
                              ◯
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {showWinLine && (
                      <motion.div
                        className="absolute left-0 top-0 h-[3px] rounded-full"
                        style={{ background: GOLD, transformOrigin: "0 0", rotate: 45, width: "141.4%" }}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                      />
                    )}
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="reveal"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.4, ease: "easeInOut" }}
                  className="flex flex-col items-center gap-6"
                >
                  <span className="inline-flex items-center gap-2 rounded-full border border-fg/15 bg-fg/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.15em] text-fg/55">
                    called it 😏
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold leading-tight text-fg max-w-sm">
                    The price of this portfolio is—
                  </h1>
                  <p
                    className="max-w-sm text-2xl sm:text-3xl leading-snug"
                    style={{ color: GOLD, fontFamily: "'Caveat', cursive" }}
                  >
                    {price}
                  </p>
                  <p className="text-sm sm:text-base text-fg/55 max-w-[300px]">
                    That&apos;s the whole bill — no catch, no newsletter. Go take a
                    look around.
                  </p>
                  <button
                    type="button"
                    onClick={finish}
                    className="rounded-full px-7 py-3 bg-fg/[0.08] border border-fg/15 hover:bg-fg/[0.14] transition-all text-sm font-medium tracking-wide text-fg"
                  >
                    Enter the portfolio →
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
