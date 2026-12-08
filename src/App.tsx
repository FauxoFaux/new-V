import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Menu, X, ArrowUpRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  PeekPhotosRow,
} from './components/PeekPhotos';
import { HoverMaskCutout } from './components/HoverMaskCutout';
import { TvCurvedMedia } from './components/TvCurvedMedia';
import { ThreeDCarouselCard, flushCarouselCards } from './components/ThreeDCarouselCard';
import { ContactCard3D } from './components/ContactCard3D';
import { LogoLoadingScreen } from './components/LogoLoadingScreen';

const loadPlayScreen = () => import('./components/PlayScreen');

const PlayScreen = React.lazy(() =>
  loadPlayScreen().then((m) => ({ default: m.PlayScreen }))
);

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

const CASE_STUDY_PREFETCH_MEDIA: Record<string, string> = {
  youtopia: '/Home/Y_WC.webp',
  justickets: '/JT/J_Hero.webp',
  revlr: '/REVLR/R_Hero.avif',
  myblockcounts: '/MBC/MB_Hero.webp',
  soal: '/SOAL/S_Hero.webp',
};

let caseStudyHtmlPrefetched = false;
const prefetchedCaseAssets = new Set<string>();

function shouldSkipInitialIntro(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.replace('#', '');
  if (hash === 'play') return true;
  const navEntry = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
  const isReload = navEntry?.type === 'reload';
  if (isReload) return false;
  const fromCaseStudy = document.referrer.includes('case-study.html');
  return fromCaseStudy && Boolean(hash);
}

