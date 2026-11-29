import type { SubmitHandler } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bike as BikeIcon, ShieldCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card } from '../components/ui/Card';
import { useLogin, useRegister } from '../hooks/useApi';
import { useAppStore } from '../store/useAppStore';
import { errorMessage } from '../lib/api';

const schema = z.object({
  fullName: z.string().optional(),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  phone: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const navigate = useNavigate();
  const location = useLocation();
  const setAuth = useAppStore((s) => s.setAuth);
  const toast = useAppStore((s) => s.toast);
  const login = useLogin();
  const register = useRegister();
  const from = (location.state as { from?: string } | null)?.from;

  const {
    register: field,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '', fullName: '', phone: '' },
  });

  const onSubmit: SubmitHandler<FormValues> = async (values) => {
    try {
      const result = isLogin
        ? await login.mutateAsync({ email: values.email, password: values.password })
        : await register.mutateAsync({
            email: values.email,
            password: values.password,
            fullName: values.fullName || values.email.split('@')[0],
            phone: values.phone,
          });
      setAuth(result.token, result.user);
      toast(isLogin ? 'Welcome back.' : 'Account created. Welcome to VELORA!', 'success');

      const requested = from && from !== '/' && from !== '/login' && from !== '/register' ? from : '';
      let destination = requested;
      if (requested.startsWith('/admin') && result.user.role !== 'ADMIN') {
        destination = '/account';
      } else if (!requested) {
        destination = result.user.role === 'ADMIN' ? '/admin' : '/account';
      }

      navigate(destination, { replace: true });
    } catch (error) {
      toast(errorMessage(error), 'error');
    }
  };

  const pending = login.isPending || register.isPending;

  return (
    <div className="container-shell grid min-h-screen items-center gap-12 pt-28 pb-16 lg:grid-cols-2">
      <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} className="max-w-lg">
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-lime/30 bg-lime/5 px-4 py-2 font-display text-[10px] font-bold uppercase tracking-[0.3em] text-lime">
          <ShieldCheck size={13} /> Secure access
        </div>
        <h1 className="font-display text-5xl font-bold leading-tight tracking-tight sm:text-6xl">
          {isLogin ? <>Welcome <span className="text-gradient">back.</span></> : <>Join the <span className="text-gradient">ride.</span></>}
        </h1>
        <p className="mt-5 text-base leading-relaxed text-white/55">
          {isLogin
            ? 'Sign in to manage your bookings and configure your next ride.'
            : 'Create an account to book bikes in seconds. No card needed — pay at pickup.'}
        </p>
        <div className="mt-10 hidden space-y-4 lg:block">
          {['Interactive 3D bike configurator', 'Best-rate pricing, always', 'Free cancellation before pickup'].map((item) => (
            <div key={item} className="flex items-center gap-3 text-sm text-white/60">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-lime/10 text-lime"><BikeIcon size={14} /></span>
              {item}
            </div>
          ))}
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}>
        <Card className="mx-auto max-w-md p-8">
          <h2 className="mb-7 font-display text-2xl font-bold">{isLogin ? 'Sign in' : 'Create your account'}</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {!isLogin && (
              <Input id="fullName" label="Full name" autoComplete="name" placeholder="Alex Rivera" error={errors.fullName?.message} {...field('fullName')} />
            )}
            <Input id="email" type="email" label="Email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...field('email')} />
            <Input id="password" type="password" label="Password" autoComplete={isLogin ? 'current-password' : 'new-password'} placeholder="••••••••" error={errors.password?.message} {...field('password')} />
            {!isLogin && (
              <Input id="phone" label="Phone (optional)" autoComplete="tel" placeholder="+1 555 0100" error={errors.phone?.message} {...field('phone')} />
            )}
            <Button type="submit" size="lg" className="w-full" loading={pending}>
              {isLogin ? 'Sign in' : 'Create account'}
            </Button>
          </form>
          <p className="mt-7 text-center text-sm text-white/45">
            {isLogin ? "Don't have an account? " : 'Already riding with us? '}
            <Link to={isLogin ? '/register' : '/login'} className="font-semibold text-lime hover:underline">
              {isLogin ? 'Register' : 'Sign in'}
            </Link>
          </p>
          {isLogin && (
            <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-xs text-white/40">
              <strong className="text-white/60">Demo:</strong> admin@velora.com / Admin@123 · demo@velora.com / Rider@123
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  );
}
