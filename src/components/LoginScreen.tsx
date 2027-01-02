import { useState } from 'react';
import { AlertTriangle, ArrowLeft, Clock, Eye, EyeOff, Hammer, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { WorkshopConfig } from '../types';

interface LoginScreenProps {
  config: WorkshopConfig;
  sessionMessage: string;
  onLogin: () => void;
}

export function LoginScreen({ config, sessionMessage, onLogin }: LoginScreenProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (isSupabaseConfigured && supabase) {
      const email = identifier.trim();
      if (!email) {
        setError('Ingresa tu correo electrónico.');
        return;
      }
      setIsSubmitting(true);
      try {
        if (isSignUp) {
          const { data, error: signUpErr } = await supabase.auth.signUp({
            email,
            password,
          });
          if (signUpErr) {
            setError(signUpErr.message || 'No se pudo crear la cuenta.');
            return;
          }
          if (data.session) {
            onLogin();
          } else {
            setNotice('Cuenta creada. Revisa tu correo para confirmarla antes de ingresar.');
            setIsSignUp(false);
          }
        } else {
          const { error: signInErr } = await supabase.auth.signInWithPassword({
            email,
            password,
          });
          if (signInErr) {
            const msg = signInErr.message.toLowerCase();
            if (msg.includes('email not confirmed')) {
              setError('Debes confirmar tu correo electrónico antes de iniciar sesión.');
            } else if (msg.includes('invalid login credentials')) {
              setError('Correo o contraseña incorrectos. Verifica tus datos.');
            } else {
              setError(signInErr.message || 'Error al iniciar sesión.');
            }
            return;
          }
          onLogin();
        }
      } catch {
        setError('No se pudo conectar con el servidor de autenticación.');
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // Local fallback when Supabase env vars are not configured yet
    const expectedUser = (config.adminUser || 'admin').trim().toLowerCase();
    const expectedPass = config.adminPass || '123456';
    if (identifier.trim().toLowerCase() === expectedUser && password === expectedPass) {
      onLogin();
    } else {
      setError('Usuario o clave incorrectos. Verifica tus datos e intenta de nuevo.');
    }
  };

  return (
    <div className="min-h-screen bg-[#090b0f] flex items-center justify-center p-4 font-sans relative overflow-hidden">
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 18%, rgba(245,158,11,0.18), transparent 48%), radial-gradient(circle at 82% 85%, rgba(234,88,12,0.12), transparent 42%), radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 24px 24px',
        }}
      />

      <div className="relative w-full max-w-md bg-[#11141a]/95 backdrop-blur-xl rounded-2xl shadow-[0_28px_90px_rgba(0,0,0,0.75)] border border-white/10 overflow-hidden">
        <div className="hazard-stripe h-[3px] w-full" />

        <div className="px-7 pt-7 pb-6 border-b border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 flex items-center justify-center shadow-[0_8px_24px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.45)] shrink-0">
              <Hammer className="w-6 h-6 text-zinc-950 stroke-[2.4]" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-400">
                <ShieldCheck className="w-3.5 h-3.5" /> Acceso Seguro • Taller
              </span>
              <h1 className="font-black text-xl tracking-tight uppercase text-white mt-0.5">
                {config.name}
              </h1>
              <p className="text-[11px] font-mono text-zinc-400">{config.subtitle}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          {sessionMessage && !error && !notice && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{sessionMessage}</span>
            </div>
          )}

          {notice && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400 mb-1.5">
              {isSupabaseConfigured ? 'Correo Electrónico' : 'Usuario / Operador'}
            </label>
            <input
              type={isSupabaseConfigured ? 'email' : 'text'}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={isSupabaseConfigured ? 'tu@correo.com' : 'Ingresa tu usuario'}
              autoComplete={isSupabaseConfigured ? 'email' : 'username'}
              autoFocus
              required
              className="w-full px-4 py-3 bg-white/[0.05] border border-white/10 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 transition-all"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-400 mb-1.5">
              Clave de Acceso
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                minLength={isSupabaseConfigured && isSignUp ? 6 : undefined}
                required
                className="w-full px-4 py-3 pr-11 bg-white/[0.05] border border-white/10 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-amber-400 cursor-pointer"
                aria-label="Mostrar u ocultar contraseña"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-steel-sheen w-full py-3.5 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 disabled:opacity-60 text-zinc-950 rounded-xl font-extrabold uppercase tracking-wider text-xs shadow-[0_10px_28px_rgba(245,158,11,0.32),inset_0_1px_0_rgba(255,255,255,0.45)] transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            {isSubmitting
              ? 'Verificando...'
              : isSupabaseConfigured && isSignUp
              ? 'Crear cuenta'
              : 'Ingresar'}
          </button>

          {isSupabaseConfigured ? (
            <button
              type="button"
              onClick={() => {
                setIsSignUp((prev) => !prev);
                setError('');
                setNotice('');
              }}
              className="w-full text-center font-mono text-[11px] text-zinc-400 hover:text-amber-400 transition-colors pt-1 cursor-pointer"
            >
              {isSignUp
                ? '¿Ya tienes cuenta? Inicia sesión'
                : '¿Primera vez? Crear cuenta'}
            </button>
          ) : (
            config.defaultCredentialsInUse && (
              <p className="font-mono text-[10px] text-center text-zinc-500 pt-1">
                Acceso inicial: <span className="text-zinc-300">admin</span> /{' '}
                <span className="text-zinc-300">123456</span>
              </p>
            )
          )}

          <a
            href="/"
            className="flex items-center justify-center gap-1.5 pt-1 font-mono text-[11px] text-zinc-500 transition-colors hover:text-amber-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Volver al sitio público
          </a>
        </form>
      </div>
    </div>
  );
}
