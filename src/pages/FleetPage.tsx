import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, SlidersHorizontal, Search } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Loader';
import { useBikes, type BikeFilters } from '../hooks/useApi';
import { accentForBike, BRAND_COLORS, variantForBike } from '../data/catalog';
import { experienceState, setRouteMode } from '../experience/scrollState';
import { useExperienceStore } from '../experience/store';
import type { Bike, BikeType } from '../types';

const types: Array<{ value: BikeType | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All bikes' },
  { value: 'CITY', label: 'City' },
  { value: 'MOUNTAIN', label: 'Mountain' },
  { value: 'ELECTRIC', label: 'Electric' },
];

function BikeGlyph({ color, variant }: { color: string; variant: 'city' | 'mountain' | 'electric' }) {
  const rear = variant === 'mountain' ? 48 : 52;
  return (
    <svg viewBox="0 0 240 120" role="img" aria-label={`${variant} bike silhouette`} className="h-full w-full">
      <defs>
        <radialGradient id={`glow-${variant}`} cx="50%" cy="55%" r="55%">
          <stop offset="0%" stopColor={color} stopOpacity="0.4" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="240" height="120" fill={`url(#glow-${variant})`} />
      <g fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="58" cy="82" r={rear} opacity="0.9" />
        <circle cx="182" cy="82" r={rear} opacity="0.9" />
        <circle cx="58" cy="82" r={rear - 8} opacity="0.25" />
        <circle cx="182" cy="82" r={rear - 8} opacity="0.25" />
        <path d="M58 82 L105 82 L134 46 L120 40 L58 82 Z" />
        <path d="M105 82 L134 46 L182 82" />
        <path d="M134 46 L146 27 L164 25" />
        <path d="M120 40 L112 28 L96 28" />
        <path d="M105 82 L96 96 M114 96 L120 82" />
        <path d="M174 24 L190 24" strokeWidth="3" />
      </g>
      <g stroke="#FFFFFF" strokeWidth="1" opacity="0.45">
        {Array.from({ length: 12 }, (_, index) => {
          const angle = (index / 12) * Math.PI * 2;
          return (
            <line
              key={index}
              x1={182 + Math.cos(angle) * 6}
              y1={82 + Math.sin(angle) * 6}
              x2={182 + Math.cos(angle) * (rear - 9)}
              y2={82 + Math.sin(angle) * (rear - 9)}
            />
          );
        })}
      </g>
    </svg>
  );
}

export function FleetPage() {
  const [filters, setFilters] = useState<BikeFilters>({ type: 'ALL', status: 'ALL', page: 0, size: 12 });
  const [search, setSearch] = useState('');
  const { data: bikes = [], isLoading } = useBikes(filters);
  const setDetailVariant = useExperienceStore((state) => state.setDetailVariant);
  const setDetailColor = useExperienceStore((state) => state.setDetailColor);

  useEffect(() => {
    setRouteMode('fleet');
    return () => setRouteMode('passive');
  }, []);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return bikes;
    return bikes.filter((bike) => `${bike.name} ${bike.description} ${bike.type}`.toLowerCase().includes(term));
  }, [bikes, search]);

  const setFilter = (patch: Partial<BikeFilters>) => setFilters((current) => ({ ...current, ...patch }));

  const focusBike = (bike: Bike) => {
    const variant = variantForBike(bike);
    const color = bike.colorOptions[0] ?? accentForBike(bike);
    setDetailVariant(variant);
    setDetailColor(color);
    experienceState.detailVariant = variant;
    experienceState.detailColor = color;
  };

  return (
    <div className="relative min-h-screen pt-28">
      <div className="container-shell relative z-10">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl">
          <div className="font-display text-xs font-bold uppercase tracking-[0.35em] text-lime">The collection</div>
          <h1 className="mt-4 font-display text-5xl font-bold tracking-tight sm:text-7xl">Find your <span className="text-gradient">light-line.</span></h1>
          <p className="mt-5 text-base text-white/55">Six machines, three personalities. The 3D showroom behind this grid responds as you explore.</p>
        </motion.div>

        <div className="glass relative z-20 mt-12 flex flex-col gap-5 rounded-3xl p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {types.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => setFilter({ type: type.value })}
                className={`focus-ring rounded-full px-5 py-2.5 text-xs font-semibold transition-all ${filters.type === type.value ? 'bg-lime text-midnight shadow-glow' : 'border border-white/10 text-white/60 hover:border-lime/40 hover:text-lime'}`}
              >
                {type.label}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search bikes"
                aria-label="Search bikes"
                className="focus-ring w-full rounded-full border border-white/10 bg-white/5 py-2.5 pl-9 pr-4 text-sm placeholder:text-white/30 sm:w-44"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-white/50">
              <SlidersHorizontal size={14} />
              <select
                aria-label="Availability filter"
                value={filters.status ?? 'ALL'}
                onChange={(event) => setFilter({ status: event.target.value })}
                className="focus-ring rounded-full border border-white/10 bg-panel px-3 py-2.5 text-xs text-white/75"
              >
                <option value="ALL">Any availability</option>
                <option value="AVAILABLE">Available</option>
                <option value="MAINTENANCE">Maintenance</option>
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs text-white/50">
              Color
              <select
                aria-label="Color filter"
                value={filters.color ?? ''}
                onChange={(event) => setFilter({ color: event.target.value || undefined })}
                className="focus-ring rounded-full border border-white/10 bg-panel px-3 py-2.5 text-xs text-white/75"
              >
                <option value="">All colors</option>
                {BRAND_COLORS.map((color) => (
                  <option key={color.hex} value={color.hex}>{color.name}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="relative z-10 mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-[440px]" />)
            : visible.map((bike) => {
                const variant = variantForBike(bike);
                const accent = accentForBike(bike);
                return (
                  <motion.article
                    layout
                    key={bike.id}
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.35 }}
                    onMouseEnter={() => focusBike(bike)}
                    onFocus={() => focusBike(bike)}
                    className="group relative h-[440px] overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl hover:border-lime/40"
                  >
                    <div className="absolute inset-0 m-6 opacity-90 transition-transform duration-700 group-hover:scale-105">
                      <BikeGlyph color={accent} variant={variant} />
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-5">
                      <Badge tone={bike.status}>{bike.status}</Badge>
                      <span className="rounded-full border border-white/10 bg-midnight/70 px-3 py-1 font-display text-[10px] uppercase tracking-widest text-white/60 backdrop-blur">{bike.type}</span>
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-midnight via-midnight/85 to-transparent p-6 pt-24">
                      <h2 className="font-display text-2xl font-bold">{bike.name}</h2>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/50">{bike.description}</p>
                      <div className="mt-4 flex items-end justify-between">
                        <div>
                          <div className="font-display text-xl font-bold text-lime">${bike.pricePerHour}<span className="text-xs font-normal text-white/40">/hr</span></div>
                          <div className="text-[11px] text-white/40">${bike.pricePerDay} per day</div>
                        </div>
                        <Link to={`/bikes/${bike.id}`} className="pointer-events-auto focus-ring inline-flex items-center gap-2 rounded-full border border-lime/40 px-4 py-2 text-xs font-bold text-lime hover:bg-lime hover:text-midnight">
                          Configure <ArrowRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
        </div>

        {!isLoading && visible.length === 0 && (
          <div className="py-24 text-center">
            <p className="font-display text-2xl">No bikes match those filters.</p>
            <Button className="mt-6" onClick={() => { setFilters({ type: 'ALL', status: 'ALL' }); setSearch(''); }}>Clear filters</Button>
          </div>
        )}
      </div>
    </div>
  );
}
