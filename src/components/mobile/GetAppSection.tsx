import { useEffect, useState, type RefObject } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import QRCode from 'react-qr-code';
import {
  ArrowDownToLine,
  Bike,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  Compass,
  Copy,
  MapPin,
  Moon,
  Navigation,
  ShieldCheck,
  Smartphone,
  Sun,
  UserRound,
  Wifi,
  Zap,
} from 'lucide-react';
import { APK_URL, APP_SECTION_END, APP_SECTION_PROGRESS, APP_SECTION_START } from '../../config/mobile';
import { scrollToAppSection } from '../../experience/scrollState';
import { useLatestRelease } from '../../hooks/useLatestRelease';

type Device = 'android' | 'ios' | 'desktop';
type PhoneTheme = 'dark' | 'light';

const BENEFITS = [
  { icon: Zap, title: 'Book in seconds', text: 'Pick a bike and ride time on the go.' },
  { icon: MapPin, title: 'Find your ride', text: 'Live fleet availability around you.' },
  { icon: Clock3, title: 'Ride history', text: 'Every trip and ticket in one place.' },
  { icon: ShieldCheck, title: 'Pay at pickup', text: 'No upfront payment, no surprises.' },
];

/** Scroll-linked carousel content for the phone mockup (0..2). */
const PHONE_SCREENS = [
  { id: 'ride', kicker: 'Live fleet', title: 'Your ride is 4 min away', detail: 'Aqua Drift · Available now' },
  { id: 'book', kicker: 'Book a ride', title: 'Aqua Drift', detail: 'Single rider · ₹120/hr' },
  { id: 'trips', kicker: 'Ride history', title: '12 trips this month', detail: '2h 41m riding across 184 km' },
] as const;

const PHONE_SCREEN_COUNT = PHONE_SCREENS.length;

