import { Link } from 'react-router-dom';
import { ArrowRight, CircleDot, Layers3, MoveUpRight, ScanLine } from 'lucide-react';

const principles = [
  {
    icon: CircleDot,
    title: 'One light signature',
    body: 'The Light-Line is the organising idea: a single continuous trace that gives the bike its identity and its visibility.',
  },
  {
    icon: Layers3,
    title: 'Integrated architecture',
    body: 'Battery, belt drive and illumination are designed into the frame rather than added after the silhouette is finished.',
  },
  {
    icon: ScanLine,
    title: 'Built from one source',
    body: 'The website film, app stills and 3D configurator all come from the same quality-gated Blender hero bike.',
  },
];

export function AboutPage() {
  return (
    <div className="page-shell pb-24 pt-32">
      <section className="container-shell">
        <div className="section-intro max-w-4xl">
          <p className="eyebrow">About VELORA</p>
          <h1 className="display-xl ink">Design that holds <span className="text-gradient">one line.</span></h1>
          <p className="lede">
            VELORA is a Light-Line bicycle study: a sculptural city platform, a precise set of
            details, and one consistent visual language across web and mobile.
          </p>
        </div>

        <div className="about-hero">
          <img src="/film/ONE/stills/detail.webp" alt="VELORA detail from the one-take film" />
          <div className="about-hero-copy">
            <span className="eyebrow">One take / detail</span>
            <h2>Every component earns its place.</h2>
            <p>Inside the down tube, along the drive side and around the cockpit, the design stays deliberate.</p>
          </div>
        </div>

        <div className="principle-grid">
          {principles.map(({ icon: Icon, title, body }) => (
            <article key={title} className="principle-card">
              <span className="principle-icon"><Icon size={20} aria-hidden="true" /></span>
              <h3>{title}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>

        <div className="about-split">
          <img src="/film/ONE/stills/profile.webp" alt="VELORA side profile from the one-take film" loading="lazy" />
          <div>
            <p className="eyebrow">One take / profile</p>
            <h2 className="display-md ink">The same bike, every angle.</h2>
            <p className="lede mt-5">
              The Light-Line, headlight and halo rims stay legible through the same studio move,
              so the story never leaves the bike you configure in the showroom.
            </p>
            <Link className="btn-ink mt-8" to="/bikes">
              Explore the fleet <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="closing-band">
          <span className="eyebrow">Next step</span>
          <h2 className="display-md">See the line up close.</h2>
          <Link className="btn-line btn-light mt-7" to="/bikes/1">
            Inspect a bike <MoveUpRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
