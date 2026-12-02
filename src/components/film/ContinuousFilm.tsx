import { useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { SceneId } from '../../data/film';

gsap.registerPlugin(ScrollTrigger);

const SCENE_ID: SceneId = 'ONE';
const DESKTOP_WORKERS = 8;
const MOBILE_WORKERS = 4;

/**
 * Scroll -> take-position table derived from the measured per-frame visual
 * difference of the baked sequence. It spends more scroll where the camera
 * moves fast and less where it moves slowly, so the take plays at one
 * continuous perceived speed instead of drifting and surging.
 */
const MOTION_MAP = [
  0, 0.03483, 0.06245, 0.0858, 0.10718, 0.12759, 0.14623, 0.16241, 0.17687,
  0.19016, 0.20296, 0.21563, 0.22858, 0.24207, 0.25634, 0.27129, 0.2858,
  0.29891, 0.31029, 0.32037, 0.32944, 0.33789, 0.34603, 0.3541, 0.36242,
  0.37119, 0.38035, 0.38988, 0.3995, 0.40925, 0.41927, 0.42969, 0.44066,
  0.45227, 0.46486, 0.47793, 0.4908, 0.50324, 0.51587, 0.52931, 0.54393,
  0.56004, 0.57856, 0.59986, 0.62273, 0.64515, 0.66648, 0.6868, 0.70708,
  0.73116, 0.75755, 0.77674, 0.79226, 0.80675, 0.82143, 0.83764, 0.85821,
  0.87981, 0.89549, 0.90842, 0.92079, 0.93422, 0.95181, 0.9763, 1,
];

/** Copy beats live in take-position space, not in equal scroll slices. */
const COPY_BOUNDARIES = [0.235, 0.462, 0.682, 0.892];
/** Half-width of each caption crossfade, in take-position. */
const COPY_FADE = 0.014;

interface FilmManifest {
  fps: number;
  scenes: Record<
    SceneId,
    {
      name: string;
      frame_count: number;
      frames: string[];
      mobile_frames?: string[];
      poster: string;
    }
  >;
}

interface FilmSlide {
  content: ReactNode;
}

interface ContinuousFilmProps {
  slides: FilmSlide[];
  className?: string;
}

let manifestPromise: Promise<FilmManifest> | null = null;

function getManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch('/film/manifest.json').then((response) => {
      if (!response.ok) throw new Error(`manifest ${response.status}`);
      return response.json() as Promise<FilmManifest>;
    });
  }
  return manifestPromise;
}

function prefersStillFrames() {
  if (typeof window === 'undefined') return true;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean } }
  ).connection;
  return reduced || Boolean(connection?.saveData);
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      // Wait for the decode so the first draw never blocks the main thread.
      image.decode?.().then(
        () => resolve(image),
        () => resolve(image),
      );
    };
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function takeFromScroll(progress: number) {
  const position = clamp01(progress) * (MOTION_MAP.length - 1);
  const index = Math.min(MOTION_MAP.length - 2, Math.floor(position));
  const fraction = position - index;
  return MOTION_MAP[index] + (MOTION_MAP[index + 1] - MOTION_MAP[index]) * fraction;
}

function copyOpacity(take: number, index: number, count: number) {
  const boundaries = count === COPY_BOUNDARIES.length + 1
    ? COPY_BOUNDARIES
    : Array.from({ length: count - 1 }, (_, step) => (step + 1) / count);
  const start = index === 0 ? 0 : boundaries[index - 1];
  const end = index === count - 1 ? 1 : boundaries[index];
  let opacity = 1;
  if (index > 0) {
    opacity = Math.min(opacity, (take - (start - COPY_FADE)) / (2 * COPY_FADE));
  }
  if (index < count - 1) {
    opacity = Math.min(opacity, ((end + COPY_FADE) - take) / (2 * COPY_FADE));
  }
  return clamp01(opacity);
}

function pad(value: number, size: number) {
  return String(Math.max(0, value)).padStart(size, '0');
}

/**
 * A single Blender take. There is only one frame sequence, one camera path and
 * one poster. Copy is a compact lower-third rail pinned inside that take, so the
 * frame always keeps moving instead of handing the screen to a new slide.
 */