export default function App() {
  const shouldReduceMotion = useReducedMotion();
  const [skipInitialIntro] = useState(shouldSkipInitialIntro);
  const [showLoader, setShowLoader] = useState(!skipInitialIntro);
  const [homeLandingStarted, setHomeLandingStarted] = useState(skipInitialIntro);
  const [logoLanded, setLogoLanded] = useState(skipInitialIntro);
  const [fontsReady, setFontsReady] = useState(false);
  const navLogoRef = useRef<SVGSVGElement>(null);

  const handleLandingStart = useCallback(() => {
    setHomeLandingStarted(true);
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setLogoLanded(true);
    setShowLoader(false);
  }, []);

  const prefetchPlay = useCallback(() => {
    loadPlayScreen()
      .then((m) => {
        m.prefetchPlayHeroMedia();
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!logoLanded) return;
    let cancelled = false;
    const run = () => {
      if (!cancelled) prefetchPlay();
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(run, { timeout: 1500 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(id);
      };
    }
    const timer = window.setTimeout(run, 800);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [logoLanded, prefetchPlay]);

  const prefetchCaseStudy = useCallback((projectId: string) => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;

    if (!caseStudyHtmlPrefetched && typeof document !== 'undefined') {
      caseStudyHtmlPrefetched = true;
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = '/case-study.html';
      document.head.appendChild(link);
    }

    const heroMedia = CASE_STUDY_PREFETCH_MEDIA[projectId];
    if (heroMedia && !prefetchedCaseAssets.has(heroMedia)) {
      prefetchedCaseAssets.add(heroMedia);
      const img = new Image();
      img.decoding = 'async';
      img.src = heroMedia;
    }
  }, []);

  useEffect(() => {
    let active = true;
    const fallbackTimer = window.setTimeout(() => {
      if (active) setFontsReady(true);
    }, 50);

    if (document.fonts && typeof document.fonts.load === 'function') {
      if (document.fonts.check('1em "Ugly Dave"')) {
        setFontsReady(true);
        window.clearTimeout(fallbackTimer);
        return;
      }
      document.fonts
        .load('1em "Ugly Dave"')
        .then(() => {
          if (active) setFontsReady(true);
        })
        .catch(() => {
          if (active) setFontsReady(true);
        });
    } else {
      setFontsReady(true);
    }

    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  const [currentScreen, setCurrentScreen] = useState<'home' | 'play'>(() =>
    typeof window !== 'undefined' && window.location.hash.replace('#', '') === 'play'
      ? 'play'
      : 'home'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('');

  const horizontalScrollRef = useRef<HTMLDivElement>(null);
  const cursorPillRef = useRef<HTMLDivElement>(null);
  const cursorLabelRef = useRef<HTMLSpanElement>(null);

  const handleCardMouseEnter = useCallback((e: React.MouseEvent<HTMLElement>, label = 'View Case Study') => {
    const pill = cursorPillRef.current;
    if (pill) {
      pill.style.transform = `translate3d(${e.clientX + 14}px, ${e.clientY - 12}px, 0)`;
      pill.style.opacity = '1';
    }
    if (cursorLabelRef.current && cursorLabelRef.current.textContent !== label) {
      cursorLabelRef.current.textContent = label;
    }
  }, []);

  const handleCardMouseMove = useCallback((e: React.MouseEvent<HTMLElement>, label = 'View Case Study') => {
    const pill = cursorPillRef.current;
    if (pill) {
      pill.style.transform = `translate3d(${e.clientX + 14}px, ${e.clientY - 12}px, 0)`;
      if (pill.style.opacity !== '1') {
        pill.style.opacity = '1';
      }
    }
    if (cursorLabelRef.current && cursorLabelRef.current.textContent !== label) {
      cursorLabelRef.current.textContent = label;
    }
  }, []);

  const handleCardMouseLeave = useCallback(() => {
    if (cursorPillRef.current) {
      cursorPillRef.current.style.opacity = '0';
    }
  }, []);

  const handleCardClick = (e: React.MouseEvent, projectId: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const targetUrl = `/case-study.html?project=${projectId}`;
    try {
      window.location.assign(targetUrl);
    } catch {
      window.location.href = targetUrl;
    }
  };

  // Close mobile menu on desktop resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Close mobile hamburger menu when clicking/tapping outside
  useEffect(() => {
    if (!mobileMenuOpen) return;

    const handleOutsideClick = (event: MouseEvent | TouchEvent) => {
      const header = document.getElementById('main-navigation-header');
      if (header && !header.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchend', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchend', handleOutsideClick);
    };
  }, [mobileMenuOpen]);

  // Smooth inertial horizontal mouse wheel and keyboard listener on desktop (>= 1024px)
  useEffect(() => {
    if (currentScreen === 'play') return;

    let targetScrollLeft: number | null = null;
    let wheelRaf = 0;
    let lastTime = 0;

    const stepScroll = (now: number) => {
      const container = horizontalScrollRef.current;
      if (!container || targetScrollLeft === null) {
        wheelRaf = 0;
        return;
      }
      const dt = lastTime ? Math.min((now - lastTime) * 0.001, 0.05) : 1 / 60;
      lastTime = now;

      const diff = targetScrollLeft - container.scrollLeft;
      if (Math.abs(diff) < 1) {
        container.scrollLeft = targetScrollLeft;
        targetScrollLeft = null;
        wheelRaf = 0;
        flushCarouselCards();
        return;
      }
      const alpha = 1 - Math.exp(-22 * dt);
      container.scrollLeft += diff * alpha;
      flushCarouselCards();
      wheelRaf = requestAnimationFrame(stepScroll);
    };

    const cancelSmoothWheel = () => {
      targetScrollLeft = null;
      lastTime = 0;
      if (wheelRaf) {
        cancelAnimationFrame(wheelRaf);
        wheelRaf = 0;
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (window.innerWidth < 1024) return;
      const container = horizontalScrollRef.current;
      if (!container || mobileMenuOpen) return;

      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        const maxScroll = container.scrollWidth - container.clientWidth;
        const delta = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 240 : e.deltaY;

        // Trackpad emits fine, continuous pixel events -> apply 1:1 with zero inertia lag
        if (e.deltaMode === 0 && Math.abs(delta) < 42) {
          cancelSmoothWheel();
          container.scrollLeft = Math.max(0, Math.min(maxScroll, container.scrollLeft + delta));
          flushCarouselCards();
          return;
        }

        // Discrete mouse wheel notches -> frame-rate independent eased horizontal glide
        const base = targetScrollLeft ?? container.scrollLeft;
        targetScrollLeft = Math.max(0, Math.min(maxScroll, base + delta));
        if (!wheelRaf) {
          lastTime = 0;
          wheelRaf = requestAnimationFrame(stepScroll);
        }
      } else if (Math.abs(e.deltaX) > 0) {
        cancelSmoothWheel();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (window.innerWidth < 1024) return;
      const container = horizontalScrollRef.current;
      if (!container) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        cancelSmoothWheel();
        container.scrollBy({ left: 400, behavior: 'smooth' });
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        cancelSmoothWheel();
        container.scrollBy({ left: -400, behavior: 'smooth' });
      }
    };

    const container = horizontalScrollRef.current;
    container?.addEventListener('pointerdown', cancelSmoothWheel, { passive: true });
    window.addEventListener('wheel', handleWheel, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelSmoothWheel();
      container?.removeEventListener('pointerdown', cancelSmoothWheel);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [currentScreen, mobileMenuOpen]);

  // Active section scroll observer with cached geometry (zero per-frame layout reads)
  useEffect(() => {
    if (currentScreen === 'play') return;
    const sectionIds = ['work', 'things-i-built', 'mentorship', 'about', 'contact'] as const;
    let ticking = false;
    let cachedMetrics: { id: string; start: number; end: number }[] = [];
    let cachedIsDesktop = window.innerWidth >= 1024;

    const measureSections = () => {
      cachedIsDesktop = window.innerWidth >= 1024;
      cachedMetrics = [];
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const start = cachedIsDesktop ? el.offsetLeft : el.offsetTop;
        const size = cachedIsDesktop ? el.offsetWidth : el.offsetHeight;
        cachedMetrics.push({ id, start, end: start + size });
      }
    };

    const updateActiveTab = () => {
      ticking = false;
      const container = horizontalScrollRef.current;
      const pos = cachedIsDesktop && container ? container.scrollLeft + 350 : window.scrollY + 280;
      let current = '';
      for (let i = 0; i < cachedMetrics.length; i++) {
        const m = cachedMetrics[i];
        if (pos >= m.start && pos < m.end) {
          current = m.id === 'things-i-built' ? '' : m.id;
        }
      }
      setActiveTab((prev) => (prev === current ? prev : current));
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateActiveTab);
      }
    };

    const handleResize = () => {
      measureSections();
      handleScroll();
    };

    measureSections();
    const container = horizontalScrollRef.current;
    container?.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    updateActiveTab();

    return () => {
      container?.removeEventListener('scroll', handleScroll);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [currentScreen]);

  // Hash Navigation Handler
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const navEntry = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
    const isReload = navEntry?.type === 'reload';
    const fromCaseStudy = document.referrer.includes('case-study.html');

    const handleHashNav = (isInitialMount = false) => {
      const hash = window.location.hash.replace('#', '');

      if (isInitialMount && (!fromCaseStudy || isReload)) {
        if (hash === 'play') {
          setCurrentScreen('play');
          setActiveTab('play');
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
          return;
        }
        if (hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        const container = horizontalScrollRef.current;
        if (container && window.innerWidth >= 1024) {
          container.scrollTo(0, 0);
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }
        return;
      }

      if (hash === 'resume') {
        window.open('https://drive.google.com/file/d/13OiD092iR2xWuALZzK1gx2DcoSyUmW_e/view', '_blank', 'noopener,noreferrer');
      } else if (hash === 'play') {
        setCurrentScreen('play');
        setActiveTab('play');
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      } else if (hash) {
        setCurrentScreen('home');
        const mappedTab = (hash === 'things-i-built') ? 'projects' : (hash === 'contact') ? 'contact' : hash;
        setActiveTab(mappedTab);
        setTimeout(() => {
          const target = document.getElementById(hash);
          const container = horizontalScrollRef.current;
          const isDesktop = window.innerWidth >= 1024;
          if (target) {
            if (isDesktop && container) {
              container.scrollTo({ left: target.offsetLeft, behavior: 'smooth' });
            } else {
              target.scrollIntoView({ behavior: 'smooth' });
            }
          }
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }, 100);
      } else if (isInitialMount) {
        setCurrentScreen('home');
        const container = horizontalScrollRef.current;
        if (container && window.innerWidth >= 1024) {
          container.scrollTo(0, 0);
        } else {
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        }
      }
    };

    handleHashNav(true);
    const onHashChange = () => handleHashNav(false);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavClick = (tab: string, e: React.MouseEvent) => {
    if (tab === 'resume') {
      return;
    }
    e.preventDefault();

    if (tab === 'play') {
      setCurrentScreen('play');
      setActiveTab('play');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      window.history.pushState(null, '', '#play');
      return;
    }

    if (currentScreen === 'play') {
      setCurrentScreen('home');
    }

    setActiveTab(tab);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }

    const container = horizontalScrollRef.current;
    const isDesktop = window.innerWidth >= 1024;

    if (tab === 'top' || tab === '') {
      if (isDesktop && container) {
        container.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const targetId = (tab === 'projects' || tab === 'things-i-built')
      ? 'things-i-built'
      : tab;

    const target = document.getElementById(targetId);
    if (target) {
      if (isDesktop && container) {
        container.scrollTo({ left: target.offsetLeft, behavior: 'smooth' });
      } else {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  const handleMobileNavClick = (tab: string, e: React.MouseEvent) => {
    setMobileMenuOpen(false);
    handleNavClick(tab, e);
  };

  if (currentScreen === 'play') {
    return (
      <React.Suspense fallback={<div className="w-full min-h-screen bg-[#F6F6F7]" />}>
        <PlayScreen
          onBack={() => {
            setShowLoader(false);
            setHomeLandingStarted(true);
            setLogoLanded(true);
            setCurrentScreen('home');
            setActiveTab('');
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            if (window.location.hash === '#play') {
              window.history.pushState('', document.title, window.location.pathname);
            }
          }}
        />
      </React.Suspense>
    );
  }

  return (
    <div className="w-full h-full min-h-screen bg-[#F6F6F7] text-[#1D1D1F] selection:bg-[#0071E3] selection:text-white flex flex-col font-sans lg:overflow-hidden">
      {showLoader && (
        <LogoLoadingScreen
          mode="intro"
          fontsReady={fontsReady}
          targetLogoRef={navLogoRef}
          onLandingStart={handleLandingStart}
          onComplete={handleLoaderComplete}
        />
      )}

      {/* Navigation Header - Solid #F6F6F7 background */}
      <header
        id="main-navigation-header"
        className={`fixed top-0 left-0 right-0 z-50 w-full px-5 sm:px-8 md:px-12 lg:px-16 py-4 transition-colors bg-[#F6F6F7] border-b border-black/[0.08] lg:bg-[#F6F6F7] lg:border-transparent pointer-events-auto lg:pointer-events-none ${
          mobileMenuOpen ? 'bg-[#F6F6F7] border-b border-black/[0.08]' : ''
        }`}
      >
        <nav className="mx-auto max-w-[1340px] w-full flex items-center justify-between pointer-events-auto">
          {/* Logo */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('');
              setMobileMenuOpen(false);
              const container = horizontalScrollRef.current;
              if (window.innerWidth >= 1024 && container) {
                container.scrollTo({ left: 0, behavior: 'smooth' });
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
              if (window.location.hash) {
                window.history.pushState('', document.title, window.location.pathname + window.location.search);
              }
            }}
            className="flex items-center text-[#1D1D1F] hover:text-black transition-colors shrink-0"
            aria-label="Home"
          >
            <svg
              ref={navLogoRef}
              viewBox="0 0 1562 1627"
              fill="none"
              stroke="currentColor"
              className={`h-7 w-auto shrink-0 ${
                logoLanded || shouldReduceMotion ? 'opacity-100' : 'opacity-0'
              }`}
              aria-hidden="true"
            >
              <path
                d="M750.96 943.507L1237.42 1327.32L1032.02 1559.19L77.7012 771.093L732.33 46.8096L1124.09 46.8086L713.221 519.729"
                strokeWidth="134.7"
                strokeMiterlimit="10"
              />
              <path
                d="M732.33 46.8089L1124.09 46.8079C1125.05 46.5059 1180.99 43.4059 1189.94 43.7979C1282.57 47.8479 1445.55 86.7719 1495.31 299.955C1565.49 600.662 1309.7 741.189 1309.7 741.189C1309.7 741.189 1247.5 766.919 1187.72 770.91C1127.94 774.901 77.7012 771.092 77.7012 771.092"
                strokeWidth="104.7"
                strokeMiterlimit="10"
              />
            </svg>
          </a>

          {/* Desktop Navigation Items: WORK, ABOUT, PLAY, RESUME, CONTACT */}
          <motion.a
            href="#work"
            onClick={(e) => handleNavClick('work', e)}
            initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
            animate={homeLandingStarted || shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.55, delay: 0.16, ease: EASE_EDITORIAL }}
            className={`hidden lg:inline-flex items-center font-caps text-[12px] tracking-[0.09em] transition-colors whitespace-nowrap ${activeTab === 'work' ? 'text-black font-bold' : 'text-[#1D1D1F]/70 hover:text-black font-semibold'}`}
          >
            WORK
          </motion.a>

          <motion.a
            href="#about"
            onClick={(e) => handleNavClick('about', e)}
            initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
            animate={homeLandingStarted || shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.55, delay: 0.21, ease: EASE_EDITORIAL }}
            className={`hidden lg:inline-flex items-center font-caps text-[12px] tracking-[0.09em] transition-colors whitespace-nowrap ${activeTab === 'about' ? 'text-black font-bold' : 'text-[#1D1D1F]/70 hover:text-black font-semibold'}`}
          >
            ABOUT
          </motion.a>

          {/* PLAY (Opens separate Instagram-style screen) */}
          <motion.a
            href="#play"
            onClick={(e) => handleNavClick('play', e)}
            onMouseEnter={prefetchPlay}
            onFocus={prefetchPlay}
            onTouchStart={prefetchPlay}
            initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
            animate={homeLandingStarted || shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.55, delay: 0.26, ease: EASE_EDITORIAL }}
            className={`hidden lg:inline-flex items-center font-caps text-[12px] tracking-[0.09em] transition-colors whitespace-nowrap ${currentScreen === 'play' || activeTab === 'play' ? 'text-black font-bold' : 'text-[#1D1D1F]/70 hover:text-black font-semibold'}`}
          >
            PLAY
          </motion.a>

          <motion.a
            href="https://drive.google.com/file/d/13OiD092iR2xWuALZzK1gx2DcoSyUmW_e/view"
            target="_blank"
            rel="noopener noreferrer"
            initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
            animate={homeLandingStarted || shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.55, delay: 0.31, ease: EASE_EDITORIAL }}
            className="hidden lg:inline-flex items-center font-caps text-[12px] tracking-[0.09em] text-[#1D1D1F]/70 hover:text-black transition-colors whitespace-nowrap font-semibold"
          >
            RESUME
          </motion.a>

          <motion.a
            href="#contact"
            onClick={(e) => handleNavClick('contact', e)}
            initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
            animate={homeLandingStarted || shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.55, delay: 0.36, ease: EASE_EDITORIAL }}
            className={`hidden lg:inline-flex items-center font-caps text-[12px] tracking-[0.09em] transition-colors whitespace-nowrap ${activeTab === 'contact' ? 'text-black font-bold' : 'text-[#1D1D1F]/70 hover:text-black font-semibold'}`}
          >
            CONTACT
          </motion.a>

          {/* Mobile & Tablet Hamburger Button */}
          <motion.button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
            animate={homeLandingStarted || shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.55, delay: 0.16, ease: EASE_EDITORIAL }}
            className="lg:hidden p-2 text-black bg-transparent hover:text-[#444444] transition-colors rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-black/20 cursor-pointer"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </motion.button>
        </nav>

        {/* Mobile Navigation Dropdown Drawer - Covers half of screen, not a modal */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed top-[57px] sm:top-[65px] left-0 right-0 w-full h-[50vh] min-h-[300px] max-h-[460px] bg-[#F6F6F7] border-b border-black/15 px-6 sm:px-10 py-6 flex flex-col justify-between overflow-y-auto z-50 animate-in slide-in-from-top-3 fade-in duration-200 pointer-events-auto">
            <div className="space-y-1.5">
              <a
                href="#work"
                onClick={(e) => handleMobileNavClick('work', e)}
                className={`block px-3 py-2.5 rounded-lg font-caps text-[13px] tracking-[0.1em] transition-colors ${activeTab === 'work' ? 'text-black font-bold' : 'text-[#6E6E73] hover:text-black font-semibold'}`}
              >
                WORK
              </a>
              <a
                href="#about"
                onClick={(e) => handleMobileNavClick('about', e)}
                className={`block px-3 py-2.5 rounded-lg font-caps text-[13px] tracking-[0.1em] transition-colors ${activeTab === 'about' ? 'text-black font-bold' : 'text-[#6E6E73] hover:text-black font-semibold'}`}
              >
                ABOUT
              </a>
              {/* PLAY (Opens separate Instagram-style screen) */}
              <a
                href="#play"
                onClick={(e) => handleMobileNavClick('play', e)}
                onMouseEnter={prefetchPlay}
                onFocus={prefetchPlay}
                onTouchStart={prefetchPlay}
                className={`block px-3 py-2.5 rounded-lg font-caps text-[13px] tracking-[0.1em] transition-colors ${currentScreen === 'play' || activeTab === 'play' ? 'text-black font-bold' : 'text-[#6E6E73] hover:text-black font-semibold'}`}
              >
                PLAY
              </a>
              <a
                href="https://drive.google.com/file/d/13OiD092iR2xWuALZzK1gx2DcoSyUmW_e/view"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2.5 rounded-lg font-caps text-[13px] tracking-[0.1em] text-[#6E6E73] hover:text-black transition-colors font-semibold"
              >
                <span>RESUME</span>
                <ArrowUpRight size={15} className="text-black shrink-0 stroke-[2.5]" aria-hidden="true" />
              </a>
              <a
                href="#contact"
                onClick={(e) => handleMobileNavClick('contact', e)}
                className={`block px-3 py-2.5 rounded-lg font-caps text-[13px] tracking-[0.1em] transition-colors ${activeTab === 'contact' ? 'text-black font-bold' : 'text-[#6E6E73] hover:text-black font-semibold'}`}
              >
                CONTACT
              </a>
            </div>

            <div className="pt-4 border-t border-black/[0.08] flex items-center justify-between text-[#86868B] font-caps text-[11px] tracking-[0.12em]">
              <span>KAY RAVICHANDRAN</span>
              <a href="mailto:itskeerthanaravichandran@gmail.com" className="hover:text-black transition-colors font-medium">GET IN TOUCH</a>
            </div>
          </div>
        )}
      </header>

      {/* Outside click area & subtle darkened background overlay when mobile menu is opened */}
      {mobileMenuOpen && (
        <div
          id="mobile-menu-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed top-[57px] sm:top-[65px] inset-x-0 bottom-0 bg-black/20 z-40 lg:hidden cursor-pointer"
          aria-hidden="true"
        />
      )}

      {/* MAIN CONTENT CANVAS: Horizontal scroll for web/desktop, vertical scroll for tablet/mobile */}
      <div
        id="main-horizontal-container"
        ref={horizontalScrollRef}
        className="horizontal-scroll-container w-full h-full lg:h-screen lg:overflow-x-auto lg:overflow-y-hidden overflow-y-auto lg:flex lg:flex-row flex-col select-text"
      >
        {/* HERO SECTION: Fills 100vw on desktop */}
        <section 
          id="top" 
          className="relative w-full lg:w-screen lg:min-w-[100vw] h-auto lg:h-screen flex flex-col justify-between pt-24 sm:pt-28 md:pt-32 lg:pt-20 pb-6 sm:pb-8 md:pb-12 lg:pb-0 px-6 sm:px-10 lg:px-20 xl:px-24 shrink-0"
        >
          <motion.div
            initial={shouldReduceMotion || skipInitialIntro ? false : { scale: 1.03 }}
            animate={homeLandingStarted || shouldReduceMotion ? { scale: 1 } : { scale: 1.03 }}
            transition={{ duration: 0.65, delay: 0.08, ease: EASE_EDITORIAL }}
            className="flex-1 flex flex-col md:flex-row md:items-end justify-between gap-6 md:gap-10 lg:gap-16 w-full max-w-[1340px] mx-auto lg:mx-0 origin-center"
          >
            {/* Typographic Headline */}
            <div className="relative z-20 pointer-events-none max-w-[580px] lg:max-w-[640px] pt-12 sm:pt-14 md:pt-0 pb-4 md:pb-10 lg:pb-16 flex flex-col justify-end">
              {/* 1. Hi, I'm Kay */}
              <h1 className="font-ugly-dave text-[52px] sm:text-[70px] md:text-[82px] lg:text-[90px] xl:text-[100px] font-normal leading-[0.96] text-black tracking-[0.015em] overflow-hidden pt-2 -mt-2 pb-3 -mb-3 px-2 -mx-2">
                <motion.span
                  className="inline-block transform -rotate-1 origin-left will-change-transform"
                  initial={
                    shouldReduceMotion || skipInitialIntro
                      ? false
                      : { opacity: 0, y: 36, rotate: -1 }
                  }
                  animate={
                    homeLandingStarted || shouldReduceMotion
                      ? { opacity: 1, y: 0, rotate: -1 }
                      : { opacity: 0, y: 36, rotate: -1 }
                  }
                  transition={{ duration: 0.52, delay: 0.1, ease: EASE_EDITORIAL }}
                >
                  Hi, I'm Kay
                </motion.span>
              </h1>

              {/* 2. Ambiguous problems quote */}
              <div className="overflow-hidden">
                <motion.div
                  initial={
                    shouldReduceMotion || skipInitialIntro
                      ? false
                      : { opacity: 0, y: 28 }
                  }
                  animate={
                    homeLandingStarted || shouldReduceMotion
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 28 }
                  }
                  transition={{ duration: 0.52, delay: 0.38, ease: EASE_EDITORIAL }}
                  className="mt-6 sm:mt-8 text-[18px] sm:text-[21px] md:text-[22px] lg:text-[24px] font-sans-display leading-[1.45] text-[#222222] font-medium max-w-[560px] will-change-transform"
                >
                  <p>
                    I love turning{' '}
                    <span className="text-black font-extrabold">
                      ambiguous problems
                    </span>{' '}
                    into products people can{' '}
                    <span className="text-black font-extrabold">
                      actually use.
                    </span>
                  </p>
                </motion.div>
              </div>

              {/* 3. Product · Research · Visuals · Code placed below */}
              <div className="overflow-hidden">
                <motion.p
                  initial={
                    shouldReduceMotion || skipInitialIntro
                      ? false
                      : { opacity: 0, y: 20 }
                  }
                  animate={
                    homeLandingStarted || shouldReduceMotion
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 20 }
                  }
                  transition={{ duration: 0.48, delay: 0.66, ease: EASE_EDITORIAL }}
                  className="mt-6 sm:mt-8 font-caps text-[11px] sm:text-[12px] tracking-[0.14em] text-[#555555] font-bold will-change-transform"
                >
                  Product &middot; Research &middot; Visuals &middot; Code
                </motion.p>
              </div>
            </div>

            {/* Cutout portrait with Hover Mask Reveal - aligned to right on mobile and desktop */}
            <motion.div
              initial={shouldReduceMotion || skipInitialIntro ? false : { opacity: 0, y: 32 }}
              animate={homeLandingStarted || shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 32 }}
              transition={{ duration: 0.68, delay: 0.16, ease: EASE_EDITORIAL }}
              className="flex items-end justify-end shrink-0 md:self-end leading-none overflow-hidden w-full md:w-auto"
            >
              <HoverMaskCutout />
            </motion.div>
          </motion.div>
        </section>

        {/* 1. SELECTED WORK */}
        <section 
          id="work" 
          className="relative z-10 pt-8 pb-12 sm:pt-10 sm:pb-16 md:pt-12 md:pb-20 lg:py-0 lg:h-screen lg:flex lg:flex-row lg:items-center px-6 sm:px-10 lg:px-20 xl:px-24 shrink-0 w-full lg:w-auto max-w-[1340px] lg:max-w-none mx-auto lg:mx-0"
        >

          {/* Cards: 3D Perspective Horizontal Carousel on desktop, 2-per-row on tablet, full-width on mobile */}
          <div 
            className="grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-row lg:items-center gap-8 sm:gap-10 lg:gap-10 xl:gap-14 w-full lg:w-auto lg:shrink-0 overflow-visible pt-2 pb-4 lg:py-4"
          >
            {/* PROJECT 1: YOUTOPIA */}
            <div className="w-full lg:max-w-none lg:w-[740px] xl:w-[820px] 2xl:w-[880px] lg:shrink-0 overflow-visible">
              <ThreeDCarouselCard scrollContainerRef={horizontalScrollRef}>
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.01, margin: "120px" }}
                  transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                  className="w-full"
                >
                  <a
                    href="/case-study.html?project=youtopia"
                    onClick={(e) => handleCardClick(e, 'youtopia')}
                    onMouseEnter={(e) => {
                      prefetchCaseStudy('youtopia');
                      handleCardMouseEnter(e);
                    }}
                    onFocus={() => prefetchCaseStudy('youtopia')}
                    onTouchStart={() => prefetchCaseStudy('youtopia')}
                    onMouseMove={handleCardMouseMove}
                    onMouseLeave={handleCardMouseLeave}
                    className="group block text-black w-full cursor-pointer transition-all"
                  >
                    <TvCurvedMedia
                      id="youtopia"
                      type="image"
                      src="/Home/Y_WC.webp"
                      alt="Youtopia Work Preview"
                      width={1200}
                      height={633}
                      loading="eager"
                      fetchPriority="auto"
                      tags={['AI', '0→1', 'Systems', 'Product Strategy']}
                    />
                    <div className="pt-4 sm:pt-5 flex flex-col gap-1.5">
                      <h3 className="font-sans text-[19px] sm:text-[20px] font-semibold text-[#1D1D1F] tracking-tight group-hover:text-black transition-colors flex items-center justify-between">
                        <span>Youtopia</span>
                        <ArrowUpRight className="w-4 h-4 text-[#86868B] group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all opacity-0 group-hover:opacity-100" />
                      </h3>
                      <p className="text-[13px] sm:text-[13.5px] text-[#6E6E73] leading-relaxed mt-0.5">
                        Designing six interconnected products, from consumer onboarding to restaurant operations, around an AI nutrition platform that was still being defined.
                      </p>
                    </div>
                  </a>
                </motion.div>
              </ThreeDCarouselCard>
            </div>

            {/* PROJECT 2: JUSTICKETS */}
            <div className="w-full lg:max-w-none lg:w-[740px] xl:w-[820px] 2xl:w-[880px] lg:shrink-0 overflow-visible">
              <ThreeDCarouselCard scrollContainerRef={horizontalScrollRef}>
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.01, margin: "120px" }}
                  transition={{ duration: 0.65, delay: 0.08, ease: EASE_EDITORIAL }}
                  className="w-full"
                >
                  <a
                    href="/case-study.html?project=justickets"
                    onClick={(e) => handleCardClick(e, 'justickets')}
                    onMouseEnter={(e) => {
                      prefetchCaseStudy('justickets');
                      handleCardMouseEnter(e);
                    }}
                    onFocus={() => prefetchCaseStudy('justickets')}
                    onTouchStart={() => prefetchCaseStudy('justickets')}
                    onMouseMove={handleCardMouseMove}
                    onMouseLeave={handleCardMouseLeave}
                    className="group block text-black w-full cursor-pointer transition-all"
                  >
                    <TvCurvedMedia
                      id="justickets"
                      type="video"
                      src="/JT/JT_GIF.mp4"
                      alt="Justickets Mobile App Interface Preview"
                      bg="bg-[#3B0F66]"
                      tags={['Consumer', 'Design Systems', 'Production']}
                    />
                    <div className="pt-4 sm:pt-5 flex flex-col gap-1.5">
                      <h3 className="font-sans text-[19px] sm:text-[20px] font-semibold text-[#1D1D1F] tracking-tight group-hover:text-black transition-colors flex items-center justify-between">
                        <span>Justickets</span>
                        <ArrowUpRight className="w-4 h-4 text-[#86868B] group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all opacity-0 group-hover:opacity-100" />
                      </h3>
                      <p className="text-[13px] sm:text-[13.5px] text-[#6E6E73] leading-relaxed mt-0.5">
                        Scaling a production movie-ticketing product without slowing feature delivery.
                      </p>
                    </div>
                  </a>
                </motion.div>
              </ThreeDCarouselCard>
            </div>

            {/* PROJECT 3: REVLR */}
            <div className="w-full lg:max-w-none lg:w-[740px] xl:w-[820px] 2xl:w-[880px] lg:shrink-0 overflow-visible">
              <ThreeDCarouselCard scrollContainerRef={horizontalScrollRef}>
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.01, margin: "120px" }}
                  transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
                  className="w-full"
                >
                  <a
                    href="/case-study.html?project=revlr"
                    onClick={(e) => handleCardClick(e, 'revlr')}
                    onMouseEnter={(e) => {
                      prefetchCaseStudy('revlr');
                      handleCardMouseEnter(e);
                    }}
                    onFocus={() => prefetchCaseStudy('revlr')}
                    onTouchStart={() => prefetchCaseStudy('revlr')}
                    onMouseMove={handleCardMouseMove}
                    onMouseLeave={handleCardMouseLeave}
                    className="group block text-black w-full cursor-pointer transition-all"
                  >
                    <TvCurvedMedia
                      id="revlr"
                      type="image"
                      src="/Home/R_WC.webp"
                      alt="REVLR Work Preview"
                      width={1584}
                      height={1042}
                      loading="lazy"
                      tags={['Spatial', 'Interaction', 'Research']}
                    />
                    <div className="pt-4 sm:pt-5 flex flex-col gap-1.5">
                      <h3 className="font-sans text-[19px] sm:text-[20px] font-semibold text-[#1D1D1F] tracking-tight group-hover:text-black transition-colors flex items-center justify-between">
                        <span>REVLR</span>
                        <ArrowUpRight className="w-4 h-4 text-[#86868B] group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all opacity-0 group-hover:opacity-100" />
                      </h3>
                      <p className="text-[13px] sm:text-[13.5px] text-[#6E6E73] leading-relaxed mt-0.5">
                        Spatial interaction framework for complex system modeling in virtual reality.
                      </p>
                    </div>
                  </a>
                </motion.div>
              </ThreeDCarouselCard>
            </div>

            {/* PROJECT 4: MY BLOCK COUNTS */}
            <div className="w-full lg:max-w-none lg:w-[740px] xl:w-[820px] 2xl:w-[880px] lg:shrink-0 overflow-visible">
              <ThreeDCarouselCard scrollContainerRef={horizontalScrollRef}>
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.01, margin: "120px" }}
                  transition={{ duration: 0.65, delay: 0.08, ease: EASE_EDITORIAL }}
                  className="w-full"
                >
                  <a
                    href="/case-study.html?project=myblockcounts"
                    onClick={(e) => handleCardClick(e, 'myblockcounts')}
                    onMouseEnter={(e) => {
                      prefetchCaseStudy('myblockcounts');
                      handleCardMouseEnter(e);
                    }}
                    onFocus={() => prefetchCaseStudy('myblockcounts')}
                    onTouchStart={() => prefetchCaseStudy('myblockcounts')}
                    onMouseMove={handleCardMouseMove}
                    onMouseLeave={handleCardMouseLeave}
                    className="group block text-black w-full cursor-pointer transition-all"
                  >
                    <TvCurvedMedia
                      id="myblockcounts"
                      type="video"
                      src="/MBC/MBC_GIF.mp4"
                      alt="My Block Counts Mobile App Interface Preview"
                      bg="bg-[#1bab51]"
                      tags={['Civic Tech', 'Accessibility', 'Research']}
                    />
                    <div className="pt-4 sm:pt-5 flex flex-col gap-1.5">
                      <h3 className="font-sans text-[19px] sm:text-[20px] font-semibold text-[#1D1D1F] tracking-tight group-hover:text-black transition-colors flex items-center justify-between">
                        <span>My Block Counts</span>
                        <ArrowUpRight className="w-4 h-4 text-[#86868B] group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all opacity-0 group-hover:opacity-100" />
                      </h3>
                      <p className="text-[13px] sm:text-[13.5px] text-[#6E6E73] leading-relaxed mt-0.5">
                        Redesigning an abandoned civic app so that filling out a survey felt like activism, not a form.
                      </p>
                    </div>
                  </a>
                </motion.div>
              </ThreeDCarouselCard>
            </div>
          </div>
        </section>

        {/* 2. THINGS I BUILT */}
        <section 
          id="things-i-built" 
          className="relative z-10 py-12 sm:py-16 md:py-20 lg:py-0 lg:h-screen lg:flex lg:flex-row lg:items-center lg:gap-12 xl:gap-14 px-6 sm:px-10 lg:px-20 xl:px-24 shrink-0 w-full lg:w-auto max-w-[1340px] lg:max-w-none mx-auto lg:mx-0"
        >
          {/* Header */}
          <div className="mb-8 sm:mb-10 lg:mb-0 lg:w-[320px] xl:w-[360px] lg:shrink-0 flex flex-col justify-center">
            <h2 className="font-ugly-dave text-[36px] sm:text-[44px] lg:text-[48px] font-normal leading-[1.05] text-black tracking-[0.015em] mb-3">
              Things I built
            </h2>
            <p className="text-[14px] lg:text-[14.5px] leading-relaxed text-[#383838]">
              Products that started as “I wish this existed” and became working interfaces.
            </p>
          </div>

          {/* Cards: 3D Horizontal Carousel on desktop, 2-per-row on tablet, full-width on mobile */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:flex lg:flex-row lg:items-center gap-8 sm:gap-10 lg:gap-10 xl:gap-14 w-full lg:w-auto lg:shrink-0 overflow-visible py-4">
            {/* BUILD 1: MISE */}
            <div className="w-full lg:max-w-none lg:w-[700px] xl:w-[760px] 2xl:w-[820px] lg:shrink-0 overflow-visible">
              <ThreeDCarouselCard scrollContainerRef={horizontalScrollRef}>
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.01, margin: "120px" }}
                  transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
                  className="w-full"
                >
                  <a
                    href="https://misemobileapp.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={(e) => handleCardMouseEnter(e, 'View App')}
                    onMouseMove={(e) => handleCardMouseMove(e, 'View App')}
                    onMouseLeave={handleCardMouseLeave}
                    className="group block text-black w-full cursor-pointer transition-all"
                  >
                    <TvCurvedMedia
                      id="mise"
                      type="video"
                      src="/Home/Mise_GIF.mp4"
                      alt="MISE Recipe App Preview"
                      bg="bg-black"
                      tags={['Vibe Coding', 'AI UX', 'Mobile']}
                    />
                    <div className="pt-4 sm:pt-5 flex flex-col gap-1.5 cursor-pointer">
                      <h3 className="font-sans text-[19px] sm:text-[20px] font-semibold text-[#1D1D1F] tracking-tight group-hover:text-black transition-colors flex items-center justify-between">
                        <span>MISE</span>
                        <ArrowUpRight className="w-4 h-4 text-[#86868B] group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all opacity-0 group-hover:opacity-100" />
                      </h3>
                      <p className="text-[13px] sm:text-[13.5px] text-[#6E6E73] leading-relaxed mt-0.5">
                        I kept saving recipes from TikTok, YouTube, and Instagram and never actually making them. MISE turns those saved recipes into meals I can actually cook.
                      </p>
                    </div>
                  </a>
                </motion.div>
              </ThreeDCarouselCard>
            </div>

            {/* BUILD 2: NETFLIX */}
            <div className="w-full lg:max-w-none lg:w-[700px] xl:w-[760px] 2xl:w-[820px] lg:shrink-0 overflow-visible">
              <ThreeDCarouselCard scrollContainerRef={horizontalScrollRef}>
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.01, margin: "120px" }}
                  transition={{ duration: 0.65, delay: 0.08, ease: EASE_EDITORIAL }}
                  className="w-full"
                >
                  <a
                    href="https://netflix-social-feature.vercel.app/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={(e) => handleCardMouseEnter(e, 'View Feature')}
                    onMouseMove={(e) => handleCardMouseMove(e, 'View Feature')}
                    onMouseLeave={handleCardMouseLeave}
                    className="group block text-black w-full cursor-pointer transition-all"
                  >
                    <TvCurvedMedia
                      id="netflix"
                      type="video"
                      src="/Home/NETFLIX_GIF.mp4"
                      alt="Netflix Social Feature Preview"
                      bg="bg-neutral-950"
                      tags={['Full Stack', 'Vibe Coding', 'Social UX']}
                    />
                    <div className="pt-4 sm:pt-5 flex flex-col gap-1.5 cursor-pointer">
                      <h3 className="font-sans text-[19px] sm:text-[20px] font-semibold text-[#1D1D1F] tracking-tight group-hover:text-black transition-colors flex items-center justify-between">
                        <span>Netflix, but a little more personal</span>
                        <ArrowUpRight className="w-4 h-4 text-[#86868B] group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all opacity-0 group-hover:opacity-100" />
                      </h3>
                      <p className="text-[13px] sm:text-[13.5px] text-[#6E6E73] leading-relaxed mt-0.5">
                        I kept getting tired of scrolling through my Netflix list trying to figure out what to watch. I wanted a simpler way to discover something good, so I built a social layer where friends can share what they think I’ll love and help me find something worth watching.
                      </p>
                    </div>
                  </a>
                </motion.div>
              </ThreeDCarouselCard>
            </div>

            {/* BUILD 3: SOAL */}
            <div className="w-full lg:max-w-none lg:w-[700px] xl:w-[760px] 2xl:w-[820px] lg:shrink-0 overflow-visible">
              <ThreeDCarouselCard scrollContainerRef={horizontalScrollRef}>
                <motion.div
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.01, margin: "120px" }}
                  transition={{ duration: 0.65, delay: 0.14, ease: EASE_EDITORIAL }}
                  className="w-full"
                >
                  <a
                    href="/case-study.html?project=soal"
                    onClick={(e) => handleCardClick(e, 'soal')}
                    onMouseEnter={(e) => {
                      prefetchCaseStudy('soal');
                      handleCardMouseEnter(e, 'View Case Study');
                    }}
                    onFocus={() => prefetchCaseStudy('soal')}
                    onTouchStart={() => prefetchCaseStudy('soal')}
                    onMouseMove={(e) => handleCardMouseMove(e, 'View Case Study')}
                    onMouseLeave={handleCardMouseLeave}
                    className="group block text-black w-full cursor-pointer transition-all"
                  >
                    <TvCurvedMedia
                      id="soal"
                      type="image"
                      src="/SOAL/S_nobutton.avif"
                      fit="contain"
                      alt="SOAL wearable chest pin 3D render"
                      bg="bg-black"
                      tags={['Wearable UX', '3D Modeling', 'Accessibility']}
                    />
                    <div className="pt-4 sm:pt-5 flex flex-col gap-1.5 cursor-pointer">
                      <h3 className="font-sans text-[19px] sm:text-[20px] font-semibold text-[#1D1D1F] tracking-tight group-hover:text-black transition-colors flex items-center justify-between">
                        <span>SOAL (Smart Orientation and Assistance Locator)</span>
                        <ArrowUpRight className="w-4 h-4 text-[#86868B] group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all opacity-0 group-hover:opacity-100" />
                      </h3>
                      <p className="text-[13px] sm:text-[13.5px] text-[#6E6E73] leading-relaxed mt-0.5">
                        A wearable navigation concept that gives blind and low-vision people full awareness without giving up discretion.
                      </p>
                    </div>
                  </a>
                </motion.div>
              </ThreeDCarouselCard>
            </div>
          </div>
        </section>

        {/* 3. MENTORSHIP SECTION */}
        <section 
          id="mentorship" 
          className="relative z-10 py-12 sm:py-16 md:py-20 lg:py-0 lg:h-screen lg:w-screen lg:min-w-[100vw] lg:flex lg:flex-col lg:items-center lg:justify-center px-6 sm:px-10 lg:px-20 xl:px-24 shrink-0 w-full max-w-[1340px] lg:max-w-none mx-auto lg:mx-0"
        >
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
            className="w-full max-w-none lg:max-w-[760px] text-left"
          >
            <span className="font-caps text-[11px] sm:text-[12px] tracking-[0.14em] text-[#555555] block mb-3 font-bold">
              Mentorship & Teaching
            </span>
            <h2 className="font-ugly-dave text-[34px] sm:text-[40px] lg:text-[46px] font-normal leading-[1.12] text-black tracking-[0.015em] mb-6">
              Helping other designers grow
            </h2>
            <div className="space-y-4 sm:space-y-5 text-[15px] sm:text-[16px] leading-[1.75] text-[#2a2a2a] font-normal">
              <p>
                Great product design isn't just about making good decisions. It's also about helping other people make them.
              </p>
              <p>
                At Qube Cinema, I mentored design interns through real product work, helping them navigate design decisions, feedback, and cross-functional collaboration. At Outcome School, I designed curriculum that turns product design practice into structured learning for hundreds of aspiring designers.
              </p>
              <p>
                Teaching and mentoring have made me a clearer communicator, a stronger collaborator, and a more thoughtful product designer.
              </p>
            </div>
          </motion.div>
        </section>

        {/* 4. ABOUT SECTION & PEEK PHOTOS */}
        <section 
          id="about" 
          className="relative z-10 py-12 sm:py-16 md:py-20 lg:py-0 lg:h-screen lg:w-screen lg:min-w-[100vw] lg:flex lg:flex-col lg:justify-between lg:pt-24 xl:pt-28 lg:pb-0 px-6 sm:px-10 lg:px-20 xl:px-24 shrink-0 w-full max-w-[1340px] lg:max-w-none mx-auto lg:mx-0 overflow-hidden"
        >
          {/* Portrait + Bio Content: side-by-side on tablet (md:) & desktop (lg:), reordered on mobile */}
          <div className="w-full max-w-[1240px] mx-auto flex flex-col md:flex-row items-start md:items-center gap-8 sm:gap-10 lg:gap-14 pt-2">
            {/* Portrait card on tablet & desktop in original aspect ratio (side-by-side) */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.7, ease: EASE_EDITORIAL }}
              className="hidden md:block shrink-0"
            >
              <div className="card-apple overflow-hidden w-[220px] sm:w-[240px] lg:w-[230px] xl:w-[255px] aspect-[1111/1600] rounded-[10px] shadow-lg border border-black/[0.06] bg-[#FAFAFA]">
                <picture className="w-full h-full block">
                  <source srcSet="/Home/about.webp" type="image/webp" />
                  <img
                    src="/Home/about.webp"
                    alt="Kay portrait illustration"
                    className="w-full h-full object-contain"
                    width={800}
                    height={1152}
                    loading="lazy"
                    decoding="async"
                  />
                </picture>
              </div>
            </motion.div>

            {/* Bio Content - never cut in height */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.65, delay: 0.08, ease: EASE_EDITORIAL }}
              className="flex-1 max-w-[660px] w-full"
            >
              <h2 className="font-ugly-dave text-[34px] sm:text-[40px] lg:text-[46px] font-normal leading-[1.05] text-black mb-3.5 tracking-[0.015em]">
                Hi, I'm Kay
              </h2>

              {/* Photo on small screens (<md): placed directly under Hi, I'm Kay */}
              <div className="block md:hidden my-4 sm:my-5 w-[180px] sm:w-[220px] aspect-[1111/1600] card-apple rounded-[10px] overflow-hidden shadow-lg border border-black/[0.06] bg-[#FAFAFA]">
                <picture className="w-full h-full block">
                  <source srcSet="/Home/about.webp" type="image/webp" />
                  <img
                    src="/Home/about.webp"
                    alt="Kay portrait illustration"
                    className="w-full h-full object-contain"
                    width={800}
                    height={1152}
                    loading="lazy"
                    decoding="async"
                  />
                </picture>
              </div>

              <div className="space-y-3.5 sm:space-y-4 text-[14.5px] sm:text-[15.5px] leading-[1.72] text-[#444446] font-normal">
                <p>
                  I didn't start in product design. I started in illustration, drawing characters and building visual worlds long before I touched Figma. That instinct never really left, it's why I still care as much about how something feels as how it functions.
                </p>
                <p>
                  Somewhere along the way I got pulled toward a harder problem: not how do I make this beautiful, but how do I make this make sense. My background in human centered computing gave me the research and systems thinking, the illustration background kept the human part from getting lost in the process. Together they shape how I work now, on AI systems people don't trust yet, VR interfaces with no rulebook, civic platforms nobody wants to open.
                </p>
                <p>
                  Outside of design, I climb, play guitar, and try to spend real time away from a screen, usually with people I like, good food, and better music. I think community and human connection are underrated design problems too, which is part of why I teach.
                </p>
              </div>

              <div className="mt-6 sm:mt-7 flex items-center gap-4">
                <a
                  href="https://drive.google.com/file/d/13OiD092iR2xWuALZzK1gx2DcoSyUmW_e/view"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-[13.5px] font-sans font-medium transition-all shadow-md hover:scale-[1.02] active:scale-[0.98]"
                >
                  <span>View Resume</span>
                  <ArrowUpRight size={15} className="shrink-0 stroke-[2.5]" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          </div>

          {/* Peekaboo Pictures: resting submerged at the bottom, lifting completely on hover */}
          <div className="w-full max-w-[1240px] mx-auto mt-6 lg:mt-auto pt-2 pb-0 overflow-visible lg:translate-y-12 xl:translate-y-14">
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.65, delay: 0.15, ease: EASE_EDITORIAL }}
              className="w-full max-w-[1020px]"
            >
              <PeekPhotosRow size="about" hoverLift={-136} />
            </motion.div>
          </div>
        </section>

        {/* 5. CONTACT SECTION */}
        <section 
          id="contact" 
          className="relative z-20 py-12 sm:py-16 md:py-20 lg:py-0 lg:h-screen lg:w-screen lg:min-w-[100vw] lg:flex lg:flex-col lg:items-center lg:justify-center px-6 sm:px-10 lg:px-20 xl:px-24 pb-24 sm:pb-28 md:pb-32 lg:pb-0 shrink-0 w-full max-w-[1340px] lg:max-w-none mx-auto lg:mx-0"
        >
          <div className="w-full max-w-[1240px] mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10 sm:gap-12 lg:gap-16 xl:gap-20">
            {/* Left Column: Headline in display header font */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
              className="w-full lg:max-w-[560px] xl:max-w-[620px] text-left shrink-0"
            >
              <h2 className="font-ugly-dave text-[34px] sm:text-[44px] md:text-[50px] lg:text-[52px] xl:text-[60px] font-normal leading-[1.04] text-black tracking-[0.015em]">
                Building something complex?<br />
                I'd love to help make it simpler.
              </h2>
            </motion.div>

            {/* Right Column: Contact Card with periodic 3D 360° turn & bounce */}
            <ContactCard3D />
          </div>
        </section>
      </div>

      {/* FLOATING CURSOR-FOLLOWING PILL */}
      <div
        ref={cursorPillRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="fixed top-0 left-0 z-[100] pointer-events-none hidden lg:inline-flex items-center px-3.5 py-1.5 rounded-full bg-[#1D1D1F] border border-white/15 text-white shadow-lg transition-opacity duration-150 will-change-transform"
      >
        <span
          ref={cursorLabelRef}
          className="font-sans text-[11px] tracking-normal font-medium text-white whitespace-nowrap"
        >
          View Case Study
        </span>
      </div>
    </div>
  );
}