import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

type Subject = 'General question' | 'Fleet question' | 'Booking support' | 'Partnership';

interface ContactForm {
  name: string;
  email: string;
  subject: Subject;
  message: string;
}

type FormErrors = Partial<Record<'name' | 'email' | 'message', string>>;

const emptyForm: ContactForm = {
  name: '',
  email: '',
  subject: 'General question',
  message: '',
};

const subjects: Subject[] = ['General question', 'Fleet question', 'Booking support', 'Partnership'];

const details = [
  { icon: Mail, label: 'Email', value: 'hello@velora.city', href: 'mailto:hello@velora.city' },
  { icon: Phone, label: 'Phone', value: '+1 (415) 555-0148', href: 'tel:+14155550148' },
  { icon: MapPin, label: 'Pickup point', value: 'Pier 7, San Francisco, CA' },
  { icon: Clock, label: 'Hours', value: 'Daily · 7:00 – 21:00' },
];

function validate(form: ContactForm): FormErrors {
  const errors: FormErrors = {};
  if (!form.name.trim()) errors.name = 'Please tell us your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = 'Enter a valid email address.';
  if (form.message.trim().length < 10) errors.message = 'Please add a little more detail (at least 10 characters).';
  return errors;
}

export function ContactPage() {
  const toast = useAppStore((state) => state.toast);
  const [form, setForm] = useState<ContactForm>(emptyForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [reference, setReference] = useState<string | null>(null);

  const update = <K extends keyof ContactForm>(key: K, value: ContactForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const id = `VL-${Date.now().toString(36).toUpperCase()}`;
    const entry = { ...form, reference: id, submittedAt: new Date().toISOString() };

    let history: unknown[] = [];
    try {
      const raw = localStorage.getItem('velora_contact_messages');
      if (raw) history = JSON.parse(raw) as unknown[];
    } catch {
      history = [];
    }
    localStorage.setItem('velora_contact_messages', JSON.stringify([...history, entry]));

    setReference(id);
    setForm(emptyForm);
    toast('Message received. We will reply by email.', 'success');
  };

  return (
    <div className="relative pb-24 pt-28">
      <section className="container-shell">
        <p className="font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime">Contact us</p>
        <h1 className="mt-5 max-w-4xl font-display text-[clamp(2.6rem,6vw,4.8rem)] font-bold leading-[0.98] tracking-[-0.05em]">
          Questions? <span className="text-gradient">We ride alongside you.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-relaxed text-white/60 sm:text-lg">
          Reach the team before your ride, during it, or after. Booking support is answered fastest when you include your reservation reference.
        </p>
      </section>

      <section className="container-shell mt-14 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-5">
          <div className="glass rounded-4xl p-7">
            <h2 className="font-display text-xl font-bold">Find us</h2>
            <div className="mt-6 space-y-5">
              {details.map(({ icon: Icon, label, value, href }) => {
                const content = (
                  <>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lime/10 text-lime">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block font-display text-[10px] font-bold uppercase tracking-[0.22em] text-white/40">{label}</span>
                      <span className="mt-1 block text-sm text-white/75">{value}</span>
                    </span>
                  </>
                );
                return href ? (
                  <a key={label} href={href} className="focus-ring flex items-center gap-4 rounded-xl transition-colors hover:text-lime">
                    {content}
                  </a>
                ) : (
                  <div key={label} className="flex items-center gap-4">{content}</div>
                );
              })}
            </div>
          </div>

          <div className="rounded-4xl border border-lime/25 bg-lime/5 p-7">
            <h3 className="font-display text-lg font-bold">Already booked?</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/55">
              Your pickup details and reservation reference live in your account.
            </p>
            <Link to="/account/bookings" className="focus-ring mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white/75 hover:border-lime/50 hover:text-lime">
              View my rides <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="glass rounded-4xl p-7 sm:p-9">
          {reference ? (
            <div role="status" className="flex min-h-[28rem] flex-col items-center justify-center text-center">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-lime/15 text-lime">
                <CheckCircle2 size={30} aria-hidden="true" />
              </span>
              <h2 className="mt-6 font-display text-2xl font-bold">Message received</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/55">
                Thanks for reaching out. We reply within one business day. Keep this reference handy if you contact us again.
              </p>
              <div className="mt-6 rounded-full border border-lime/30 bg-lime/5 px-5 py-2 font-display text-xs font-bold uppercase tracking-[0.18em] text-lime">
                {reference}
              </div>
              <button
                type="button"
                onClick={() => setReference(null)}
                className="focus-ring mt-8 rounded-full border border-white/20 px-6 py-2.5 text-sm text-white/70 hover:border-lime/50 hover:text-lime"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <h2 className="font-display text-2xl font-bold">Send a message</h2>
              <p className="mt-2 text-sm text-white/50">We usually respond within one business day.</p>

              <div className="mt-8 grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-white/55">Name</label>
                  <input
                    id="contact-name"
                    name="name"
                    autoComplete="name"
                    value={form.name}
                    onChange={(event) => update('name', event.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    className="focus-ring mt-2 w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 py-3 text-sm text-pearl placeholder:text-white/30"
                    placeholder="Alex Rivera"
                  />
                  {errors.name && <p id="contact-name-error" className="mt-2 text-xs text-orange">{errors.name}</p>}
                </div>
                <div>
                  <label htmlFor="contact-email" className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-white/55">Email</label>
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) => update('email', event.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    className="focus-ring mt-2 w-full rounded-xl border border-white/15 bg-white/[0.03] px-4 py-3 text-sm text-pearl placeholder:text-white/30"
                    placeholder="alex@example.com"
                  />
                  {errors.email && <p id="contact-email-error" className="mt-2 text-xs text-orange">{errors.email}</p>}
                </div>
              </div>

              <div className="mt-5">
                <label htmlFor="contact-subject" className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-white/55">Subject</label>
                <select
                  id="contact-subject"
                  name="subject"
                  value={form.subject}
                  onChange={(event) => update('subject', event.target.value as Subject)}
                  className="focus-ring mt-2 w-full rounded-xl border border-white/15 bg-panel px-4 py-3 text-sm text-pearl"
                >
                  {subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
                </select>
              </div>

              <div className="mt-5">
                <label htmlFor="contact-message" className="font-display text-[10px] font-bold uppercase tracking-[0.2em] text-white/55">Message</label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={6}
                  value={form.message}
                  onChange={(event) => update('message', event.target.value)}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                  className="focus-ring mt-2 w-full resize-none rounded-xl border border-white/15 bg-white/[0.03] px-4 py-3 text-sm text-pearl placeholder:text-white/30"
                  placeholder="Tell us what you need..."
                />
                {errors.message && <p id="contact-message-error" className="mt-2 text-xs text-orange">{errors.message}</p>}
              </div>

              <button type="submit" className="btn-neon mt-7 inline-flex items-center gap-2">
                Send message <Send size={15} aria-hidden="true" />
              </button>
              <p className="mt-4 text-xs leading-relaxed text-white/35">
                Prefer email? Write to <a className="text-lime underline decoration-lime/40 underline-offset-2" href="mailto:hello@velora.city">hello@velora.city</a>.
              </p>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
