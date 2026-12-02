import type { SubmitHandler } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CircleDot } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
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
    <div className="auth-shell">
      <div className="auth-visual" aria-hidden="true">
        <div className="auth-visual-inner">
          <p className="eyebrow">Light-Line series</p>
          <h1 className="display-md">
            {isLogin ? <>Welcome <span className="text-gradient">back.</span></> : <>Join the <span className="text-gradient">ride.</span></>}
          </h1>
          <p className="lede mt-5">
            {isLogin
              ? 'Sign in to manage your bookings and configure your next ride.'
              : 'Create an account to book bikes in seconds. Pay at pickup.'}
          </p>
          <img src="/finishes/sky.webp" alt="" className="auth-bike" />
          <div className="auth-visual-foot">
            <CircleDot size={15} aria-hidden="true" />
            <span>One line. One bike. Every ride.</span>
          </div>
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="auth-panel"
      >
        <div className="auth-card">
          <p className="eyebrow">{isLogin ? 'Account access' : 'New account'}</p>
          <h2 className="mt-3 font-display text-3xl font-bold ink">{isLogin ? 'Sign in' : 'Create your account'}</h2>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
            {!isLogin && (
              <Input id="fullName" label="Full name" autoComplete="name" placeholder="Alex Rivera" error={errors.fullName?.message} {...field('fullName')} />
            )}
            <Input id="email" type="email" label="Email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...field('email')} />
            <Input id="password" type="password" label="Password" autoComplete={isLogin ? 'current-password' : 'new-password'} placeholder="••••••••" error={errors.password?.message} {...field('password')} />
            {!isLogin && (
              <Input id="phone" label="Phone (optional)" autoComplete="tel" placeholder="+1 555 0100" error={errors.phone?.message} {...field('phone')} />
            )}
            <Button type="submit" size="lg" className="w-full" loading={pending}>
              {isLogin ? 'Sign in' : 'Create account'} <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </form>
          <p className="mt-7 text-center text-sm text-ink-muted">
            {isLogin ? "Don't have an account? " : 'Already riding with us? '}
            <Link to={isLogin ? '/register' : '/login'} className="font-semibold text-sky-deep hover:underline">
              {isLogin ? 'Register' : 'Sign in'}
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
