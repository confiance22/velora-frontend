import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Gauge, MapPin, Rotate3D } from 'lucide-react';
import { Loader } from '../components/ui/Loader';
import { GLBConfigurator } from '../components/three/GLBConfigurator';
import { useBike } from '../hooks/useApi';
import { BRAND_COLORS } from '../data/catalog';
import { finishImage, finishLabel, finishForColor } from '../data/film';
import { setRouteMode } from '../experience/scrollState';

const humanize = (key: string) =>
  key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (char) => char.toUpperCase());

function colorOptionsOf(bike: { colorOptions?: string[] } | undefined): string[] {
  return bike && Array.isArray(bike.colorOptions) ? bike.colorOptions : [];
}

export function BikeDetailsPage() {
  const { id } = useParams();
  const { data: bike, isLoading, isError } = useBike(id);
  const [color, setColor] = useState('#5CC8FF');
  const [viewerReady, setViewerReady] = useState(false);
  const handleViewerStatus = useCallback(
    (status: 'loading' | 'ready' | 'failed') => setViewerReady(status === 'ready'),
    [],
  );

  useEffect(() => {
    setRouteMode('detail');
    return () => setRouteMode('passive');
  }, []);

  useEffect(() => {
    if (bike) setColor(colorOptionsOf(bike)[0] ?? '#5CC8FF');
  }, [bike]);

  if (isLoading) return <Loader label="Loading bike" />;
  if (isError || !bike) {
    return (
      <div className="container-shell py-40 text-center">
        <p className="font-display text-2xl font-bold ink">Bike not found.</p>
        <Link className="btn-ink mt-6 inline-flex" to="/bikes">Back to fleet</Link>
      </div>
    );
  }

  const availableColors = colorOptionsOf(bike);
  const known = BRAND_COLORS.filter((option) => availableColors.includes(option.hex));
  const colors = known.length
    ? known
    : availableColors.length
      ? availableColors.map((hex) => ({ name: finishLabel(hex), hex }))
      : [{ name: finishLabel('#5CC8FF'), hex: '#5CC8FF' }];
  const specs = Object.entries(bike.specs ?? {});
  const poster = finishImage(color);

  return (
    <div className="page-shell pb-24 pt-28">
      <div className="container-shell">
        <nav aria-label="Breadcrumb" className="breadcrumb">
          <Link to="/">Home</Link><span>/</span>
          <Link to="/bikes">Fleet</Link><span>/</span>
          <span>{bike.name}</span>
        </nav>

        <div className="detail-layout">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="viewer-panel"
          >
            <div className="viewer-head">
              <span className={`status-chip ${bike.status === 'AVAILABLE' ? 'is-available' : ''}`}>
                {String(bike.status ?? 'available').toLowerCase()}
              </span>
              <span className="viewer-hint"><Rotate3D size={14} aria-hidden="true" /> {viewerReady ? 'Drag to inspect' : 'Still preview'}</span>
            </div>
            <GLBConfigurator
              color={color}
              accent="#5CC8FF"
              poster={poster}
              onStatus={handleViewerStatus}
            />
            <div className="viewer-foot">
              <span>{bike.type} · {finishLabel(color)}</span>
              <span>{viewerReady ? 'Live 3D · Blender hero model' : 'Rendered still · 3D unavailable'}</span>
            </div>
          </motion.div>

          <div className="detail-info">
            <div>
              <p className="eyebrow">{bike.type} · Light-Line series</p>
              <h1 className="display-lg ink">{bike.name}</h1>
              <p className="lede mt-4">{bike.description}</p>
            </div>

            <section className="info-card" aria-labelledby="finish-title">
              <div className="card-heading">
                <h2 id="finish-title">Frame color</h2>
                <span>{finishLabel(color)}</span>
              </div>
              <div className="swatch-row">
                {colors.map((option) => {
                  const selected = option.hex.toLowerCase() === color.toLowerCase();
                  return (
                    <button
                      key={option.hex}
                      type="button"
                      aria-label={`${option.name} frame`}
                      aria-pressed={selected}
                      onClick={() => setColor(option.hex)}
                      className={`swatch ${selected ? 'is-selected' : ''}`}
                      style={{ background: option.hex }}
                    >
                      {selected && <Check size={15} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              <p className="mt-4 text-xs text-ink-muted">
                Rendered finish: {finishForColor(color)} · accent #5CC8FF
              </p>
            </section>

            <section className="info-card" aria-labelledby="spec-title">
              <h2 id="spec-title" className="mb-5">Specifications</h2>
              <dl className="spec-grid">
                {specs.map(([key, value]) => (
                  <div key={key}>
                    <dt>{humanize(key)}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="booking-card" aria-label="Booking">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="font-display text-4xl font-bold ink">
                    ${bike.pricePerHour}<span className="text-sm font-normal text-ink-muted">/hour</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">${bike.pricePerDay} per day</p>
                </div>
                <Gauge size={28} className="text-sky" aria-hidden="true" />
              </div>
              <Link to={`/book/${bike.id}`} state={{ color }} className="btn-ink mt-6 w-full">
                Book this ride <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <p className="mt-4 flex items-center justify-center gap-2 text-xs text-ink-muted">
                <MapPin size={13} aria-hidden="true" /> Pay at pickup
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
