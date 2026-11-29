import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Gauge, Leaf, MapPin, RotateCcw } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Card } from '../components/ui/Card';
import { Loader } from '../components/ui/Loader';
import { useBike } from '../hooks/useApi';
import { BRAND_COLORS, variantForBike } from '../data/catalog';
import { experienceState, setRouteMode } from '../experience/scrollState';
import { useExperienceStore } from '../experience/store';
import type { HotspotId } from '../components/three/BikeModel';

const HOTSPOT_COPY: Record<HotspotId, string> = {
  frame: 'Tapered, flattened-oval tubes and an S-curved top tube keep the silhouette sculptural without adding weight.',
  wheel: 'An inset emissive ring sits on each rim side wall — a halo that blooms beautifully after dark.',
  saddle: 'A perforated, sculpted saddle floats above a thin carbon seatpost, with an emissive tail-light strip.',
  drivetrain: 'The anodized turbine chainring has five swept cutouts and a simplified 44-tooth outer edge.',
  handlebar: 'Ergonomic ribbed grips, slim brake levers and neatly routed cables meet a minimal cylinder headset cap.',
  battery: 'An oversized hexagonal down tube hides the battery; five emissive segments show the charge level.',
};

const HOTSPOT_BANDS: Array<{ id: HotspotId; start: number; end: number }> = [
  { id: 'wheel', start: 0.08, end: 0.25 },
  { id: 'saddle', start: 0.25, end: 0.42 },
  { id: 'drivetrain', start: 0.42, end: 0.59 },
  { id: 'handlebar', start: 0.59, end: 0.75 },
  { id: 'battery', start: 0.75, end: 0.9 },
];

const humanize = (key: string) => key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (char) => char.toUpperCase());