export function ContinuousFilm({ slides, className = '' }: ContinuousFilmProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const progressRef = useRef<HTMLSpanElement>(null);
  const frameLabelRef = useRef<HTMLSpanElement>(null);
  const frameTotalRef = useRef<HTMLSpanElement>(null);
  const timecodeRef = useRef<HTMLSpanElement>(null);
  const imagesRef = useRef<Array<HTMLImageElement | null>>([]);
  const frameCountRef = useRef(0);
  const targetRef = useRef(0);
  const currentRef = useRef(0);
  const frameTargetRef = useRef(0);
  const loadedVersionRef = useRef(0);
  const readyRef = useRef(false);
  const lastDrawRef = useRef('');
  const lastStateRef = useRef('');
  const [manifest, setManifest] = useState<FilmManifest | null>(null);
  const [ready, setReady] = useState(false);
  const [still, setStill] = useState(prefersStillFrames);

  useEffect(() => {
    let cancelled = false;
    getManifest()
      .then((data) => {
        if (!cancelled) setManifest(data);
      })
      .catch(() => {
        if (!cancelled) setStill(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setStill(media.matches || prefersStillFrames());
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (!manifest || still) return undefined;
    let cancelled = false;
    const useMobile = window.innerWidth < 720;
    const entry = manifest.scenes[SCENE_ID];
    const list = useMobile && entry?.mobile_frames?.length
      ? entry.mobile_frames
      : (entry?.frames ?? []);
    const sources = list.map((path) => `/film/${path.replace(/^\/+/, '')}`);
    const prefetchRadius = useMobile ? 12 : 18;

    frameCountRef.current = sources.length;
    frameTargetRef.current = 0;
    imagesRef.current = new Array(sources.length).fill(null);
    loadedVersionRef.current += 1;
    lastDrawRef.current = '';
    setReady(false);
    if (frameTotalRef.current) frameTotalRef.current.textContent = String(sources.length);

    const inflight = new Set<number>();
    const retryAt = new Map<number, number>();

    const worker = async () => {
      while (!cancelled) {
        const target = frameTargetRef.current;
        const now = performance.now();
        let next = -1;
        let best = prefetchRadius + 1;
        for (let index = 0; index < sources.length; index += 1) {
          const distance = Math.abs(index - target);
          if (distance > prefetchRadius || distance >= best) continue;
          if (imagesRef.current[index] || inflight.has(index)) continue;
          // A frame that failed (slow disk, decode pressure) is skipped for a
          // while instead of being retried in a tight loop.
          if ((retryAt.get(index) ?? 0) > now) continue;
          best = distance;
          next = index;
        }
        if (next < 0) {
          // Idle: wait for the take to move instead of exiting, so the rolling
          // window keeps filling after an eviction or a backward scroll.
          await new Promise((resolve) => window.setTimeout(resolve, 160));
          continue;
        }
        inflight.add(next);
        // Stagger request starts so a burst of decodes cannot exhaust the
        // browser's image buffer budget.
        if (useMobile) await new Promise((resolve) => window.setTimeout(resolve, 24));
        const image = await loadImage(sources[next]);
        inflight.delete(next);
        if (cancelled) return;
        if (!image) {
          retryAt.set(next, performance.now() + 3000);
          continue;
        }
        imagesRef.current[next] = image;
        loadedVersionRef.current += 1;
        if (!readyRef.current) {
          readyRef.current = true;
          setReady(true);
        }
      }
    };

    // Announce once the opening frame is decodable, then let the workers fill in
    // outward from whatever the viewer is currently looking at.
    readyRef.current = false;
    const workers = useMobile ? MOBILE_WORKERS : DESKTOP_WORKERS;
    void Promise.all(
      Array.from({ length: Math.min(workers, sources.length) }, () => worker()),
    );

    return () => {
      cancelled = true;
      readyRef.current = false;
      imagesRef.current = [];
    };
  }, [manifest, still]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !manifest) return undefined;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d', { alpha: false }) ?? null;
    let resizeObserver: ResizeObserver | undefined;
    lastStateRef.current = '';

    const resize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
        lastDrawRef.current = '';
      }
    };
    if (canvas) {
      resize();
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
    }

    const findImage = (index: number) => {
      const images = imagesRef.current;
      if (!images.length || index < 0 || index >= images.length) return null;
      if (images[index]) return images[index];
      const limit = Math.min(48, images.length);
      for (let distance = 1; distance <= limit; distance += 1) {
        if (images[index - distance]) return images[index - distance];
        if (images[index + distance]) return images[index + distance];
      }
      return null;
    };

    const draw = (image: HTMLImageElement) => {
      if (!canvas || !context) return;
      const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      context.drawImage(
        image,
        (canvas.width - width) / 2,
        (canvas.height - height) / 2,
        width,
        height,
      );
    };

    const setSlideStyles = (progress: number, take: number) => {
      const count = slides.length;
      let active = 0;
      let strongest = -1;
      for (let index = 0; index < count; index += 1) {
        const node = slideRefs.current[index];
        if (!node) continue;
        const opacity = copyOpacity(take, index, count);
        if (opacity > strongest) {
          strongest = opacity;
          active = index;
        }
        node.style.opacity = opacity.toFixed(3);
        node.style.pointerEvents = opacity > 0.65 ? 'auto' : 'none';
        node.setAttribute('aria-hidden', opacity > 0.45 ? 'false' : 'true');
      }
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${progress})`;
      }
      host.setAttribute('data-copy', String(active + 1));
      const frameCount = frameCountRef.current;
      const frame = frameCount
        ? Math.min(frameCount, Math.floor(take * (frameCount - 1)) + 1)
        : 1;
      host.setAttribute('data-frame', String(frame));
      host.setAttribute('data-progress', progress.toFixed(3));
      if (frameLabelRef.current) frameLabelRef.current.textContent = pad(frame, 3);
      if (timecodeRef.current) {
        const fps = manifest.fps || 25;
        const seconds = Math.floor(frame / fps);
        const rest = frame % fps;
        timecodeRef.current.textContent = `00:00:${pad(seconds, 2)}:${pad(rest, 2)}`;
      }
    };

    const drawFrame = (take: number) => {
      if (!canvas || !context || !ready) return;
      const count = frameCountRef.current;
      if (!count) return;
      const position = take * (count - 1);
      const index = Math.min(count - 1, Math.max(0, Math.floor(position)));
      frameTargetRef.current = index;
      // Release frames outside the rolling window so decoded images cannot pile
      // up for the whole take. Reloads hit the HTTP cache, not the network.
      const retain = window.innerWidth < 720 ? 24 : 36;
      const images = imagesRef.current;
      for (let cursor = 0; cursor < images.length; cursor += 1) {
        if (images[cursor] && Math.abs(cursor - index) > retain) images[cursor] = null;
      }
      const blend = count > 1 ? clamp01(position - index) : 0;
      const image = findImage(index);
      if (image) draw(image);
      const next = index + 1 < count ? findImage(index + 1) : null;
      if (next && blend > 0.002) {
        context.globalAlpha = blend;
        draw(next);
        context.globalAlpha = 1;
      }
    };

    const render = (_time: number, deltaMs: number) => {
      if (still) {
        currentRef.current = targetRef.current;
      } else {
        const damped = 1 - Math.exp(-Math.min(deltaMs, 64) / 76);
        currentRef.current += (targetRef.current - currentRef.current) * damped;
        if (Math.abs(targetRef.current - currentRef.current) < 0.0001) {
          currentRef.current = targetRef.current;
        }
      }
      const progress = clamp01(currentRef.current);
      const take = takeFromScroll(progress);
      const stateKey = progress.toFixed(4);
      if (stateKey !== lastStateRef.current) {
        lastStateRef.current = stateKey;
        setSlideStyles(progress, take);
      }
      const drawKey = `${stateKey}:${canvas?.width ?? 0}x${canvas?.height ?? 0}:${loadedVersionRef.current}`;
      if (!still && drawKey !== lastDrawRef.current) {
        lastDrawRef.current = drawKey;
        drawFrame(take);
      }
    };

    setSlideStyles(currentRef.current, takeFromScroll(currentRef.current));
    gsap.ticker.add(render);
    const proxy = { progress: 0 };
    const timeline = gsap.to(proxy, {
      progress: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: host,
        start: 'top top',
        end: 'bottom bottom',
        scrub: still ? false : 0.6,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          targetRef.current = clamp01(self.progress);
        },
        onRefresh: (self) => {
          targetRef.current = clamp01(self.progress);
        },
      },
    });
    ScrollTrigger.refresh();

    return () => {
      gsap.ticker.remove(render);
      timeline.scrollTrigger?.kill();
      timeline.kill();
      resizeObserver?.disconnect();
    };
  }, [manifest, still, ready, slides]);

  const showCanvas = ready && !still;

  return (
    <div
      ref={hostRef}
      className={`film-scroll ${className}`}
      aria-label="VELORA continuous film"
      data-copy="1"
      data-frame="1"
      data-frame-scene={SCENE_ID}
      data-progress="0"
      data-scene={SCENE_ID}
      data-still={still ? 'true' : 'false'}
    >
      <div className="film-stage">
        <img
          className="frame-media frame-poster"
          src="/film/ONE/poster.webp"
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
        />
        <canvas
          ref={canvasRef}
          className="frame-media frame-canvas"
          style={{ opacity: showCanvas ? 1 : 0 }}
          aria-hidden="true"
        />
        <div className="frame-grade" aria-hidden="true" />
        <div className="frame-scrim" aria-hidden="true" />
        <div className="frame-grain" aria-hidden="true" />
        <div className="film-hud" aria-hidden="true">
          <div className="film-hud-group">
            <span className="film-rec" />
            <span className="film-hud-strong">One take</span>
            <span className="film-hud-dim film-hud-wordmark">VELORA film</span>
            <span className="film-timecode" ref={timecodeRef}>00:00:00:00</span>
          </div>
          <div className="film-hud-group">
            <span className="film-hud-dim">Frame</span>
            <span className="film-frame" ref={frameLabelRef}>001</span>
            <span className="film-hud-dim">/&nbsp;<span ref={frameTotalRef}>288</span></span>
          </div>
        </div>
        <div className="film-caption">
          <div className="film-caption-body">
            {slides.map((slide, index) => (
              <div
                key={index}
                ref={(node) => {
                  slideRefs.current[index] = node;
                }}
                className="frame-copy film-slide"
                style={{ opacity: index === 0 ? 1 : 0 }}
              >
                {slide.content}
              </div>
            ))}
          </div>
        </div>
        <div className="film-progress" aria-hidden="true">
          <span ref={progressRef} />
        </div>
      </div>
    </div>
  );
}
