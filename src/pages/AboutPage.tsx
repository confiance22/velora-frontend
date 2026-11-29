import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Bike, Gauge, ShieldCheck, Sparkles } from 'lucide-react';

const stats = [
  { value: '03', label: 'Machines in the fleet' },
  { value: '05', label: 'Signature finishes' },
  { value: '60s', label: 'Average pickup time' },
  { value: '$0', label: 'Due at booking' },
];

const principles = [
  {
    icon: Sparkles,
    title: 'Light-Line by design',
    body: 'Every frame is shaped around visibility, balance and a clean silhouette. Nothing decorative survives without a purpose.',
  },
  {
    icon: Gauge,
    title: 'Honest performance',
    body: 'We publish real ranges, real weights and real rental rates. You choose the ride with the facts in front of you.',
  },
  {
    icon: ShieldCheck,
    title: 'Support that shows up',
    body: 'A lock, a helmet and roadside help are included. If your plan changes, cancel free before the rental starts.',
  },
];

const steps = [
  { number: '01', title: 'Explore in 3D', body: 'Spin the bike, inspect the details and switch finishes before you commit.' },
  { number: '02', title: 'Pick your time', body: 'Choose hourly or daily rental. Your spot is held with no upfront payment.' },
  { number: '03', title: 'Ride out', body: 'Collect your machine, get fitted, and go. We handle the rest.' },
];

export function AboutPage() {
  return (
    <div className="relative pb-24 pt-28">
      <section className="container-shell">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="max-w-4xl"
        >
          <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime">About VELORA</p>
          <h1 className="mt-5 font-display text-[clamp(2.6rem,6vw,5rem)] font-bold leading-[0.98] tracking-[-0.05em]">
            Built for the way cities <span className="text-gradient">actually move.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/60 sm:text-lg">
            VELORA started with a simple question: why does renting a great bike still feel like filling out paperwork? We rebuilt the experience around clarity, craft and the five minutes before a ride — not the checkout form.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link to="/bikes" className="btn-neon inline-flex items-center gap-2">
              Explore the fleet <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link
              to="/contact"
              className="focus-ring inline-flex items-center rounded-full border border-white/20 px-7 py-3 font-display text-sm font-bold uppercase tracking-wider text-white/75 transition-colors hover:border-lime/50 hover:text-lime"
            >
              Talk to us
            </Link>
          </div>
        </motion.div>

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="glass rounded-3xl p-6">
              <div className="font-display text-4xl font-bold text-lime">{stat.value}</div>
              <div className="mt-2 text-sm text-white/55">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="container-shell mt-24 grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime">Our point of view</p>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            A better ride starts before the pedals turn.
          </h2>
          <p className="mt-5 text-sm leading-relaxed text-white/55">
            We treat the handoff as part of the product. Bikes are prepared, checked and waiting. Rates are shown up front. The 3D configurator lets you see the exact finish you will pick up, so there are no surprises at the counter.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-white/55">
            The result is a rental that feels considered from the first scroll to the last mile — premium without the friction.
          </p>
          <div className="mt-8 inline-flex items-center gap-3 rounded-full border border-lime/30 bg-lime/5 px-5 py-2.5 text-xs text-lime">
            <Bike size={15} aria-hidden="true" /> Designed for city riders, by city riders
          </div>
        </div>

        <div className="grid gap-5">
          {principles.map(({ icon: Icon, title, body }) => (
            <article key={title} className="glass flex gap-5 rounded-3xl p-6 transition-colors duration-300 hover:border-lime/30">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-lime/10 text-lime">
                <Icon size={20} aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-display text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{body}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="container-shell mt-24">
        <div className="rounded-4xl border border-white/10 bg-panel/50 p-8 backdrop-blur-2xl sm:p-12">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime">The experience</p>
              <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">Three steps. Zero friction.</h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-white/50">
              From browsing to riding, the whole flow is built to stay out of your way.
            </p>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.number} className="relative rounded-3xl border border-white/10 bg-white/[0.02] p-6">
                <span className="font-display text-5xl font-bold text-white/10">{step.number}</span>
                <h3 className="mt-4 font-display text-lg font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-shell mt-24 flex flex-col items-start justify-between gap-6 rounded-4xl border border-lime/25 bg-lime/5 p-8 sm:flex-row sm:items-center sm:p-10">
        <div>
          <h2 className="font-display text-2xl font-bold sm:text-3xl">Ready to see what the fuss is about?</h2>
          <p className="mt-2 text-sm text-white/55">Pick a machine and book your first ride in under a minute.</p>
        </div>
        <Link to="/bikes" className="btn-neon inline-flex items-center gap-2">
          Browse bikes <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}