function formatSize(bytes: number | null) {
  if (bytes === null) return null;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function ReleaseDetails() {
  const { status, info, failure, retry } = useLatestRelease();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copyChecksum = async () => {
    if (!info?.sha256) return;
    let copiedSuccessfully = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(info.sha256);
        copiedSuccessfully = true;
      } catch {
        copiedSuccessfully = false;
      }
    }
    if (!copiedSuccessfully) {
      try {
        const field = document.createElement('textarea');
        field.value = info.sha256;
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        copiedSuccessfully = document.execCommand('copy');
        field.remove();
      } catch {
        copiedSuccessfully = false;
      }
    }
    setCopied(copiedSuccessfully);
  };

  const size = formatSize(info?.apkSize ?? null);
  const published = formatDate(info?.publishedAt ?? null);

  return (
    <div className="font-body" style={{ contain: 'layout style' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-display text-[10px] font-bold uppercase tracking-[0.24em] text-lime">Latest release</span>
        {status === 'ready' && info ? (
          <a
            href={info.htmlUrl ?? APK_URL}
            target="_blank"
            rel="noreferrer noopener"
            className="focus-ring rounded font-display text-xs font-semibold text-pearl/80 hover:text-lime"
          >
            {info.tag}
          </a>
        ) : (
          <span className="font-display text-[10px] uppercase tracking-[0.18em] text-pearl/45">
            {status === 'loading' ? 'Checking GitHub…' : 'Unavailable'}
          </span>
        )}
      </div>

      {status === 'ready' && info ? (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-pearl/55">
          {published ? <span>Published {published}</span> : null}
          {size ? <span>APK {size}</span> : null}
          {!published && !size ? <span>Asset details not published for this release.</span> : null}
        </div>
      ) : status === 'unavailable' ? (
        <p className="mt-3 text-[11px] leading-relaxed text-pearl/55">
          {failure === 'rate-limit'
            ? 'GitHub is rate-limiting requests right now.'
            : failure === 'not-found'
              ? 'No release metadata is published for this repository yet.'
              : 'Release metadata is unreachable (offline or blocked).'}
          <span className="text-pearl/70"> The download button above still works.</span>{' '}
          <button type="button" onClick={retry} className="focus-ring rounded font-semibold text-lime hover:underline">
            Retry
          </button>
        </p>
      ) : null}

      {info?.sha256 ? (
        <div className="mt-4 rounded-xl border border-white/10 bg-midnight/40 p-3">
          <p className="font-display text-[9px] font-bold uppercase tracking-[0.22em] text-pearl/40">SHA-256</p>
          <div className="mt-1.5 flex items-center gap-2">
            <code className="min-w-0 flex-1 break-all font-mono text-[10px] leading-relaxed text-pearl/75">{info.sha256}</code>
            <button
              type="button"
              onClick={copyChecksum}
              aria-label={copied ? 'Checksum copied' : 'Copy SHA-256 checksum'}
              className="focus-ring grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-lime/30 text-lime transition-colors hover:bg-lime/10"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
          {copied ? <p className="mt-1 text-[10px] text-lime">Copied to clipboard</p> : null}
        </div>
      ) : status === 'ready' ? (
        <p className="mt-4 text-[11px] text-pearl/45">SHA-256 checksum unavailable for this release.</p>
      ) : null}
    </div>
  );
}

function PhoneScreenBody({ screen, dark }: { screen: number; dark: boolean }) {
  const s = PHONE_SCREENS[screen];
  const cardBorder = dark ? 'rgba(255,255,255,0.10)' : 'rgba(5,8,11,0.10)';
  const cardBg = dark ? 'rgba(255,255,255,0.06)' : 'rgba(5,8,11,0.04)';
  const kickerColor = dark ? '#7dd3fc' : '#0C86CC';
  const tabBorder = cardBorder;
  const tabBg = dark ? 'rgba(0,0,0,0.30)' : 'rgba(5,8,11,0.04)';
  const tabColor = dark ? 'text-white/45' : 'text-ink/45';
  const activeTab = dark ? 'bg-sky-400/20 text-sky-200' : 'bg-sky-400/15 text-sky-deep';

  return (
    <>
      <div
        className="absolute inset-x-0 top-0 h-20 rounded-b-3xl"
        style={{ background: dark ? 'linear-gradient(to bottom, rgba(56,189,248,0.25), transparent)' : 'linear-gradient(to bottom, rgba(44,169,240,0.18), transparent)' }}
      />
      <div className="absolute left-1/2 top-1.5 z-20 h-3.5 w-14 -translate-x-1/2 rounded-full bg-black/90" />
      <div className="relative z-10 flex h-full flex-col px-3 pb-3 pt-6">
        <div className="flex items-center justify-between text-[7px] font-semibold" style={{ color: dark ? 'rgba(255,255,255,0.7)' : 'rgba(5,8,11,0.7)' }}>
          <span>9:41</span>
          <span className="flex items-center gap-1">
            <Wifi size={8} /> <span className="h-1.5 w-3 rounded-sm border border-current" />
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="font-display text-[11px] font-bold tracking-[0.18em]" style={{ color: dark ? '#bae6fd' : '#0C86CC' }}>VELORA</span>
          <span className="grid h-5 w-5 place-items-center rounded-full bg-sky-400/20 text-[7px]" style={{ color: dark ? '#bae6fd' : '#0C86CC' }}>A</span>
        </div>

        {s.id === 'ride' ? (
          <>
            <div className="mt-4 rounded-2xl border p-3 backdrop-blur-sm" style={{ borderColor: cardBorder, backgroundColor: cardBg }}>
              <p className="text-[7px] font-bold uppercase tracking-[0.16em]" style={{ color: kickerColor }}>Live fleet</p>
              <p className="mt-1 font-display text-[13px] font-bold leading-tight" style={{ color: dark ? '#ffffff' : '#05080B' }}>Your ride is 4 min away</p>
              <div className="relative mt-3 h-12 overflow-hidden rounded-xl" style={{ backgroundColor: dark ? 'rgba(5,37,55,0.8)' : 'rgba(220,238,255,0.6)' }}>
                <span className="absolute left-[14%] top-[68%] h-1.5 w-1.5 rounded-full bg-sky-300 shadow-[0_0_10px_#7DD3FC]" />
                <span className="absolute right-[18%] top-[24%] h-2 w-2 rounded-full bg-lime shadow-[0_0_12px_rgba(125,211,252,0.8)]" />
                <span className="absolute left-[18%] top-[34%] h-8 w-[58%] rotate-[-24deg] rounded-full border-t-2 border-dashed border-sky-300/80" />
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2 rounded-xl border p-2" style={{ borderColor: cardBorder, backgroundColor: cardBg }}>
              <span className="grid h-7 w-7 place-items-center rounded-lg" style={{ backgroundColor: dark ? 'rgba(125,211,252,0.15)' : 'rgba(44,169,240,0.15)', color: dark ? '#bae6fd' : '#0C86CC' }}>
                <Bike size={14} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[8px] font-semibold" style={{ color: dark ? 'rgba(255,255,255,0.9)' : '#05080B' }}>Aqua Drift</p>
                <p className="text-[7px]" style={{ color: dark ? 'rgba(255,255,255,0.45)' : 'rgba(5,8,11,0.45)' }}>Available now · ₹120/hr</p>
              </div>
              <span
                className="rounded-full px-1.5 py-0.5 text-[6px] font-bold"
                style={{ backgroundColor: 'rgba(163,230,53,0.2)', color: '#a3e635' }}
              >
                BOOK
              </span>
            </div>
          </>
        ) : null}

        {s.id === 'book' ? (
          <div className="mt-4 rounded-2xl border p-3" style={{ borderColor: cardBorder, backgroundColor: cardBg }}>
            <p className="text-[7px] font-bold uppercase tracking-[0.16em]" style={{ color: kickerColor }}>Book a ride</p>
            <p className="mt-1 font-display text-[15px] font-bold leading-tight" style={{ color: dark ? '#ffffff' : '#05080B' }}>Aqua Drift</p>
            <p className="text-[7px]" style={{ color: dark ? 'rgba(255,255,255,0.45)' : 'rgba(5,8,11,0.45)' }}>Single rider · ₹120/hr</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="font-display text-[11px] font-bold" style={{ color: dark ? '#ffffff' : '#05080B' }}>
                ₹120<span className="text-[8px] font-semibold">/hr</span>
              </span>
              <span
                className="rounded-full px-1.5 py-0.5 text-[6px] font-bold"
                style={{ backgroundColor: 'rgba(163,230,53,0.2)', color: '#a3e635' }}
              >
                BOOK
              </span>
            </div>
            <p className="mt-2 text-[7px]" style={{ color: dark ? 'rgba(255,255,255,0.45)' : 'rgba(5,8,11,0.45)' }}>Pay at pickup · no upfront payment</p>
          </div>
        ) : null}

        {s.id === 'trips' ? (
          <div className="mt-4 rounded-2xl border p-3" style={{ borderColor: cardBorder, backgroundColor: cardBg }}>
            <p className="text-[7px] font-bold uppercase tracking-[0.16em]" style={{ color: kickerColor }}>Ride history</p>
            <p className="mt-1 font-display text-[13px] font-bold leading-tight" style={{ color: dark ? '#ffffff' : '#05080B' }}>12 trips this month</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div className="rounded-xl border p-2" style={{ borderColor: cardBorder, backgroundColor: cardBg }}>
                <p className="font-display text-[11px] font-bold" style={{ color: dark ? '#ffffff' : '#05080B' }}>2h 41m</p>
                <p className="text-[6px] font-semibold uppercase tracking-[0.12em]" style={{ color: dark ? 'rgba(255,255,255,0.45)' : 'rgba(5,8,11,0.45)' }}>Riding</p>
              </div>
              <div className="rounded-xl border p-2" style={{ borderColor: cardBorder, backgroundColor: cardBg }}>
                <p className="font-display text-[11px] font-bold" style={{ color: dark ? '#ffffff' : '#05080B' }}>184 km</p>
                <p className="text-[6px] font-semibold uppercase tracking-[0.12em]" style={{ color: dark ? 'rgba(255,255,255,0.45)' : 'rgba(5,8,11,0.45)' }}>Distance</p>
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-auto pt-3">
          <div className="grid grid-cols-4 gap-1 rounded-2xl border p-1" style={{ borderColor: tabBorder, backgroundColor: tabBg }}>
            {[Compass, Navigation, CalendarDays, UserRound].map((Icon, index) => (
              <span key={index} className={`grid h-6 place-items-center rounded-lg ${index === 0 ? activeTab : tabColor}`}>
                <Icon size={11} />
              </span>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

interface PhoneMockupProps {
  reduced: boolean;
  tilt: MotionValue<number>;
  theme: PhoneTheme;
  scrollProgress: MotionValue<number>;
}

function PhoneMockup({ reduced, tilt, theme, scrollProgress }: PhoneMockupProps) {
  const screenFloat = useTransform(scrollProgress, [APP_SECTION_START, APP_SECTION_END], [0, PHONE_SCREEN_COUNT - 1]);
  const [screen, setScreen] = useState(0);
  useMotionValueEvent(screenFloat, 'change', (value) => {
    setScreen(Math.max(0, Math.min(PHONE_SCREEN_COUNT - 1, Math.round(value))));
  });
  const dark = theme === 'dark';
  const shadowX = useTransform(tilt, (t) => (t < 0 ? -4 : 4) * Math.min(1, Math.abs(t) / 6));
  const shadowY = useTransform(tilt, (t) => Math.abs(t) * 0.6);

  return (
    <div className="relative mx-auto w-[158px] sm:w-[206px] lg:w-[224px]" style={{ perspective: 1000, contain: 'layout style' }} aria-hidden="true">
      <motion.div
        className={`absolute -inset-6 rounded-full bg-aqua/25 blur-3xl ${reduced ? '' : 'animate-pulse-glow'}`}
        style={reduced ? undefined : { x: shadowX, y: shadowY }}
      />
      <motion.div
        className={`relative aspect-[9/18.6] rounded-[2.2rem] border-[5px] p-1.5 shadow-[0_32px_90px_rgba(2,20,40,0.55)] ${
          dark ? 'border-pearl/80 bg-[#050b14]' : 'border-[#D8E4F0] bg-white'
        }`}
        style={{ transformStyle: 'preserve-3d', rotateY: reduced ? 0 : tilt, rotateX: reduced ? 0 : 2 }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[1.7rem]" style={{ transformStyle: 'preserve-3d' }}>
          <motion.div className="absolute inset-0" animate={{ opacity: dark ? 1 : 0 }} transition={{ duration: 0.45, ease: 'easeInOut' }}>
            <PhoneScreenBody screen={screen} dark />
          </motion.div>
          <motion.div className="absolute inset-0" animate={{ opacity: dark ? 0 : 1 }} transition={{ duration: 0.45, ease: 'easeInOut' }}>
            <PhoneScreenBody screen={screen} dark={false} />
          </motion.div>
        </div>
      </motion.div>
      <div
        className={`absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-3 py-1 font-display text-[8px] font-bold uppercase tracking-[0.2em] backdrop-blur-md ${
          dark ? 'border-sky-300/25 bg-midnight/80 text-lime' : 'border-sky-300/25 bg-white/80 text-sky-deep'
        }`}
      >
        Live on Android
      </div>
    </div>
  );
}

function AppSectionContent({ reduced, tilt, scrollProgress }: { reduced: boolean; tilt: MotionValue<number>; scrollProgress: MotionValue<number> }) {
  const [device, setDevice] = useState<Device>('desktop');
  const [installOpen, setInstallOpen] = useState(false);
  const [theme, setTheme] = useState<PhoneTheme>('dark');
  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    const agent = navigator.userAgent || '';
    const ios =
      /iPhone|iPad|iPod/i.test(agent) ||
      (/Macintosh/i.test(agent) && navigator.maxTouchPoints > 1 && 'ontouchend' in document);
    setDevice(/Android/i.test(agent) ? 'android' : ios ? 'ios' : 'desktop');
  }, []);

  const qrCard = (
    <div className="flex h-[208px] w-[168px] flex-col items-center justify-center rounded-[1.75rem] bg-white p-3 shadow-[inset_0_0_0_1px_rgba(5,8,11,0.08)]">
      <div className="flex justify-center">
        <QRCode value={APK_URL} size={120} level="M" bgColor="#ffffff" fgColor="#05080B" />
      </div>
    </div>
  );

  return (
    <div
      className="pointer-events-auto mx-auto w-full overflow-hidden rounded-[1.75rem] border border-lime/20 bg-midnight/85 shadow-[0_30px_120px_rgba(0,0,0,0.38)] backdrop-blur-2xl"
      style={{ contain: 'layout style' }}
    >
      <div className="grid gap-8 p-6 sm:p-9 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-12">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/5 px-3.5 py-1.5 font-display text-[9px] font-bold uppercase tracking-[0.28em] text-lime">
            <Smartphone size={12} aria-hidden="true" /> VELORA mobile · Android
          </p>
          <h2
            id="get-app-title"
            className="mt-4 font-display text-[clamp(1.9rem,4.6vw,3.2rem)] font-bold leading-[1.04] tracking-[-0.045em] text-pearl"
          >
            Get the VELORA app
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-pearl/65 sm:text-base">
            Your next ride, one tap away. Book, track and manage every VELORA trip from your pocket.
          </p>

          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3 rounded-2xl border border-white/10 bg-panel/50 p-3.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-lime/20 bg-lime/10 text-lime">
                  <Icon size={15} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-xs font-bold text-pearl">{title}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-pearl/55">{text}</p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a href={APK_URL} className="btn-neon relative inline-flex items-center gap-2" aria-label="Download APK from GitHub Releases">
              <ArrowDownToLine size={16} aria-hidden="true" /> Download APK
            </a>

            {device === 'desktop' ? (
              <div className="flex items-center gap-4">
                {qrCard}
                <div>
                  <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-pearl">Scan to download</p>
                  <p className="mt-1 text-[10px] text-pearl/50">Opens the latest APK from GitHub</p>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setQrOpen((value) => !value)}
                aria-expanded={qrOpen}
                className="focus-ring rounded-full border border-white/15 px-4 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.16em] text-pearl/70 hover:border-lime/40 hover:text-lime"
              >
                {qrOpen ? 'Hide QR' : 'Show QR'}
              </button>
            )}

            {qrOpen && device !== 'desktop' ? qrCard : null}

            <span className="font-display text-[10px] font-semibold uppercase tracking-[0.18em] text-pearl/45">Android 7.0+</span>
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="cursor-not-allowed rounded-full border border-white/15 px-3.5 py-2 font-display text-[10px] font-semibold uppercase tracking-[0.16em] text-pearl/40 opacity-70"
            >
              iOS coming soon
            </button>
          </div>
          <p className="mt-3 text-[11px] text-pearl/45">Direct APK from GitHub Releases · no app store required.</p>

          <div className="mt-6 rounded-2xl border border-white/10 bg-panel/45 p-4">
            <ReleaseDetails />
          </div>

          <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-panel/35">
            <button
              type="button"
              onClick={() => setInstallOpen((value) => !value)}
              aria-expanded={installOpen}
              aria-controls="velora-install-steps"
              className="focus-ring flex w-full items-center justify-between gap-3 px-4 py-3 text-left font-display text-xs font-bold uppercase tracking-[0.14em] text-pearl/75 hover:text-lime"
            >
              How to install
              <ChevronDown size={16} className={`shrink-0 transition-transform ${installOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
            </button>
            <AnimatePresence initial={false}>
              {installOpen ? (
                <motion.div
                  id="velora-install-steps"
                  key="install-steps"
                  initial={reduced ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={reduced ? undefined : { height: 0, opacity: 0 }}
                  transition={{ duration: reduced ? 0 : 0.28, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <ol className="space-y-2 border-t border-white/10 px-4 py-4 text-[12px] leading-relaxed text-pearl/60">
                    <li><span className="font-bold text-lime">1.</span> Download the APK using the button above.</li>
                    <li><span className="font-bold text-lime">2.</span> Open the downloaded file from your notifications or Files app.</li>
                    <li><span className="font-bold text-lime">3.</span> If asked, allow <strong className="font-semibold text-pearl/80">Install unknown apps</strong> for your browser or file manager.</li>
                    <li><span className="font-bold text-lime">4.</span> Tap Install, then open VELORA and sign in.</li>
                  </ol>
                  <p className="border-t border-white/10 px-4 py-3 text-[11px] text-pearl/45">Requires Android 7.0 or newer. The permission prompt only appears the first time.</p>
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        <div className="flex flex-col items-center justify-center gap-7">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Switch to light app theme' : 'Switch to dark app theme'}
              className="focus-ring grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-panel/60 text-pearl/70 transition-colors hover:border-lime/40 hover:text-lime"
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <span className="font-display text-[9px] font-bold uppercase tracking-[0.24em] text-pearl/45">App theme</span>
          </div>
          <PhoneMockup reduced={reduced} tilt={tilt} theme={theme} scrollProgress={scrollProgress} />
        </div>
      </div>
    </div>
  );
}

function StaticGetAppSection() {
  const reduced = useReducedMotion() ?? false;
  const tilt = useMotionValue(0);
  const scrollProgress = useMotionValue(0);
  return (
    <section id="get-the-app" aria-labelledby="get-app-title" className="container-shell relative z-10 pb-28">
      <AppSectionContent reduced={reduced} tilt={tilt} scrollProgress={scrollProgress} />
    </section>
  );
}

function ScrollLinkedGetAppSection({ rootRef }: { rootRef: RefObject<HTMLDivElement> }) {
  const reduced = useReducedMotion() ?? false;
  const [active, setActive] = useState(false);
  const scrollProgress = useMotionValue(0);

  useEffect(() => {
    const update = () => {
      const root = rootRef.current;
      if (!root) return;
      const rootTop = root.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, root.offsetHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, (window.scrollY - rootTop) / scrollable));
      scrollProgress.set(progress);
      const inBand = progress >= APP_SECTION_START - 0.01 && progress <= APP_SECTION_END + 0.01;
      setActive((current) => (current === inBand ? current : inBand));
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [rootRef, scrollProgress]);

  const opacity = useTransform(
    scrollProgress,
    [APP_SECTION_START - 0.02, APP_SECTION_START + 0.015, APP_SECTION_END - 0.015, APP_SECTION_END],
    [0, 1, 1, 0],
  );
  const y = useTransform(
    scrollProgress,
    [APP_SECTION_START - 0.02, APP_SECTION_START + 0.03, APP_SECTION_END - 0.02, APP_SECTION_END],
    [36, 0, 0, -24],
  );
  const scale = useTransform(scrollProgress, [APP_SECTION_START - 0.02, APP_SECTION_START + 0.03], [0.98, 1]);
  const tilt = useTransform(scrollProgress, [APP_SECTION_START, APP_SECTION_PROGRESS, APP_SECTION_END], [-6, 6, -6]);

  useEffect(() => {
    if (window.location.hash !== '#get-the-app') return undefined;
    const timer = window.setTimeout(scrollToAppSection, 150);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <>
      <span
        id="get-the-app"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 block"
        style={{ top: `${APP_SECTION_START * 100}%` }}
      />
      <AnimatePresence>
        {active ? (
          <motion.section
            key="get-app-overlay"
            aria-labelledby="get-app-title"
            className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center overflow-hidden px-3 py-20 sm:px-5"
            style={{ opacity: reduced ? 1 : opacity }}
          >
            <motion.div
              className="pointer-events-auto max-h-full w-full max-w-6xl overflow-y-auto overscroll-contain"
              style={{ y: reduced ? 0 : y, scale: reduced ? 1 : scale }}
            >
              <AppSectionContent reduced={reduced} tilt={tilt} scrollProgress={scrollProgress} />
            </motion.div>
          </motion.section>
        ) : null}
      </AnimatePresence>
    </>
  );
}

interface GetAppSectionProps {
  /** When provided, the section is revealed just before the final 3D CTA chapter. */
  rootRef?: RefObject<HTMLDivElement>;
}

/** Phase 6: premium app download section with a CSS-only 3D phone. */
export function GetAppSection({ rootRef }: GetAppSectionProps) {
  const [ready, setReady] = useState(!rootRef);

  useEffect(() => {
    if (!rootRef || ready) return undefined;
    let frame = 0;
    const check = () => {
      if (rootRef.current) {
        setReady(true);
        return;
      }
      frame = window.requestAnimationFrame(check);
    };
    check();
    return () => window.cancelAnimationFrame(frame);
  }, [rootRef, ready]);

  if (!rootRef) return <StaticGetAppSection />;
  if (!ready) return null;
  return <ScrollLinkedGetAppSection rootRef={rootRef} />;
}
