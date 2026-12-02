import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, Search, SlidersHorizontal } from 'lucide-react';
import { useBikes, type BikeFilters } from '../hooks/useApi';
import { BRAND_COLORS } from '../data/catalog';
import { finishImage, finishLabel } from '../data/film';
import { setRouteMode } from '../experience/scrollState';
import type { BikeType } from '../types';

const TYPES: Array<{ value: BikeType | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All bikes' },
  { value: 'CITY', label: 'City' },
  { value: 'MOUNTAIN', label: 'Mountain' },
  { value: 'ELECTRIC', label: 'Electric' },
];

export function FleetPage() {
  const [filters, setFilters] = useState<BikeFilters>({ type: 'ALL', status: 'ALL' });
  const [search, setSearch] = useState('');
  const { data: bikes = [], isLoading } = useBikes(filters);

  useEffect(() => {
    setRouteMode('fleet');
    return () => setRouteMode('passive');
  }, []);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return bikes;
    return bikes.filter((bike) =>
      `${bike.name} ${bike.description} ${bike.type}`.toLowerCase().includes(term),
    );
  }, [bikes, search]);

  const patch = (next: Partial<BikeFilters>) =>
    setFilters((current) => ({ ...current, ...next }));

  return (
    <div className="page-shell">
      <section className="container-shell pt-32">
        <div className="section-intro">
          <p className="eyebrow">The collection</p>
          <h1 className="display-xl ink">Find your <span className="text-gradient">light-line.</span></h1>
          <p className="lede">
            Three personalities, one shared design language. Filter the fleet, then open any bike
            to inspect the finish in 3D.
          </p>
        </div>

        <div className="filter-bar" role="search" aria-label="Fleet filters">
          <div className="filter-pills">
            {TYPES.map((type) => (
              <button
                key={type.value}
                type="button"
                onClick={() => patch({ type: type.value })}
                aria-pressed={filters.type === type.value}
                className={`filter-pill ${filters.type === type.value ? 'is-active' : ''}`}
              >
                {type.label}
              </button>
            ))}
          </div>
          <div className="filter-tools">
            <label className="search-field">
              <Search size={16} aria-hidden="true" />
              <span className="sr-only">Search bikes</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search bikes"
              />
            </label>
            <label className="select-field">
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span className="sr-only">Availability</span>
              <select
                value={filters.status ?? 'ALL'}
                onChange={(event) => patch({ status: event.target.value })}
              >
                <option value="ALL">Any availability</option>
                <option value="AVAILABLE">Available</option>
                <option value="MAINTENANCE">Maintenance</option>
              </select>
            </label>
            <label className="select-field">
              <span className="sr-only">Color</span>
              <select
                value={filters.color ?? ''}
                onChange={(event) => patch({ color: event.target.value || undefined })}
              >
                <option value="">All colors</option>
                {BRAND_COLORS.map((color) => (
                  <option key={color.hex} value={color.hex}>{color.name}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="fleet-grid">
          {isLoading
            ? Array.from({ length: 6 }, (_, index) => <div key={index} className="fleet-skeleton" />)
            : visible.map((bike, index) => (
                <motion.article
                  key={bike.id}
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: Math.min(index * 0.035, 0.21) }}
                  className="fleet-card"
                >
                  <div className="fleet-media">
                    <img
                      src={finishImage(bike.colorOptions[0])}
                      alt={`${bike.name} in ${finishLabel(bike.colorOptions[0])}`}
                      loading="lazy"
                    />
                    <span className={`status-chip ${bike.status === 'AVAILABLE' ? 'is-available' : ''}`}>
                      {bike.status.toLowerCase()}
                    </span>
                    <span className="type-chip">{bike.type}</span>
                  </div>
                  <div className="fleet-card-body">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h2>{bike.name}</h2>
                        <p>{bike.description}</p>
                      </div>
                      <Link to={`/bikes/${bike.id}`} className="icon-link" aria-label={`Inspect ${bike.name}`}>
                        <ArrowUpRight size={18} aria-hidden="true" />
                      </Link>
                    </div>
                    <div className="fleet-price">
                      <span>${bike.pricePerHour}<small>/hr</small></span>
                      <span className="text-ink-muted">${bike.pricePerDay} / day</span>
                      <Link to={`/bikes/${bike.id}`} className="btn-line btn-sm">
                        Configure <ArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </motion.article>
              ))}
        </div>

        {!isLoading && visible.length === 0 && (
          <div className="empty-state">
            <p className="font-display text-2xl font-bold ink">No bikes match those filters.</p>
            <button
              type="button"
              className="btn-ink mt-6"
              onClick={() => {
                setFilters({ type: 'ALL', status: 'ALL' });
                setSearch('');
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
