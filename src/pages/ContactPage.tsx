import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Mail, MapPin, Phone, Send } from 'lucide-react';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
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
    <div className="page-shell pb-24 pt-32">
      <section className="container-shell">
        <div className="section-intro max-w-4xl">
          <p className="eyebrow">Contact us</p>
          <h1 className="display-xl ink">Questions? <span className="text-gradient">We ride alongside you.</span></h1>
          <p className="lede">
            Reach the team before your ride, during it, or after. Booking support is answered fastest
            when you include your reservation reference.
          </p>
        </div>

        <div className="contact-layout">
          <div className="space-y-5">
            <section className="info-card">
              <h2 className="mb-6">Find us</h2>
              <div className="space-y-5">
                {details.map(({ icon: Icon, label, value, href }) => {
                  const content = (
                    <>
                      <span className="principle-icon"><Icon size={18} aria-hidden="true" /></span>
                      <span>
                        <span className="block font-display text-[10px] font-bold uppercase tracking-[0.22em] text-ink-muted">{label}</span>
                        <span className="mt-1 block text-sm ink">{value}</span>
                      </span>
                    </>
                  );
                  return href ? (
                    <a key={label} href={href} className="focus-ring flex items-center gap-4 rounded-xl transition-colors hover:text-sky">
                      {content}
                    </a>
                  ) : (
                    <div key={label} className="flex items-center gap-4">{content}</div>
                  );
                })}
              </div>
            </section>

            <section className="info-card">
              <h2 className="text-lg">Already booked?</h2>
              <p className="mt-2 text-sm text-ink-muted">
                Your pickup details and reservation reference live in your account.
              </p>
              <Link to="/account/bookings" className="btn-line mt-5">
                View my rides <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </section>
          </div>

          <section className="info-card contact-form-card">
            {reference ? (
              <div role="status" className="flex min-h-[28rem] flex-col items-center justify-center text-center">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-sky/10 text-sky">
                  <CheckCircle2 size={30} aria-hidden="true" />
                </span>
                <h2 className="mt-6 font-display text-2xl font-bold ink">Message received</h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
                  Thanks for reaching out. Keep this reference handy if you contact us again.
                </p>
                <div className="mt-6 rounded-full border border-sky/30 bg-sky/5 px-5 py-2 font-display text-xs font-bold uppercase tracking-[0.18em] text-sky-deep">
                  {reference}
                </div>
                <button type="button" onClick={() => setReference(null)} className="btn-line mt-8">
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <h2 className="font-display text-2xl font-bold ink">Send a message</h2>
                <p className="mt-2 text-sm text-ink-muted">We reply by email.</p>

                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  <Input
                    id="contact-name"
                    label="Name"
                    autoComplete="name"
                    value={form.name}
                    onChange={(event) => update('name', event.target.value)}
                    aria-invalid={Boolean(errors.name)}
                    error={errors.name}
                    placeholder="Alex Rivera"
                  />
                  <Input
                    id="contact-email"
                    type="email"
                    label="Email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) => update('email', event.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    error={errors.email}
                    placeholder="alex@example.com"
                  />
                </div>

                <div className="mt-5">
                  <Select
                    id="contact-subject"
                    label="Subject"
                    value={form.subject}
                    onChange={(event) => update('subject', event.target.value as Subject)}
                  >
                    {subjects.map((subject) => <option key={subject} value={subject}>{subject}</option>)}
                  </Select>
                </div>

                <div className="mt-5">
                  <Textarea
                    id="contact-message"
                    label="Message"
                    rows={6}
                    value={form.message}
                    onChange={(event) => update('message', event.target.value)}
                    aria-invalid={Boolean(errors.message)}
                    error={errors.message}
                    placeholder="Tell us what you need..."
                  />
                </div>

                <Button type="submit" className="mt-7 inline-flex items-center gap-2">
                  Send message <Send size={15} aria-hidden="true" />
                </Button>
                <p className="mt-4 text-xs text-ink-muted">
                  Prefer email? Write to <a className="font-semibold text-sky-deep underline underline-offset-2" href="mailto:hello@velora.city">hello@velora.city</a>.
                </p>
              </form>
            )}
          </section>
        </div>
      </section>
    </div>
  );
}
