import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User, ShieldCheck, Boxes, UtensilsCrossed, Loader2, Sparkles, AlertTriangle } from 'lucide-react';
import { useAuth } from '@/data/auth-context';
import { Button, Input } from '@/components/ui/primitives';
import { SmartMediaImage } from '@/components/media/SmartMediaImage';

export function LoginPage() {
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/';

  const [mode, setMode] = useState<'LOGIN' | 'REGISTER'>('LOGIN');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('owner@rekhacaters.com');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const result =
      mode === 'LOGIN'
        ? await login(email.trim(), password)
        : await register(name.trim(), email.trim(), password);
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error ?? 'Authentication failed');
      return;
    }
    navigate(redirectTo, { replace: true });
  };

  const fillDemoOwner = () => {
    setMode('LOGIN');
    setEmail('owner@rekhacaters.com');
    setPassword('Admin@123');
    setError(null);
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-slate-50 dark:bg-slate-950 lg:grid-cols-12">
      {/* Left Visual Brand Showcase */}
      <div className="relative hidden overflow-hidden bg-navy lg:col-span-7 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <SmartMediaImage
          src="/images/veg-meals.jpg"
          alt="Enterprise catering culinary showcase"
          category="COMBO_MEAL"
          className="absolute inset-0 h-full w-full opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-navy-950/95 via-navy/90 to-navy-700/80" />

        <div className="relative z-10 flex items-center gap-3">
          <SmartMediaImage
            src="/images/rekha-logo.svg"
            alt="Rekha Caters Logo"
            category="COMPANY"
            fit="contain"
            className="h-12 w-12 rounded-xl bg-white p-1 shadow-lg"
          />
          <div>
            <p className="text-xl font-extrabold tracking-tight text-white">Rekha Caters</p>
            <p className="text-xs text-sky-200">AI-Powered Modular Catering ERP</p>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-6">
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white">
            Enterprise Catering Operations, Engineered for Clarity.
          </h1>
          <p className="text-sm leading-relaxed text-sky-100/85">
            Multi-company visual menus, live recipe costing, dynamic React Flow workflows, shortage-driven purchasing, and governed AI intelligence — unified in one secure platform.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            {[
              { src: '/images/chicken-biryani.jpg', label: 'Bulk Recipes & BOM' },
              { src: '/images/dosa.jpg', label: 'Visual Menus' },
              { src: '/images/idli.jpg', label: 'Daily Meal Planning' },
            ].map((card) => (
              <div key={card.label} className="overflow-hidden rounded-xl border border-white/15 bg-white/10 backdrop-blur-sm">
                <SmartMediaImage src={card.src} alt={card.label} category="TIFFIN" className="h-24 w-full" />
                <p className="px-2.5 py-2 text-[11px] font-semibold text-white">{card.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-sky-100">
            <Boxes className="h-3.5 w-3.5 text-emerald-300" /> 29 Modular Domains
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-sky-100">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" /> PostgreSQL JWT + RBAC
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-sky-100">
            <UtensilsCrossed className="h-3.5 w-3.5 text-emerald-300" /> Live Costing & S3 Media
          </span>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-5">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center gap-2.5 lg:hidden">
            <SmartMediaImage
              src="/images/rekha-logo.svg"
              alt="Rekha Caters Logo"
              category="COMPANY"
              fit="contain"
              className="h-10 w-10 rounded-xl bg-white p-0.5 shadow-sm"
            />
            <div>
              <p className="text-base font-extrabold text-navy dark:text-white">Rekha Caters</p>
              <p className="text-[11px] text-slate-500">Modular Catering ERP</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-elevated dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-5">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {mode === 'LOGIN' ? 'Welcome back' : 'Create staff account'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {mode === 'LOGIN'
                  ? 'Sign in with your PostgreSQL-backed ERP credentials.'
                  : 'New accounts join Rekha Caters tenant as Operations Manager.'}
              </p>
            </div>

            {/* Mode Switch */}
            <div className="mb-5 grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode('LOGIN');
                  setError(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${mode === 'LOGIN' ? 'bg-white text-navy shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500'}`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('REGISTER');
                  setError(null);
                }}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${mode === 'REGISTER' ? 'bg-white text-navy shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500'}`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'REGISTER' && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Karthik Sundaram"
                      className="pl-9"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Work Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@rekhacaters.com"
                    className="pl-9"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    type={showPwd ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'REGISTER' ? 'Min 8 characters' : 'Enter password'}
                    className="pl-9 pr-10"
                    autoComplete={mode === 'LOGIN' ? 'current-password' : 'new-password'}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Authenticating...
                  </>
                ) : mode === 'LOGIN' ? (
                  'Sign In to ERP'
                ) : (
                  'Create Account & Continue'
                )}
              </Button>
            </form>

            {mode === 'LOGIN' && (
              <div className="mt-5 rounded-xl border border-dashed border-emerald-300 bg-emerald-50/70 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/30">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                      <Sparkles className="h-3.5 w-3.5" /> Seeded Owner Account
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      owner@rekhacaters.com / Admin@123
                    </p>
                  </div>
                  <Button type="button" size="sm" variant="success" onClick={fillDemoOwner}>
                    Auto-Fill
                  </Button>
                </div>
              </div>
            )}
          </div>

          <p className="text-center text-[11px] text-slate-400">
            Protected with bcrypt hashing, signed JWT access tokens & multi-tenant RBAC.
          </p>
        </div>
      </div>
    </div>
  );
}
