import { Link } from 'react-router-dom';
import { ArrowRight, Bike as BikeIcon, ShieldCheck, Sparkles, Zap } from 'lucide-react';
import { CHAPTERS } from './ChapterText';
import { GetAppSection } from '../../components/mobile/GetAppSection';

const frameBars: Array<{
  left: string;
  top: string;
  width: string;
  rotate: number;
  glow?: boolean;
}> = [
  { left: '23%', top: '72%', width: '26%', rotate: 9 },
  { left: '40%', top: '45%', width: '25%', rotate: 70 },
  { left: '40%', top: '45%', width: '27%', rotate: -3, glow: true },
  { left: '48%', top: '78%', width: '30%', rotate: -52 },
  { left: '66%', top: '43%', width: '23%', rotate: 60 },
  { left: '23%', top: '72%', width: '26%', rotate: -46 },
];

const wheelStyle = {
  background: 'conic-gradient(from 210deg, #38BDF8, #7DD3FC, #1E293B, #0F172A, #38BDF8)',
};

const spokeStyle = {
  background:
    'radial-gradient(circle, #0B0B14 0 16%, transparent 17%), repeating-conic-gradient(from 0deg, rgba(245,247,255,0.12) 0deg 6deg, transparent 6deg 30deg)',
};

function BikePoster() {
  return (
    <div aria-hidden="true" className="relative mx-auto aspect-[3/2] w-full max-w-3xl select-none">
      <div className="absolute inset-[8%] rounded-full bg-violet/25 blur-[70px]" />
      <div className="absolute left-[8%] top-[43%] aspect-square w-[38%] rounded-full p-[5px] shadow-[0_0_40px_rgba(0,229,255,0.45)]" style={wheelStyle}>
        <div className="h-full w-full rounded-full border border-pearl/20 bg-midnight" style={spokeStyle} />
      </div>
      <div className="absolute right-[8%] top-[43%] aspect-square w-[38%] rounded-full p-[5px] shadow-[0_0_40px_rgba(198,255,0,0.4)]" style={wheelStyle}>
        <div className="h-full w-full rounded-full border border-pearl/20 bg-midnight" style={spokeStyle} />
      </div>

      {frameBars.map((bar, index) => (
        <div
          key={index}
          className={`absolute h-[3px] rounded-full ${
            bar.glow
              ? 'bg-lime shadow-[0_0_18px_3px_rgba(198,255,0,0.65)]'
              : 'bg-gradient-to-r from-pearl/80 via-aqua/60 to-violet/60'
          }`}
          style={{
            left: bar.left,
            top: bar.top,
            width: bar.width,
            transform: `rotate(${bar.rotate}deg)`,
            transformOrigin: 'left center',
          }}
        />
      ))}

      <div className="absolute left-[60%] top-[38%] h-[3px] w-[14%] rotate-[-14deg] rounded-full bg-pearl/80" style={{ transformOrigin: 'left center' }} />
      <div className="absolute left-[37%] top-[40%] h-[4px] w-[9%] rotate-[8deg] rounded-full bg-pearl/70" style={{ transformOrigin: 'left center' }} />
      <div className="absolute inset-x-[10%] bottom-[13%] h-px bg-gradient-to-r from-transparent via-aqua/70 to-transparent shadow-[0_0_20px_4px_rgba(0,229,255,0.35)]" />
      <div className="absolute left-[44%] top-[70%] h-4 w-4 rounded-full border-2 border-lime bg-midnight shadow-[0_0_18px_rgba(198,255,0,0.8)]" />
    </div>
  );
}

