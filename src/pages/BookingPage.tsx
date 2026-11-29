import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock3, PartyPopper, Bike as BikeIcon } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Loader } from '../components/ui/Loader';
import { useBike, useCreateBooking } from '../hooks/useApi';
import { useAppStore } from '../store/useAppStore';
import { errorMessage } from '../lib/api';
import type { Booking } from '../types';

const stepLabels = ['Date & time', 'Review', 'Confirmed'];

function toLocalInput(date: Date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function readLocalBookings(): Booking[] {
  try {
    return JSON.parse(localStorage.getItem('velora_local_bookings') ?? '[]') as Booking[];
  } catch {
    return [];
  }
}

export function BookingPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: bike, isLoading } = useBike(id);
  const { user, toast } = useAppStore();
  const createBooking = useCreateBooking();

  const now = useMemo(() => new Date(Date.now() + 3600_000), []);
  const [start, setStart] = useState(toLocalInput(now));
  const [end, setEnd] = useState(toLocalInput(new Date(now.getTime() + 3 * 3600_000)));
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [localBooking, setLocalBooking] = useState<Booking | null>(null);

  const hours = useMemo(() => {
    const diff = (new Date(end).getTime() - new Date(start).getTime()) / 3600_000;
    return Number.isFinite(diff) ? Math.max(0, diff) : 0;
  }, [start, end]);

  const quote = useMemo(() => {
    if (!bike) return { hours: 0, hourly: 0, daily: 0, total: 0 };
    const hourly = bike.pricePerHour * hours;
    const days = Math.max(1, Math.ceil(hours / 24));
    const daily = bike.pricePerDay * days;
    return { hours, hourly, daily, total: Math.min(hourly, daily) };
  }, [bike, hours]);

  if (isLoading) return <Loader label="Preparing your booking" />;
  if (!bike) return <div className="container-shell py-40 text-center">Bike not found. <Link className="text-lime" to="/bikes">Back to fleet</Link></div>;

  const validate = () => {
    if (!start || !end) return 'Choose both a pickup and return time.';
    if (new Date(end).getTime() <= new Date(start).getTime()) return 'Return time must be after pickup.';
    if (new Date(start).getTime() < Date.now() - 60_000) return 'Pickup time cannot be in the past.';
    return '';
  };

  const confirm = async () => {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    const toBackendDateTime = (value: string) => (value.length === 16 ? `${value}:00` : value);
    const payload = {
      bikeId: bike.id,
      startTime: toBackendDateTime(start),
      endTime: toBackendDateTime(end),
    };
    try {
      const booking = await createBooking.mutateAsync(payload);
      setLocalBooking(booking);
      toast('Booking confirmed. See you on the road!', 'success');
    } catch (apiError) {
      // Offline demo mode: keep the flow usable when the API is not running.
      const fallback: Booking = {
        id: Date.now(),
        bike,
        user: user ?? undefined,
        startTime: payload.startTime,
        endTime: payload.endTime,
        totalPrice: quote.total,
        status: 'CONFIRMED',
        createdAt: new Date().toISOString(),
      };
      const bookings = [...readLocalBookings(), fallback];
      localStorage.setItem('velora_local_bookings', JSON.stringify(bookings));
      setLocalBooking(fallback);
      toast(`Saved in offline demo mode (${errorMessage(apiError)}).`, 'info');
    }
    setStep(2);
  };

  const success = step === 2 && localBooking;

  return (
    <div className="container-shell min-h-screen pt-28 pb-20">
      <button type="button" onClick={() => navigate(-1)} className="focus-ring mb-8 flex items-center gap-2 rounded text-sm text-white/50 hover:text-lime">
        <ArrowLeft size={15} /> Back to bike
      </button>

      {/* Stepper */}
      <div className="mb-12 flex items-center justify-center gap-3 sm:gap-8">
        {stepLabels.map((label, index) => (
          <div key={label} className="flex items-center gap-3 sm:gap-8">
            <div className="flex items-center gap-2">
              <span className={`grid h-8 w-8 place-items-center rounded-full font-display text-xs font-bold ${index <= step ? 'bg-lime text-midnight' : 'border border-white/20 text-white/40'}`}>
                {index < step ? <Check size={15} /> : index + 1}
              </span>
              <span className={`hidden font-display text-xs font-semibold uppercase tracking-widest sm:inline ${index === step ? 'text-lime' : 'text-white/40'}`}>{label}</span>
            </div>
            {index < stepLabels.length - 1 && <span className={`h-px w-8 sm:w-20 ${index < step ? 'bg-lime' : 'bg-white/15'}`} />}
          </div>
        ))}
      </div>

      {success ? (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto max-w-2xl text-center">
          <div className="relative mx-auto mb-8 h-36 w-full overflow-hidden">
            {Array.from({ length: 22 }, (_, i) => (
              <motion.span
                key={i}
                initial={{ opacity: 1, y: -20, x: `${(i * 47) % 100}%` }}
                animate={{ opacity: 0, y: 160, x: `${(i * 47 + 30) % 100}%`, rotate: 360 }}
                transition={{ duration: 2.4, delay: (i % 6) * 0.12, ease: 'easeIn' }}
                className="absolute top-0 h-2 w-2 rounded-sm"
                style={{ background: ['#7DD3FC', '#0F172A', '#38BDF8', '#1E293B'][i % 4] }}
              />
            ))}
            <motion.div
              initial={{ x: -140 }}
              animate={{ x: '110%' }}
              transition={{ duration: 3.2, ease: 'linear', repeat: Infinity, repeatDelay: 1 }}
              className="absolute bottom-3 text-lime"
            >
              <BikeIcon size={46} />
            </motion.div>
          </div>
          <PartyPopper size={42} className="mx-auto mb-5 text-lime" />
          <h1 className="font-display text-4xl font-bold sm:text-5xl">You're booked.</h1>
          <p className="mt-4 text-white/55">{bike.name} is reserved for you. Details are in My rides.</p>
          <Card className="mx-auto mt-8 max-w-md p-6 text-left">
            <div className="flex justify-between border-b border-white/10 pb-3 text-sm"><span className="text-white/45">Pickup</span><span>{new Date(localBooking.startTime).toLocaleString()}</span></div>
            <div className="flex justify-between border-b border-white/10 py-3 text-sm"><span className="text-white/45">Return</span><span>{new Date(localBooking.endTime).toLocaleString()}</span></div>
            <div className="flex justify-between pt-3 font-display font-bold"><span>Total</span><span className="text-lime">${localBooking.totalPrice}</span></div>
          </Card>
          <div className="mt-9 flex flex-wrap justify-center gap-4">
            <Link to="/account/bookings" className="btn-neon">View my rides</Link>
            <Link to="/bikes" className="focus-ring rounded-full border border-white/20 px-7 py-3 text-sm hover:border-lime/50 hover:text-lime">Browse more bikes</Link>
          </div>
        </motion.div>
      ) : (
        <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <Card className="p-7">
            <h2 className="font-display text-2xl font-bold">When do you want to ride?</h2>
            <p className="mt-2 text-sm text-white/50">Prices are calculated by the server as the best of hourly and daily rates.</p>
            <div className="mt-8 space-y-5">
              <Input label="Pickup date & time" type="datetime-local" value={start} min={toLocalInput(new Date())} onChange={(event) => { setStart(event.target.value); setStep(0); }} />
              <Input label="Return date & time" type="datetime-local" value={end} min={start} onChange={(event) => { setEnd(event.target.value); setStep(0); }} />
              {error && <p className="rounded-xl border border-orange/40 bg-orange/10 p-3 text-sm text-orange">{error}</p>}
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-xs text-white/50">
                <Clock3 size={16} className="text-lime" />
                {hours > 0 ? `${hours.toFixed(1)} hours selected · pay at pickup · free cancellation before start` : 'Choose your times to see the estimate.'}
              </div>
            </div>
            <Button className="mt-8 w-full" size="lg" onClick={() => { const problem = validate(); if (problem) setError(problem); else { setError(''); setStep(1); } }}>
              Review booking <ArrowRight size={16} />
            </Button>
          </Card>

          <div className="space-y-6">
            <Card className="overflow-hidden">
              <div className="relative h-48 bg-gradient-to-br from-violet/30 via-midnight to-aqua/20">
                <div className="absolute inset-0 grid place-items-center">
                  <BikeIcon size={80} className="text-white/15" strokeWidth={0.8} />
                </div>
                <span className="absolute left-5 top-5 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime">{bike.type}</span>
              </div>
              <div className="p-6">
                <h3 className="font-display text-2xl font-bold">{bike.name}</h3>
                <p className="mt-2 text-sm text-white/50">{bike.description}</p>
              </div>
            </Card>
            <Card glow className="p-6">
              <div className="mb-5 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-widest text-white/70">
                <CalendarDays size={16} className="text-lime" /> Price summary
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-white/55"><span>Hourly rate</span><span>${bike.pricePerHour} × {hours.toFixed(1)}</span></div>
                <div className="flex justify-between text-white/55"><span>Daily rate</span><span>${bike.pricePerDay} × {Math.max(1, Math.ceil(hours / 24))}</span></div>
                <div className="flex justify-between text-white/55"><span>Hourly total</span><span>${quote.hourly.toFixed(2)}</span></div>
                <div className="flex justify-between text-white/55"><span>Daily total</span><span>${quote.daily.toFixed(2)}</span></div>
                <div className="mt-4 flex items-end justify-between border-t border-white/10 pt-4">
                  <span className="font-display font-bold">Best price</span>
                  <span className="font-display text-3xl font-bold text-lime">${quote.total.toFixed(2)}</span>
                </div>
              </div>
              {step === 1 ? (
                <Button className="mt-7 w-full" size="lg" loading={createBooking.isPending} onClick={confirm}>
                  Confirm & pay at pickup
                </Button>
              ) : (
                <div className="mt-7 rounded-xl border border-white/10 p-4 text-center text-xs text-white/40">
                  Review the details, then confirm on the next step.
                </div>
              )}
              <p className="mt-4 text-center text-[11px] text-white/35">No online payment. No surprises.</p>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
