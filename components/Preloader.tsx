"use client";

import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";
import { DotLottieReact, setWasmUrl, type DotLottie } from "@lottiefiles/dotlottie-react";

const sparkle = JSON.stringify({
  v: "5.12.2", fr: 30, ip: 0, op: 32, w: 64, h: 64, assets: [],
  layers: [{
    ty: 4, ind: 1, ip: 0, op: 32, st: 0, sr: 1, nm: "Éclat",
    ks: {
      o: { a: 0, k: 100 }, a: { a: 0, k: [0, 0, 0] },
      p: { a: 0, k: [32, 32, 0] }, s: { a: 0, k: [100, 100, 100] },
      r: { a: 1, k: [
        { t: 0, s: [-65], e: [0], o: { x: [0.2], y: [0.85] }, i: { x: [0.3], y: [1] } },
        { t: 30, s: [0] },
      ] },
    },
    shapes: [
      { ty: "sh", ks: { a: 0, k: {
        v: [[0, -27], [20, 0], [0, 27], [-20, 0]],
        i: [[-1, 21], [-15, -1], [1, -21], [15, 1]],
        o: [[1, 21], [-15, 1], [-1, -21], [15, -1]], c: true,
      } } },
      { ty: "fl", c: { a: 0, k: [1, 0.94, 0.85, 1] }, o: { a: 0, k: 100 }, r: 1 },
    ],
  }],
});

export default function Preloader() {
  const [visible, setVisible] = useState(true);
  const [enablePlayer, setEnablePlayer] = useState(false);
  const [rendered, setRendered] = useState(false);

  const observePlayer = useCallback((player: DotLottie | null) => {
    if (!player) return;
    const firstRender = () => {
      if (!player.isLoaded) return;
      player.removeEventListener("render", firstRender);
      setRendered(true);
    };
    player.addEventListener("render", firstRender);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(false);
      return;
    }

    setWasmUrl("/animations/dotlottie-player.wasm");
    setEnablePlayer(true);
    const maximum = window.setTimeout(() => setVisible(false), 1450);
    return () => window.clearTimeout(maximum);
  }, []);

  useEffect(() => {
    if (!rendered || !visible) return;
    let active = true;
    const poster = document.querySelector<HTMLImageElement>("[data-perfume-poster]");
    const ready = Promise.allSettled([document.fonts.ready, poster?.decode?.()]);
    const finish = () => { if (active) setVisible(false); };
    const minimum = window.setTimeout(() => { void ready.then(finish); }, 640);

    return () => {
      active = false;
      window.clearTimeout(minimum);
    };
  }, [rendered, visible]);

  return (
    <>
      <style>{`
        .julia-preloader {
          position: fixed; inset: 0; z-index: 100; display: grid; place-items: center;
          pointer-events: none; color: #fff0da;
          background: radial-gradient(ellipse at 60% 48%, rgb(120 8 20 / 80%), rgb(59 2 11 / 96%));
          animation: julia-preloader-hide 0s 2.6s forwards;
        }
        .julia-preloader-mark { display: grid; justify-items: center; }
        .julia-preloader-star { width: 30px; height: 30px; position: relative; }
        .julia-preloader-star > * { position: absolute; inset: 0; width: 100%; height: 100%; }
        .julia-preloader-star[data-ready] > svg { visibility: hidden; }
        .julia-preloader-name {
          margin: 0.08em 0 0.18em; font: italic 400 clamp(70px, 9vw, 112px)/1 "Instrument Serif", Georgia, serif;
          letter-spacing: -0.085em; padding-right: 0.1em;
        }
        .julia-preloader-track { width: 56px; height: 1px; background: rgb(255 240 218 / 25%); }
        .julia-preloader-fill { height: 100%; background: currentColor; transform-origin: left; }
        @keyframes julia-preloader-hide { to { visibility: hidden; } }
        @media (prefers-reduced-motion: reduce) { .julia-preloader { display: none; } }
      `}</style>
      <AnimatePresence>
        {visible && (
          <motion.div
            className="julia-preloader"
            aria-hidden="true"
            initial={false}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.4, 0, 0.25, 1] }}
          >
            <div className="julia-preloader-mark">
              <div className="julia-preloader-star" data-ready={rendered || undefined}>
                {enablePlayer && <DotLottieReact data={sparkle} autoplay dotLottieRefCallback={observePlayer} />}
                <svg viewBox="0 0 64 64" fill="currentColor">
                  <path d="M32 5C33 26 37 31 52 32C37 33 33 38 32 59C31 38 27 33 12 32C27 31 31 26 32 5Z" />
                </svg>
              </div>
              <span className="julia-preloader-name">Julia</span>
              <div className="julia-preloader-track">
                <motion.div
                  className="julia-preloader-fill"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.7, ease: [0.3, 0, 0.3, 1] }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