export function BikeDetailsPage() {
  const { id } = useParams();
  const { data: bike, isLoading, isError } = useBike(id);
  const [frameColor, setFrameColor] = useState<string | undefined>();
  const setDetailVariant = useExperienceStore((state) => state.setDetailVariant);
  const setDetailColor = useExperienceStore((state) => state.setDetailColor);
  const activeHotspot = useExperienceStore((state) => state.activeHotspot);
  const setActiveHotspot = useExperienceStore((state) => state.setActiveHotspot);
  const storeFrameColor = useExperienceStore((state) => state.frameColor);
  const setStoreFrameColor = useExperienceStore((state) => state.setFrameColor);

  useEffect(() => {
    setRouteMode('detail');
    return () => {
      setRouteMode('passive');
      setActiveHotspot(null);
    };
  }, [setActiveHotspot]);

  useEffect(() => {
    if (!bike) return;
    const variant = variantForBike(bike);
    const color = bike.colorOptions[0] ?? '#38BDF8';
    setDetailVariant(variant);
    setDetailColor(color);
    setFrameColor(color);
    setStoreFrameColor(color);
    experienceState.detailVariant = variant;
    experienceState.detailColor = color;
  }, [bike, setDetailColor, setDetailVariant, setStoreFrameColor]);

  useEffect(() => {
    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
      experienceState.progress = progress;
      const band = HOTSPOT_BANDS.find((entry) => progress >= entry.start && progress < entry.end);
      setActiveHotspot(band?.id ?? null);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [setActiveHotspot]);

  if (isLoading) return <Loader label="Spinning up the 3D viewer" />;
  if (isError || !bike) return <div className="container-shell py-40 text-center text-white/60">Bike not found. <Link className="text-lime" to="/bikes">Back to fleet</Link></div>;

  const current = frameColor ?? bike.colorOptions[0] ?? '#38BDF8';
  const colors = BRAND_COLORS.filter((color) => bike.colorOptions.includes(color.hex));
  const specs = Object.entries(bike.specs ?? {});
  const fact = specs[0]?.[1] ?? 'Light-Line Series';

  const selectColor = (hex: string) => {
    setFrameColor(hex);
    setStoreFrameColor(hex);
    setDetailColor(hex);
    experienceState.detailColor = hex;
  };

  return (
    <div className="relative min-h-screen pb-[42vh] pt-24">
      <div className="container-shell">
        <nav aria-label="Breadcrumb" className="mb-7 flex items-center gap-2 text-xs text-white/40">
          <Link to="/" className="hover:text-lime">Home</Link><span>/</span>
          <Link to="/bikes" className="hover:text-lime">Fleet</Link><span>/</span>
          <span className="text-white/70">{bike.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          {/* The persistent canvas supplies the viewer behind this transparent frame. */}
          <div className="relative h-[58vh] min-h-[440px] overflow-hidden rounded-4xl border border-white/10 bg-transparent">
            <div className="pointer-events-none absolute left-5 top-5 z-10 flex flex-col gap-2">
              <Badge tone={bike.status}>{bike.status}</Badge>
              <span className="w-fit rounded-full border border-white/10 bg-midnight/60 px-3 py-1 font-display text-[10px] uppercase tracking-widest text-white/50 backdrop-blur">{bike.type} · 3D VIEW</span>
            </div>
            <div className="pointer-events-none absolute bottom-5 left-5 z-10 flex items-center gap-2 text-[11px] text-white/40">
              <RotateCcw size={13} /> Scroll to inspect · tap a hotspot
            </div>
            {activeHotspot && (
              <motion.div
                key={activeHotspot}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-strong pointer-events-none absolute bottom-5 right-5 z-10 max-w-xs rounded-2xl p-4"
              >
                <div className="mb-1 font-display text-[10px] font-bold uppercase tracking-[0.25em] text-lime">{activeHotspot}</div>
                <p className="text-xs leading-relaxed text-white/65">{HOTSPOT_COPY[activeHotspot as HotspotId]}</p>
              </motion.div>
            )}
          </div>

          {/* Info + booking panel */}
          <div className="space-y-6">
            <div>
              <div className="font-display text-xs font-bold uppercase tracking-[0.3em] text-lime">{bike.type} · Light-Line series</div>
              <h1 className="mt-3 font-display text-5xl font-bold tracking-tight sm:text-6xl">{bike.name}</h1>
              <p className="mt-4 text-sm leading-relaxed text-white/55">{bike.description}</p>
            </div>

            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-sm font-bold uppercase tracking-widest text-white/70">Frame color</h2>
                <span className="text-xs text-white/40">Live 3D preview</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {colors.map((color) => (
                  <button
                    key={color.hex}
                    type="button"
                    aria-label={`${color.name} frame`}
                    aria-pressed={current === color.hex}
                    onClick={() => selectColor(color.hex)}
                    className={`focus-ring relative h-11 w-11 rounded-full border-2 transition-transform hover:scale-110 ${current === color.hex ? 'scale-110 border-lime' : 'border-white/20'}`}
                    style={{ background: color.hex, boxShadow: current === color.hex ? `0 0 20px ${color.hex}` : undefined }}
                  >
                    {current === color.hex && <Check size={16} className="absolute inset-0 m-auto text-midnight" />}
                  </button>
                ))}
              </div>
              <p className="mt-4 text-xs text-white/40">{colors.find((c) => c.hex === current)?.name ?? 'Custom'} · accent {bike.accentColor ?? current}</p>
            </Card>

            <Card className="p-6">
              <h2 className="mb-5 font-display text-sm font-bold uppercase tracking-widest text-white/70">Specifications</h2>
              <div className="grid grid-cols-2 gap-x-6 gap-y-4">
                {specs.map(([key, value]) => (
                  <div key={key} className="border-b border-white/[0.06] pb-3">
                    <div className="text-[10px] uppercase tracking-widest text-white/35">{humanize(key)}</div>
                    <div className="mt-1 font-display text-sm font-semibold">{value}</div>
                  </div>
                ))}
              </div>
            </Card>

            <Card glow className="sticky bottom-5 z-20 p-6">
              <div className="flex items-end justify-between">
                <div>
                  <div className="font-display text-4xl font-bold text-lime">${bike.pricePerHour}<span className="text-sm font-normal text-white/40">/hour</span></div>
                  <div className="mt-1 text-xs text-white/45">${bike.pricePerDay} per day · best rate calculated for you</div>
                </div>
                <Gauge size={26} className="text-lime/70" />
              </div>
              <Link to={`/book/${bike.id}`} state={{ color: storeFrameColor }} className="btn-neon mt-6 flex w-full items-center justify-center gap-2">
                Book this ride <ArrowRight size={16} />
              </Link>
              <div className="mt-4 flex items-center justify-center gap-5 text-[11px] text-white/40">
                <span className="flex items-center gap-1"><MapPin size={12} /> Pay at pickup</span>
                <span className="flex items-center gap-1"><Leaf size={12} /> Zero emissions</span>
                <span className="flex items-center gap-1">{fact}</span>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
