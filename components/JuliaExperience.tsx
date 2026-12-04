"use client";

import { AnimatePresence, MotionConfig, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { CalendarDays, ChevronDown, Mouse, Rotate3D } from "lucide-react";
import { useState } from "react";
import PerfumeScene from "./PerfumeScene";
import Preloader from "./Preloader";

const chapters = [
  { id: "parfum", name: "Le parfum", eyebrow: "Nouvelle eau de parfum" },
  { id: "flacon", name: "Le flacon", eyebrow: "La silhouette de Julia" },
  { id: "lancement", name: "Le lancement", eyebrow: "Le rendez-vous" },
] as const;

const calendarFile = "/lancement-julia.ics";

function Flower({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 42 42" className={className} aria-hidden="true" fill="none" stroke="currentColor">
      {[0, 45, 90, 135].map((angle) => (
        <ellipse key={angle} cx="21" cy="21" rx="5.2" ry="18.2" transform={`rotate(${angle} 21 21)`} strokeWidth="1.25" />
      ))}
      <circle cx="21" cy="21" r="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Header({ active }: { active: number }) {
  return (
    <header className="masthead">
      <a href="#parfum" aria-label="Julia Parfums, accueil" className="brand inline-flex items-center">
        <Flower className="brand-flower" />
        <span className="brand-type"><span>JULIA</span><small>PARFUMS</small></span>
      </a>
      <nav className="chapter-nav" aria-label="Navigation principale">
        {chapters.map((chapter, i) => (
          <a key={chapter.id} href={`#${chapter.id}`} aria-current={active === i ? "location" : undefined}>
            {chapter.name}
          </a>
        ))}
      </nav>
      <a className="reminder-link inline-flex items-center justify-center" href={calendarFile} download="Lancement Julia.ics">
        <CalendarDays size={15} strokeWidth={1.5} aria-hidden="true" />
        <span>Me rappeler</span>
      </a>
    </header>
  );
}

function ChapterCopy({ index }: { index: number }) {
  const { eyebrow } = chapters[index];
  return (
    <div className="copy-area">
      <AnimatePresence mode="wait" initial={false}>
        <motion.section
          className={`chapter-copy chapter-${index}`}
          aria-label={chapters[index].name}
          key={index}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -7 }}
          transition={{ duration: 0.26, ease: [0.19, 0.76, 0.3, 1] }}
        >
          <p className="eyebrow flex items-center"><span className="hairline" aria-hidden="true" />{eyebrow}</p>
          {index === 0 && (
            <>
              <h1 className="hero-title">Julia</h1>
              <p className="tagline">Le rouge <em>à fleur de peau.</em></p>
              <p className="description">À découvrir le <time dateTime="2027-02-04">4 février 2027</time>.</p>
              <a className="action" href="#flacon">
                Découvrir le flacon <Rotate3D size={18} strokeWidth={1.6} aria-hidden="true" />
              </a>
            </>
          )}
          {index === 1 && (
            <>
              <h2 className="chapter-title">Le <em>flacon.</em></h2>
              <p className="tagline">Le verre en mouvement.</p>
              <p className="description">Un bouchon taillé, un verre torsadé. Au fil de la rotation, la lumière dessine de nouveaux reflets rouges.</p>
              <a className="action" href="#lancement">Découvrir la sortie <CalendarDays size={16} strokeWidth={1.6} aria-hidden="true" /></a>
            </>
          )}
          {index === 2 && (
            <>
              <h2 className="chapter-title launch-title">4 <em>février.</em></h2>
              <p className="tagline">Julia se dévoile en <em>2027.</em></p>
              <p className="description">Gardez la date du lancement de Julia dans votre calendrier.</p>
              <a className="action" href={calendarFile} download="Lancement Julia.ics">Ajouter au calendrier <CalendarDays size={16} strokeWidth={1.6} aria-hidden="true" /></a>
            </>
          )}
        </motion.section>
      </AnimatePresence>
    </div>
  );
}

function Footer({ active }: { active: number }) {
  const last = active === chapters.length - 1;
  return (
    <footer className="experience-footer flex items-center justify-between">
      <a className="scroll-cue flex items-center" href={`#${chapters[last ? 0 : active + 1].id}`}>
        <span className="scroll-glyph"><Mouse size={19} strokeWidth={1.3} aria-hidden="true" /><ChevronDown size={10} strokeWidth={1.3} aria-hidden="true" /></span>
        <span>{last ? "Revoir le parfum" : "Défiler pour explorer"}</span>
      </a>
      <div className="chapter-progress flex items-center">
        <span aria-hidden="true">0{active + 1}</span>
        <nav className="progress-marks flex" aria-label="Chapitres de l’expérience">
          {chapters.map((chapter, i) => (
            <a key={chapter.id} href={`#${chapter.id}`} aria-label={`Chapitre ${i + 1}, ${chapter.name}`} aria-current={active === i ? "step" : undefined} />
          ))}
        </nav>
        <span className="chapter-total" aria-hidden="true">03</span>
      </div>
    </footer>
  );
}

export default function JuliaExperience() {
  const [chapter, setChapter] = useState(0);
  const { scrollYProgress } = useScroll();
  const reduce = useReducedMotion();
  const backgroundScale = useTransform(scrollYProgress, [0, 1], [1, 1.085]);
  const bottleTilt = useTransform(scrollYProgress, [0, 0.5, 1], [11, -5, 8]);
  useMotionValueEvent(scrollYProgress, "change", (p) => setChapter(Math.max(0, Math.min(2, Math.round(p * 2)))));

  return (
    <MotionConfig reducedMotion="user">
      <main className="journey">
        {chapters.map(({ id }) => <div key={id} id={id} className={`scroll-anchor anchor-${id}`} aria-hidden="true" />)}
        <div className="scene-frame">
          <motion.div className="satin" aria-hidden="true" style={{ scale: reduce ? 1 : backgroundScale }} />
          <Header active={chapter} />
          <motion.div className="bottle-stage" style={{ rotate: reduce ? 8 : bottleTilt }}>
            <PerfumeScene />
          </motion.div>
          <ChapterCopy index={chapter} />
          <a className="rotation-note" href={`#${chapters[(chapter + 1) % chapters.length].id}`} aria-label="Faire tourner le flacon jusqu’au chapitre suivant">
            <span className="rotation-leader" aria-hidden="true" />
            <span className="rotation-symbol" aria-hidden="true">
              <svg viewBox="0 0 64 48" fill="none">
                <path d="M12 15.5C6.5 18.1 3.2 21.3 3.2 24.9c0 6.7 12.9 12.1 28.8 12.1s28.8-5.4 28.8-12.1c0-3.6-3.4-6.8-8.9-9.4M8.2 15.7l4.8-.9-1.6 4.1" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span>360°</span>
            </span>
          </a>
          <Footer active={chapter} />
        </div>
      </main>
      <Preloader />
    </MotionConfig>
  );
}