export function StaticFallback() {
  const storyChapters = CHAPTERS.slice(1, 7);

  return (
    <div className="relative overflow-hidden bg-midnight text-pearl">
      <section className="relative flex min-h-[100svh] items-center overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-mesh" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-40 top-1/4 h-[36rem] w-[36rem] rounded-full bg-violet/20 blur-[120px]" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-[32rem] w-[32rem] rounded-full bg-lime/10 blur-[120px]" aria-hidden="true" />

        <div className="container-shell relative z-10 grid items-center gap-12 py-24 lg:grid-cols-2">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/5 px-4 py-2 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime">
              <Sparkles size={13} aria-hidden="true" /> The Light-Line collection
            </div>
            <h1 className="font-display text-[clamp(3rem,7vw,6rem)] font-bold leading-[0.94] tracking-[-0.05em]">
              Ride the Future <span className="text-gradient">of the City.</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-white/65 sm:text-lg">
              A cinematic machine, engineered for the way cities move. Explore the collection, choose your finish and book a ride in minutes.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link to="/bikes" className="btn-neon inline-flex items-center gap-2">
                Explore fleet <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <a href="#chapters" className="focus-ring inline-flex items-center rounded-full border border-white/20 px-7 py-3 font-display text-sm font-bold uppercase tracking-wider text-white/80 transition-colors hover:border-aqua/60 hover:text-aqua">
                See the story
              </a>
            </div>
            <div className="mt-14 flex flex-wrap gap-x-10 gap-y-4 border-t border-white/10 pt-6 font-display text-xs uppercase tracking-[0.2em] text-white/40">
              <span><span className="mr-2 text-xl font-bold text-pearl">03</span>Machines</span>
              <span><span className="mr-2 text-xl font-bold text-pearl">05</span>Finishes</span>
              <span><span className="mr-2 text-xl font-bold text-pearl">100%</span>Light-Line</span>
            </div>
          </div>
          <div className="relative">
            <BikePoster />
            <p className="mt-2 text-center font-display text-[10px] font-bold uppercase tracking-[0.3em] text-white/30">
              VELORA · Light-Line study 01
            </p>
          </div>
        </div>
      </section>

      <section id="chapters" aria-labelledby="chapters-title" className="container-shell relative z-10 py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime">The collection</p>
            <h2 id="chapters-title" className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-5xl">
              Six chapters. One continuous ride.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-white/50">
            From the first precision part to the last neon mile, every detail has a purpose.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {storyChapters.map((chapter) => (
            <article key={chapter.id} className="glass flex h-full flex-col rounded-3xl p-7 transition-colors duration-300 hover:border-lime/30">
              <div className="flex items-center justify-between font-display text-[10px] font-bold uppercase tracking-[0.25em] text-white/35">
                <span>{chapter.number} / 08</span>
                <span className="text-lime">{chapter.label}</span>
              </div>
              <h3 className="mt-8 font-display text-2xl font-bold leading-tight tracking-tight">
                {chapter.titleLines.join(' ')}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-white/55">{chapter.body}</p>
              <p className="mt-auto pt-7 font-display text-[10px] font-bold uppercase tracking-[0.2em] text-aqua/70">
                {chapter.spec}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="benefits-title" className="container-shell relative z-10 pb-24">
        <h2 id="benefits-title" className="sr-only">What every rental includes</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          {[
            { icon: Zap, title: 'Ready when you are', text: 'Pick your bike and time. We prepare it before you arrive.' },
            { icon: ShieldCheck, title: 'Pay at pickup', text: 'No upfront payment. Cancel free before your rental starts.' },
            { icon: BikeIcon, title: 'Built for the city', text: 'A lock, a helmet and roadside support come with every ride.' },
          ].map((item) => (
            <div key={item.title} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <item.icon size={20} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-bold">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/50">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <GetAppSection />

      <section aria-labelledby="book-title" className="container-shell relative z-10 pb-28">
        <div className="relative overflow-hidden rounded-4xl border border-lime/20 bg-gradient-to-br from-lime/[0.08] via-transparent to-violet/20 px-8 py-20 text-center">
          <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime">The city is yours</p>
          <h2 id="book-title" className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-6xl">
            Your City. Your Ride.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-white/60">
            Book your VELORA and take the Light-Line out tonight.
          </p>
          <Link to="/bikes" className="btn-neon mt-9 inline-flex items-center gap-2">
            Book Your Ride <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
