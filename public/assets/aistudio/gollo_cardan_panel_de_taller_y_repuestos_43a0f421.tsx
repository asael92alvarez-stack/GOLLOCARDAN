import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  Home,
  FileText,
  Wrench,
  Truck,
  Package,
  Users,
  Plus,
  Minus,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Printer,
  X,
  ArrowRight,
  Search,
  Trash2,
  Clock,
  Hammer,
  CreditCard,
  ChevronRight,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  RefreshCw,
  MessageCircle,
  Camera,
  Calculator,
  Tractor,
  Flame,
  TrendingUp,
  Wallet,
  Pencil,
  Copy,
  ShieldCheck,
  ArrowUpRight,
  Volume2,
  VolumeX,
  Settings,
  ShoppingBag,
  UserPlus,
  PackagePlus,
  HardHat,
  ArrowDownCircle
} from 'lucide-react';

// ============================================================================
// DATOS INICIALES (TALLER DE SOLDADURA AGRÍCOLA, TORNERÍA Y REPUESTOS)
// ============================================================================

const DEFAULT_WORKSHOP_CONFIG = {
  name: 'Gollo Cardan',
  subtitle: 'Soldadura Agrícola • Tornería • Cardanes y Repuestos',
  rif: 'J-40998877-1',
  phone: '0414-555-0011',
  address: 'Zona Industrial Agrícola, Galpón 4',
  technicians: [
    'Carlos Méndez (Tornero)',
    'José Rivas (Soldador)',
    'Luis Parra (Soldador / Ayudante)'
  ]
};

const INITIAL_INVENTORY = [
  {
    id: 'inv-1',
    sku: 'CRU-S6-3092',
    name: 'Cruceta Cardán Serie 6 (30.2 x 92mm)',
    category: 'Crucetas y Cardanes',
    stock: 3,
    minStock: 6,
    costUsd: 16.0,
    priceUsd: 28.5
  },
  {
    id: 'inv-2',
    sku: 'ELE-7018-18',
    name: 'Electrodo E7018 1/8" (Kg)',
    category: 'Electrodos y Soldadura',
    stock: 4,
    minStock: 8,
    costUsd: 3.2,
    priceUsd: 5.5
  },
  {
    id: 'inv-3',
    sku: 'DIS-COR-7',
    name: 'Disco de Corte Metal 7" x 1/16" Industrial',
    category: 'Discos y Abrasivos',
    stock: 18,
    minStock: 10,
    costUsd: 1.8,
    priceUsd: 3.5
  },
  {
    id: 'inv-4',
    sku: 'ROD-6208-2RS',
    name: 'Rodamiento Rígido 6208-2RS para Rastra',
    category: 'Rodamientos',
    stock: 4,
    minStock: 5,
    costUsd: 9.0,
    priceUsd: 16.0
  },
  {
    id: 'inv-5',
    sku: 'MAT-BRO-2P',
    name: 'Barra de Bronce SAE 660 2" (Por pulgada)',
    category: 'Materiales de Torno',
    stock: 12,
    minStock: 5,
    costUsd: 8.5,
    priceUsd: 14.0
  },
  {
    id: 'inv-6',
    sku: 'CRU-S4-2774',
    name: 'Cruceta Cardán Serie 4 (27 x 74.6mm)',
    category: 'Crucetas y Cardanes',
    stock: 9,
    minStock: 4,
    costUsd: 11.0,
    priceUsd: 19.0
  }
];

const INITIAL_CLIENTS = [
  {
    id: 'cli-1',
    name: 'Agropecuaria El Samán C.A.',
    rif: 'J-40192837-5',
    phone: '04145558192',
    balanceUsd: 145.0,
    equipmentHistory: ['Rastra 24 Discos', 'Tractor John Deere 6110']
  },
  {
    id: 'cli-2',
    name: 'Finca Las Mercedes (Hnos. Silva)',
    rif: 'V-14829102-1',
    phone: '04243129044',
    balanceUsd: 0.0,
    equipmentHistory: ['Rotativa 2.5m', 'Bomba de Riego 6"']
  },
  {
    id: 'cli-3',
    name: 'Hato La Esperanza',
    rif: 'J-31094821-9',
    phone: '04128891203',
    balanceUsd: 80.0,
    equipmentHistory: ['Tractor Massey Ferguson 290']
  },
  {
    id: 'cli-4',
    name: 'Servicios Agrícolas Guárico',
    rif: 'J-50112233-4',
    phone: '04167724410',
    balanceUsd: 210.0,
    equipmentHistory: ['Zorra Agrícola 8 Ton']
  }
];

const INITIAL_QUOTES = [
  {
    id: 'COT-001',
    clientId: 'cli-1',
    clientName: 'Agropecuaria El Samán C.A.',
    clientPhone: '04145558192',
    machinery: 'Rastra 24 Discos',
    date: '13/12/2026',
    status: 'Pendiente',
    notes: 'Eje de rastra con desgaste en punta y alojamiento de rolinera.',
    items: [
      {
        id: 'q1-1',
        type: 'service',
        description: 'Relleno con electrodo 7018 y torneado de eje de rastra',
        qty: 1,
        unitPriceUsd: 85.0
      },
      {
        id: 'q1-2',
        type: 'part',
        inventoryId: 'inv-4',
        description: 'Rodamiento Rígido 6208-2RS para Rastra',
        qty: 2,
        unitPriceUsd: 16.0
      }
    ]
  },
  {
    id: 'COT-002',
    clientId: 'cli-3',
    clientName: 'Hato La Esperanza',
    clientPhone: '04128891203',
    machinery: 'Tractor Massey Ferguson 290',
    date: '13/12/2026',
    status: 'Pendiente',
    notes: 'Fabricación de 2 bocinas en bronce a medida para brazo hidráulico.',
    items: [
      {
        id: 'q2-1',
        type: 'service',
        description: 'Maquinado en torno de bocinas de bronce a medida',
        qty: 2,
        unitPriceUsd: 35.0
      },
      {
        id: 'q2-2',
        type: 'part',
        inventoryId: 'inv-5',
        description: 'Barra de Bronce SAE 660 2" (Por pulgada)',
        qty: 2,
        unitPriceUsd: 14.0
      }
    ]
  }
];

const INITIAL_ORDERS = [
  {
    id: 'OT-101',
    quoteId: 'COT-000',
    clientId: 'cli-2',
    clientName: 'Finca Las Mercedes (Hnos. Silva)',
    clientPhone: '04243129044',
    machinery: 'Rotativa 2.5m',
    technician: 'Carlos Méndez (Tornero)',
    date: '11/12/2026',
    status: 'Listo para Despacho',
    notes: 'Reparación completa de cardán de rotativa y cambio de cruceta.',
    items: [
      {
        id: 'o1-1',
        type: 'service',
        description: 'Balanceo, soldadura de yugo y reemplazo de cruceta',
        qty: 1,
        unitPriceUsd: 65.0
      },
      {
        id: 'o1-2',
        type: 'part',
        inventoryId: 'inv-1',
        description: 'Cruceta Cardán Serie 6 (30.2 x 92mm)',
        qty: 1,
        unitPriceUsd: 28.5
      }
    ],
    deposits: [
      { id: 'dep-1', date: '11/12/2026', amountUsd: 40.0, method: 'USD Efectivo' }
    ],
    internalConsumption: [
      { id: 'ic-1', inventoryId: 'inv-2', name: 'Electrodo E7018 1/8" (Kg)', qty: 1, costUsd: 3.2 }
    ],
    photos: { before: null, after: null }
  },
  {
    id: 'OT-102',
    quoteId: 'COT-000B',
    clientId: 'cli-4',
    clientName: 'Servicios Agrícolas Guárico',
    clientPhone: '04167724410',
    machinery: 'Zorra Agrícola 8 Ton',
    technician: 'José Rivas (Soldador)',
    date: '12/12/2026',
    status: 'En Proceso',
    notes: 'Refuerzo estructural en chasis de zorra agrícola con pletina 1/2".',
    items: [
      {
        id: 'o2-1',
        type: 'service',
        description: 'Soldadura estructural de chasis y refuerzo con pletina',
        qty: 1,
        unitPriceUsd: 140.0
      }
    ],
    deposits: [
      { id: 'dep-2', date: '12/12/2026', amountUsd: 50.0, method: 'Pago Móvil' }
    ],
    internalConsumption: [
      { id: 'ic-2', inventoryId: 'inv-3', name: 'Disco de Corte Metal 7" x 1/16" Industrial', qty: 2, costUsd: 1.8 }
    ],
    photos: { before: null, after: null }
  },
  {
    id: 'OT-103',
    quoteId: 'COT-000C',
    clientId: 'cli-1',
    clientName: 'Agropecuaria El Samán C.A.',
    clientPhone: '04145558192',
    machinery: 'Tractor John Deere 6110',
    technician: 'Sin asignar',
    date: '13/12/2026',
    status: 'Recibido',
    notes: 'Roscado de espárragos nuevos para masa de tractor.',
    items: [
      {
        id: 'o3-1',
        type: 'service',
        description: 'Fabricación y roscado en torno de 6 espárragos acero 4140',
        qty: 6,
        unitPriceUsd: 12.0
      }
    ],
    deposits: [],
    internalConsumption: [],
    photos: { before: null, after: null }
  }
];

const INITIAL_DISPATCHES = [
  {
    id: 'NE-0001',
    orderId: 'OT-099',
    clientId: 'cli-2',
    clientName: 'Finca Las Mercedes (Hnos. Silva)',
    clientRif: 'V-14829102-1',
    clientPhone: '04243129044',
    machinery: 'Bomba de Riego 6"',
    technician: 'José Rivas (Soldador)',
    date: '13/12/2026, 09:30 AM',
    paymentMethod: 'USD Efectivo',
    exchangeRate: 48.5,
    totalUsd: 98.0,
    paidPreviouslyUsd: 30.0,
    paidAtDispatchUsd: 68.0,
    totalBs: 4753.0,
    items: [
      {
        id: 'd1-1',
        type: 'service',
        description: 'Soldadura de fisura en carcasa de bomba de riego',
        qty: 1,
        unitPriceUsd: 79.0
      },
      {
        id: 'd1-2',
        type: 'part',
        description: 'Cruceta Cardán Serie 4 (27 x 74.6mm)',
        qty: 1,
        unitPriceUsd: 19.0
      }
    ]
  }
];

const INITIAL_CASH_MOVEMENTS = [
  {
    id: 'mov-1',
    time: '09:30 AM',
    concept: 'Despacho NE-0001 (Finca Las Mercedes)',
    method: 'USD Efectivo',
    amountUsd: 68.0
  },
  {
    id: 'mov-2',
    time: '10:45 AM',
    concept: 'Anticipo OT-102 (Servicios Agrícolas Guárico)',
    method: 'Pago Móvil',
    amountUsd: 50.0
  }
];

const INITIAL_CASH_EXPENSES = [
  {
    id: 'exp-1',
    time: '08:40 AM',
    concept: 'Recarga Bombona Oxígeno / Argón',
    category: 'Gases e Insumos',
    method: 'USD Efectivo',
    amountUsd: 28.0
  },
  {
    id: 'exp-2',
    time: '12:15 PM',
    concept: 'Almuerzos Personal de Taller',
    category: 'Comida / Viáticos',
    method: 'Pago Móvil',
    amountUsd: 12.0
  }
];

const CATEGORIES = [
  'Todos',
  'Crucetas y Cardanes',
  'Electrodos y Soldadura',
  'Discos y Abrasivos',
  'Rodamientos',
  'Materiales de Torno'
];

const EXPENSE_CATEGORIES = [
  'Gases e Insumos',
  'Compra Repuestos',
  'Comida / Viáticos',
  'Adelanto Técnico',
  'Servicios / Otros'
];

const PAYMENT_METHODS = [
  'USD Efectivo',
  'Bs Efectivo',
  'Pago Móvil',
  'Transferencia',
  'Crédito'
];

// Clases reutilizables de entrada (estilo Industrial Precision Premium)
const INPUT_CLS =
  'w-full px-3.5 py-2.5 bg-white/95 border border-zinc-300/90 rounded-xl text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 transition-all shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]';

// Línea metálica de precisión industrial (ámbar cepillado / cobre soldadura)
const HAZARD_STRIPE_STYLE = {
  backgroundImage:
    'linear-gradient(90deg, #d97706 0%, #fbbf24 35%, #f59e0b 65%, #ea580c 100%)'
};

// Superficie arquitectónica de precisión (piedra clara + micro-puntos técnicos)
const SHOP_FLOOR_STYLE = {
  backgroundColor: '#f2f1ec',
  backgroundImage:
    'radial-gradient(rgba(24,24,27,0.08) 1px, transparent 1px)',
  backgroundSize: '20px 20px'
};

// ============================================================================
// UTILIDADES DE AUDIO MECÁNICO, HÁPTICA Y CONTADORES ANIMADOS
// ============================================================================

let sharedAudioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playWorkshopSound(type = 'click', enabled = true) {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(190, now + 0.025);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
    } else if (type === 'success') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(760, now + 0.065);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'stamp') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.17);
    }
  } catch {
    // Ignorar errores si el navegador restringe Web Audio
  }
}

function triggerHaptic(pattern = 10) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignorar en dispositivos sin soporte háptico
  }
}

function AnimatedNumber({ value, format = (v) => String(Math.round(v)), duration = 420 }) {
  const numericTarget = Number(value) || 0;
  const [display, setDisplay] = useState(numericTarget);
  const prevRef = useRef(numericTarget);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = numericTarget;
    if (startVal === endVal) {
      setDisplay(endVal);
      return;
    }

    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startVal + (endVal - startVal) * eased;
      setDisplay(current);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = endVal;
        setDisplay(endVal);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      prevRef.current = endVal;
    };
  }, [numericTarget, duration]);

  return <>{format(display)}</>;
}

// ============================================================================
// COMPONENTE REUTILIZABLE: PANEL DESLIZABLE (DRAWER / BOLETA DE TALLER)
// ============================================================================

function Drawer({ isOpen, onClose, title, subtitle, children }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end items-end sm:items-stretch bg-zinc-950/75 backdrop-blur-sm print:hidden">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div className="drawer-panel-enter relative z-10 w-full sm:w-[510px] md:w-[560px] bg-[#f5f4f0] rounded-t-3xl sm:rounded-none sm:border-l border-zinc-800/80 flex flex-col max-h-[92dvh] sm:max-h-full sm:h-full shadow-[0_24px_80px_rgba(0,0,0,0.45)] overflow-hidden">
        <div className="h-[3px] w-full shrink-0" style={HAZARD_STRIPE_STYLE} />
        <div className="flex items-start justify-between px-6 py-4 border-b border-white/10 bg-gradient-to-r from-[#0c0e12] via-[#131720] to-[#0c0e12] text-white shrink-0">
          <div>
            <h2 className="text-base font-bold tracking-tight text-white">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[11px] font-mono text-amber-400/85 mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 border border-white/5 hover:border-white/15 transition-colors cursor-pointer"
            aria-label="Cerrar panel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 bg-[#f5f4f0]">{children}</div>
      </div>
    </div>
  );
}

// ============================================================================
// PANTALLA DE SEGURIDAD (CONSOLA DE ACCESO DE TALLER)
// ============================================================================

function LoginScreen({ onLogin, workshopName, workshopSubtitle, sessionMessage }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (username.trim().toLowerCase() === 'admin' && password === '123456') {
      setError('');
      onLogin();
    } else {
      setError('Usuario o clave incorrectos. Verifica tus datos e intenta de nuevo.');
    }
  };

  return (
    <div className="min-h-screen bg-[#090b0f] flex items-center justify-center p-4 font-sans relative overflow-hidden">
      {/* Iluminación ambiental industrial */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 18%, rgba(245,158,11,0.18), transparent 48%), radial-gradient(circle at 82% 85%, rgba(234,88,12,0.12), transparent 42%), radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 24px 24px'
        }}
      />

      <div className="relative w-full max-w-md bg-[#11141a]/95 backdrop-blur-xl rounded-2xl shadow-[0_28px_90px_rgba(0,0,0,0.75)] border border-white/10 overflow-hidden">
        <div className="h-[3px] w-full" style={HAZARD_STRIPE_STYLE} />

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
                {workshopName}
              </h1>
              <p className="text-[11px] font-mono text-zinc-400">{workshopSubtitle}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          {sessionMessage && !error && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-medium flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{sessionMessage}</span>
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
              Usuario / Operador
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ingresa tu usuario"
              className="w-full px-4 py-3 bg-white/[0.05] border border-white/10 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 transition-all"
              autoFocus
              required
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
                className="w-full px-4 py-3 pr-11 bg-white/[0.05] border border-white/10 rounded-xl text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-400 transition-all"
                required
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
            className="btn-steel-sheen w-full py-3.5 bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:brightness-105 text-zinc-950 rounded-xl font-extrabold uppercase tracking-wider text-xs shadow-[0_10px_28px_rgba(245,158,11,0.32),inset_0_1px_0_rgba(255,255,255,0.45)] transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
          >
            <Lock className="w-4 h-4" />
            Ingresar
          </button>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// APLICACIÓN PRINCIPAL
// ============================================================================

export default function App() {
  // Autenticación persistente
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      return localStorage.getItem('agro_torno_auth') === 'true';
    } catch {
      return false;
    }
  });
  const [sessionMessage, setSessionMessage] = useState('');

  // Configuración del Taller (persistente)
  const [workshopConfig, setWorkshopConfig] = useState(() => {
    try {
      const saved = localStorage.getItem('agro_torno_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.name === 'TALLER AGRO-TORNO PRO') {
          parsed.name = DEFAULT_WORKSHOP_CONFIG.name;
        }
        return { ...DEFAULT_WORKSHOP_CONFIG, ...parsed };
      }
      return DEFAULT_WORKSHOP_CONFIG;
    } catch {
      return DEFAULT_WORKSHOP_CONFIG;
    }
  });

  // Navegación
  const [activeTab, setActiveTab] = useState('inicio');

  // Estado BCV en tiempo real
  const [exchangeRate, setExchangeRate] = useState(48.5);
  const [bcvStatus, setBcvStatus] = useState('loading');
  const [bcvUpdatedAt, setBcvUpdatedAt] = useState('');
  const [isSyncingBcv, setIsSyncingBcv] = useState(false);

  // Datos principales
  const [inventory, setInventory] = useState(INITIAL_INVENTORY);
  const [clients, setClients] = useState(INITIAL_CLIENTS);
  const [quotes, setQuotes] = useState(INITIAL_QUOTES);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [dispatches, setDispatches] = useState(INITIAL_DISPATCHES);
  const [cashMovements, setCashMovements] = useState(INITIAL_CASH_MOVEMENTS);
  const [cashExpenses, setCashExpenses] = useState(INITIAL_CASH_EXPENSES);

  // Toast, chispas y sello
  const [toast, setToast] = useState(null);
  const [clickSparks, setClickSparks] = useState([]);
  const [stampEffect, setStampEffect] = useState(null);

  // Control de sonido mecánico de taller (persistente)
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('agro_torno_sound');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  // Drawers globales
  const [rateDrawerOpen, setRateDrawerOpen] = useState(false);
  const [tempRate, setTempRate] = useState('48.50');
  const [cashDrawerOpen, setCashDrawerOpen] = useState(false);
  const [cashTab, setCashTab] = useState('resumen');
  const [configDrawerOpen, setConfigDrawerOpen] = useState(false);
  const [tempConfig, setTempConfig] = useState(workshopConfig);
  const [newTechName, setNewTechName] = useState('');

  // Gastos en Cierre de Caja
  const [newExpenseConcept, setNewExpenseConcept] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [newExpenseMethod, setNewExpenseMethod] = useState('USD Efectivo');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');

  // Drawer: Venta Rápida de Mostrador (POS)
  const [posDrawerOpen, setPosDrawerOpen] = useState(false);
  const [posClientId, setPosClientId] = useState('mostrador');
  const [posSelectedPartId, setPosSelectedPartId] = useState(INITIAL_INVENTORY[0].id);
  const [posCart, setPosCart] = useState([]);
  const [posPaymentMethod, setPosPaymentMethod] = useState('USD Efectivo');

  // Drawer: Nueva / Editar Cotización
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState(false);
  const [editingQuoteId, setEditingQuoteId] = useState(null);
  const [newQuoteClientId, setNewQuoteClientId] = useState(INITIAL_CLIENTS[0].id);
  const [newQuoteMachinery, setNewQuoteMachinery] = useState('');
  const [newQuoteNotes, setNewQuoteNotes] = useState('');
  const [newQuoteStatus, setNewQuoteStatus] = useState('Pendiente');
  const [newQuoteItems, setNewQuoteItems] = useState([
    { id: 'tmp-1', type: 'service', description: '', qty: 1, unitPriceUsd: 0 }
  ]);
  const [selectedPartToAdd, setSelectedPartToAdd] = useState(INITIAL_INVENTORY[0].id);

  // Drawer: Aprobar Cotización con Anticipo y Técnico
  const [quoteToApprove, setQuoteToApprove] = useState(null);
  const [initialDepositUsd, setInitialDepositUsd] = useState('0');
  const [initialDepositMethod, setInitialDepositMethod] = useState('USD Efectivo');
  const [approveTechnician, setApproveTechnician] = useState(
    DEFAULT_WORKSHOP_CONFIG.technicians[0]
  );

  // Drawer: Detalle de Orden en Taller + Agregar Extras
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [orderDetailTab, setOrderDetailTab] = useState('trabajos');
  const [newOrderDepositUsd, setNewOrderDepositUsd] = useState('');
  const [newOrderDepositMethod, setNewOrderDepositMethod] = useState('USD Efectivo');
  const [consumptionPartId, setConsumptionPartId] = useState(INITIAL_INVENTORY[1].id);
  const [consumptionQty, setConsumptionQty] = useState(1);
  const [extraItemType, setExtraItemType] = useState('service');
  const [extraDesc, setExtraDesc] = useState('');
  const [extraQty, setExtraQty] = useState(1);
  const [extraPriceUsd, setExtraPriceUsd] = useState('');
  const [extraPartId, setExtraPartId] = useState(INITIAL_INVENTORY[0].id);

  // Drawer: Nuevo / Editar Repuesto + Reponer Stock
  const [partDrawerOpen, setPartDrawerOpen] = useState(false);
  const [editingPartId, setEditingPartId] = useState(null);
  const [newPart, setNewPart] = useState({
    sku: '',
    name: '',
    category: 'Crucetas y Cardanes',
    stock: 5,
    minStock: 3,
    costUsd: '',
    priceUsd: ''
  });
  const [restockPart, setRestockPart] = useState(null);
  const [restockQty, setRestockQty] = useState('5');
  const [restockNewCost, setRestockNewCost] = useState('');

  // Drawer: Nuevo Cliente / Finca
  const [clientDrawerOpen, setClientDrawerOpen] = useState(false);
  const [newClientForm, setNewClientForm] = useState({
    name: '',
    rif: '',
    phone: '',
    equipment: '',
    balanceUsd: '0'
  });

  // Filtros de Inventario y Clientes
  const [invSearch, setInvSearch] = useState('');
  const [invCategory, setInvCategory] = useState('Todos');
  const [clientSearch, setClientSearch] = useState('');

  // Despacho y Nota de Entrega
  const [dispatchTab, setDispatchTab] = useState('pendientes');
  const [orderToDispatch, setOrderToDispatch] = useState(null);
  const [dispatchPaymentMethod, setDispatchPaymentMethod] = useState('USD Efectivo');
  const [activeDeliveryNote, setActiveDeliveryNote] = useState(null);

  // Abono a Cliente
  const [clientForPayment, setClientForPayment] = useState(null);
  const [paymentAmountUsd, setPaymentAmountUsd] = useState('');
  const [clientPaymentMethod, setClientPaymentMethod] = useState('USD Efectivo');

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const handleWorkshopClick = useCallback(
    (e) => {
      const interactive = e.target?.closest?.('button, [role="button"], label, .cursor-pointer');
      if (!interactive || interactive.disabled) return;

      playWorkshopSound('click', soundEnabled);
      triggerHaptic(8);

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const x = e.clientX;
      const y = e.clientY;
      setClickSparks((prev) => [...prev.slice(-6), { id, x, y }]);
      setTimeout(() => {
        setClickSparks((prev) => prev.filter((s) => s.id !== id));
      }, 460);
    },
    [soundEnabled]
  );

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('agro_torno_sound', String(next));
      } catch {
        // ignore storage errors
      }
      if (next) playWorkshopSound('success', true);
      return next;
    });
  };

  const triggerStamp = useCallback(
    (label, sub, color = 'emerald') => {
      playWorkshopSound('stamp', soundEnabled);
      triggerHaptic([24, 35, 24]);
      setStampEffect({ id: Date.now(), label, sub, color });
      setTimeout(() => {
        setStampEffect(null);
      }, 1350);
    },
    [soundEnabled]
  );

  const formatUsd = (val) => `$${Number(val || 0).toFixed(2)}`;
  const formatBs = (valUsd) =>
    `${(Number(valUsd || 0) * exchangeRate).toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })} Bs`;

  const calcItemsTotal = (items = []) =>
    items.reduce((sum, item) => sum + Number(item.qty || 0) * Number(item.unitPriceUsd || 0), 0);

  const calcDepositsTotal = (deposits = []) =>
    deposits.reduce((sum, d) => sum + Number(d.amountUsd || 0), 0);

  const calcConsumptionCost = (consumption = []) =>
    consumption.reduce((sum, c) => sum + Number(c.qty || 0) * Number(c.costUsd || 0), 0);

  const getCurrentTimeStr = () =>
    new Date().toLocaleTimeString('es-VE', { hour: '2-digit', minute: '2-digit' });

  const getCurrentDateStr = () =>
    new Date().toLocaleDateString('es-VE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });

  // ============================================================================
  // API TASA BCV EN TIEMPO REAL
  // ============================================================================

  const fetchBcvRate = useCallback(
    async (silent = false) => {
      setIsSyncingBcv(true);
      try {
        const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial');
        if (!res.ok) throw new Error('Error consultando API BCV');
        const data = await res.json();
        const rate = Number(data?.promedio || data?.venta || data?.compra);
        if (!rate || Number.isNaN(rate)) throw new Error('Tasa inválida');

        setExchangeRate(rate);
        setTempRate(rate.toFixed(2));
        setBcvStatus('connected');
        setBcvUpdatedAt(`${getCurrentDateStr()} ${getCurrentTimeStr()}`);
        if (!silent) {
          showToast(`Tasa BCV sincronizada: ${rate.toFixed(2)} Bs/$`);
        }
      } catch {
        setBcvStatus('manual');
        if (!silent) {
          showToast('No se pudo conectar al BCV. Puedes ajustar la tasa manualmente.', 'error');
        }
      } finally {
        setIsSyncingBcv(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    if (isAuthenticated) {
      fetchBcvRate(true);
    }
  }, [isAuthenticated, fetchBcvRate]);

  // ============================================================================
  // AUTENTICACIÓN Y CONFIGURACIÓN DEL TALLER
  // ============================================================================

  const handleLogin = () => {
    setSessionMessage('');
    setIsAuthenticated(true);
    try {
      localStorage.setItem('agro_torno_auth', 'true');
    } catch {
      // ignore storage errors
    }
  };

  const handleLogout = useCallback((reason = '') => {
    setIsAuthenticated(false);
    setSessionMessage(typeof reason === 'string' ? reason : '');
    try {
      localStorage.removeItem('agro_torno_auth');
    } catch {
      // ignore storage errors
    }
  }, []);

  // Cierre automático de sesión tras 6 horas de inactividad
  useEffect(() => {
    if (!isAuthenticated) return;

    const INACTIVITY_LIMIT_MS = 6 * 60 * 60 * 1000;
    let inactivityTimer = null;

    const resetTimer = () => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        handleLogout('Sesión cerrada automáticamente tras 6 horas de inactividad.');
      }, INACTIVITY_LIMIT_MS);
    };

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'];
    activityEvents.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      if (inactivityTimer) clearTimeout(inactivityTimer);
      activityEvents.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [isAuthenticated, handleLogout]);

  const handleSaveWorkshopConfig = (e) => {
    e.preventDefault();
    const cleaned = {
      ...tempConfig,
      name: tempConfig.name.trim() || DEFAULT_WORKSHOP_CONFIG.name,
      subtitle: tempConfig.subtitle.trim() || DEFAULT_WORKSHOP_CONFIG.subtitle,
      rif: tempConfig.rif.trim(),
      phone: tempConfig.phone.trim(),
      address: tempConfig.address.trim()
    };
    setWorkshopConfig(cleaned);
    try {
      localStorage.setItem('agro_torno_config', JSON.stringify(cleaned));
    } catch {
      // ignore storage errors
    }
    setConfigDrawerOpen(false);
    playWorkshopSound('success', soundEnabled);
    showToast('Datos del taller y técnicos actualizados');
  };

  const handleAddTechnician = () => {
    const trimmed = newTechName.trim();
    if (!trimmed) return;
    if (tempConfig.technicians.includes(trimmed)) {
      showToast('Ese técnico ya está registrado', 'error');
      return;
    }
    setTempConfig((prev) => ({
      ...prev,
      technicians: [...prev.technicians, trimmed]
    }));
    setNewTechName('');
  };

  const handleRemoveTechnician = (tech) => {
    setTempConfig((prev) => ({
      ...prev,
      technicians: prev.technicians.filter((t) => t !== tech)
    }));
  };

  // ============================================================================
  // DATOS DERIVADOS (KPIs, CAJA NETA, FILTROS, NAVEGACIÓN)
  // ============================================================================

  const kpis = useMemo(() => {
    const pendingQuotes = quotes.filter(
      (q) => q.status !== 'Aprobada' && q.status !== 'Rechazada'
    ).length;
    const activeOrders = orders.filter(
      (o) => o.status === 'Recibido' || o.status === 'En Proceso'
    ).length;
    const readyToDispatch = orders.filter((o) => o.status === 'Listo para Despacho').length;
    const dailyCashInUsd = cashMovements.reduce((sum, m) => sum + Number(m.amountUsd || 0), 0);
    const dailyExpensesUsd = cashExpenses.reduce((sum, e) => sum + Number(e.amountUsd || 0), 0);
    const dailyNetCashUsd = dailyCashInUsd - dailyExpensesUsd;
    const totalReceivables = clients.reduce((sum, c) => sum + Number(c.balanceUsd || 0), 0);
    const lowStockItems = inventory.filter((i) => Number(i.stock) <= Number(i.minStock));

    return {
      pendingQuotes,
      activeOrders,
      readyToDispatch,
      dailyCashInUsd,
      dailyExpensesUsd,
      dailyNetCashUsd,
      totalReceivables,
      lowStockItems
    };
  }, [quotes, orders, cashMovements, cashExpenses, clients, inventory]);

  const cashSummaryByMethod = useMemo(() => {
    const methods = ['USD Efectivo', 'Bs Efectivo', 'Pago Móvil', 'Transferencia'];
    return methods.map((method) => {
      const inUsd = cashMovements
        .filter((m) => m.method === method)
        .reduce((sum, m) => sum + Number(m.amountUsd || 0), 0);
      const outUsd = cashExpenses
        .filter((e) => e.method === method)
        .reduce((sum, e) => sum + Number(e.amountUsd || 0), 0);
      return {
        method,
        inUsd,
        outUsd,
        netUsd: inUsd - outUsd
      };
    });
  }, [cashMovements, cashExpenses]);

  const filteredInventory = useMemo(() => {
    const q = invSearch.trim().toLowerCase();
    return inventory.filter((item) => {
      const matchCat = invCategory === 'Todos' || item.category === invCategory;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [inventory, invCategory, invSearch]);

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.rif.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.equipmentHistory.some((eq) => eq.toLowerCase().includes(q))
    );
  }, [clients, clientSearch]);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const navItems = useMemo(
    () => [
      { id: 'inicio', label: 'Inicio', icon: Home, badge: 0 },
      { id: 'cotizaciones', label: 'Cotizaciones', icon: FileText, badge: kpis.pendingQuotes },
      { id: 'taller', label: 'Taller', icon: Wrench, badge: kpis.activeOrders },
      { id: 'despacho', label: 'Despacho', icon: Truck, badge: kpis.readyToDispatch },
      { id: 'inventario', label: 'Almacén', icon: Package, badge: kpis.lowStockItems.length },
      { id: 'clientes', label: 'Clientes', icon: Users, badge: 0 }
    ],
    [kpis]
  );

  // ============================================================================
  // MANEJADORES DE EVENTOS
  // ============================================================================

  const handleSaveManualRate = (e) => {
    e.preventDefault();
    const parsed = parseFloat(tempRate);
    if (!parsed || parsed <= 0) {
      showToast('Ingresa una tasa válida mayor a 0', 'error');
      return;
    }
    setExchangeRate(parsed);
    setBcvStatus('manual');
    setBcvUpdatedAt(`${getCurrentDateStr()} ${getCurrentTimeStr()} (Manual)`);
    setRateDrawerOpen(false);
    showToast(`Tasa actualizada manualmente a ${parsed.toFixed(2)} Bs/$`);
  };

  // --- Control de Gastos en Caja ---

  const handleAddCashExpense = (e) => {
    e.preventDefault();
    const amt = parseFloat(newExpenseAmount);
    if (!newExpenseConcept.trim() || !amt || amt <= 0) {
      showToast('Completa concepto y monto válido', 'error');
      return;
    }
    const created = {
      id: `exp-${Date.now()}`,
      time: getCurrentTimeStr(),
      concept: newExpenseConcept.trim(),
      category: newExpenseCategory,
      method: newExpenseMethod,
      amountUsd: amt
    };
    setCashExpenses((prev) => [created, ...prev]);
    setNewExpenseConcept('');
    setNewExpenseAmount('');
    playWorkshopSound('success', soundEnabled);
    triggerHaptic(15);
    showToast(`Gasto registrado: -${formatUsd(amt)}`);
  };

  const handleDeleteExpense = (expId) => {
    setCashExpenses((prev) => prev.filter((e) => e.id !== expId));
    showToast('Gasto eliminado de caja');
  };

  // --- Venta Rápida de Mostrador (POS) ---

  const handleAddToPosCart = (partId) => {
    const part = inventory.find((i) => i.id === partId);
    if (!part) return;
    if (part.stock <= 0) {
      showToast(`Sin stock disponible de ${part.name}`, 'error');
      return;
    }
    setPosCart((prev) => {
      const existing = prev.find((i) => i.inventoryId === part.id);
      if (existing) {
        if (existing.qty >= part.stock) {
          showToast(`Stock máximo alcanzado (${part.stock} uds)`, 'error');
          return prev;
        }
        return prev.map((i) =>
          i.inventoryId === part.id ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          id: `pos-${Date.now()}`,
          type: 'part',
          inventoryId: part.id,
          sku: part.sku,
          description: part.name,
          qty: 1,
          unitPriceUsd: part.priceUsd,
          maxStock: part.stock
        }
      ];
    });
  };

  const handleUpdatePosCartQty = (inventoryId, delta) => {
    setPosCart((prev) =>
      prev
        .map((item) => {
          if (item.inventoryId !== inventoryId) return item;
          const nextQty = item.qty + delta;
          if (nextQty > item.maxStock) {
            showToast(`Solo hay ${item.maxStock} uds en almacén`, 'error');
            return item;
          }
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const handleConfirmPosSale = (e) => {
    e.preventDefault();
    if (posCart.length === 0) {
      showToast('Agrega al menos un repuesto para vender', 'error');
      return;
    }
    const isCredit = posPaymentMethod === 'Crédito';
    if (isCredit && posClientId === 'mostrador') {
      showToast('Selecciona un cliente registrado para vender a Crédito', 'error');
      return;
    }

    const totalUsd = calcItemsTotal(posCart);
    const client =
      posClientId === 'mostrador'
        ? null
        : clients.find((c) => c.id === posClientId);

    // Descontar stock del almacén
    setInventory((prev) =>
      prev.map((inv) => {
        const bought = posCart.find((c) => c.inventoryId === inv.id);
        return bought ? { ...inv, stock: Math.max(0, inv.stock - bought.qty) } : inv;
      })
    );

    const nextNoteNum = String(dispatches.length + 1).padStart(4, '0');
    const newNote = {
      id: `NE-${nextNoteNum}`,
      orderId: 'MOSTRADOR',
      clientId: client?.id || 'mostrador',
      clientName: client?.name || 'Cliente de Mostrador',
      clientRif: client?.rif || 'CONTADO',
      clientPhone: client?.phone || '',
      machinery: 'Venta Directa de Repuestos',
      technician: 'Mostrador / Almacén',
      date: `${getCurrentDateStr()}, ${getCurrentTimeStr()}`,
      paymentMethod: posPaymentMethod,
      exchangeRate,
      totalUsd,
      paidPreviouslyUsd: 0,
      paidAtDispatchUsd: isCredit ? 0 : totalUsd,
      totalBs: totalUsd * exchangeRate,
      items: posCart.map((it) => ({ ...it }))
    };

    setDispatches((prev) => [newNote, ...prev]);

    if (isCredit && client) {
      setClients((prev) =>
        prev.map((c) =>
          c.id === client.id
            ? { ...c, balanceUsd: Number((c.balanceUsd + totalUsd).toFixed(2)) }
            : c
        )
      );
    } else {
      setCashMovements((prev) => [
        {
          id: `mov-${Date.now()}`,
          time: getCurrentTimeStr(),
          concept: `Venta Mostrador ${newNote.id} (${newNote.clientName})`,
          method: posPaymentMethod,
          amountUsd: totalUsd
        },
        ...prev
      ]);
    }

    setPosCart([]);
    setPosDrawerOpen(false);
    setActiveDeliveryNote(newNote);
    triggerStamp('VENDIDO', newNote.id, 'emerald');
    showToast(`Venta rápida completada → Nota ${newNote.id}`);
  };

  // --- Cotizaciones (Crear / Editar / Duplicar / Eliminar / WhatsApp) ---

  const openNewQuoteDrawer = () => {
    setEditingQuoteId(null);
    setNewQuoteClientId(clients[0]?.id || '');
    setNewQuoteMachinery('');
    setNewQuoteNotes('');
    setNewQuoteStatus('Pendiente');
    setNewQuoteItems([
      { id: `tmp-${Date.now()}`, type: 'service', description: '', qty: 1, unitPriceUsd: 0 }
    ]);
    setQuoteDrawerOpen(true);
  };

  const openEditQuoteDrawer = (quote) => {
    setEditingQuoteId(quote.id);
    setNewQuoteClientId(quote.clientId);
    setNewQuoteMachinery(quote.machinery || '');
    setNewQuoteNotes(quote.notes || '');
    setNewQuoteStatus(quote.status || 'Pendiente');
    setNewQuoteItems(quote.items.map((it) => ({ ...it })));
    setQuoteDrawerOpen(true);
  };

  const handleDuplicateQuote = (quote) => {
    const nextNum = String(quotes.length + 1).padStart(3, '0');
    const duplicated = {
      ...quote,
      id: `COT-${nextNum}`,
      date: getCurrentDateStr(),
      status: 'Borrador',
      items: quote.items.map((it, idx) => ({ ...it, id: `dup-${Date.now()}-${idx}` }))
    };
    setQuotes((prev) => [duplicated, ...prev]);
    showToast(`Cotización duplicada como ${duplicated.id}`);
  };

  const handleDeleteQuote = (quoteId) => {
    setQuotes((prev) => prev.filter((q) => q.id !== quoteId));
    showToast(`Cotización ${quoteId} eliminada`);
  };

  const addFreeServiceLine = () => {
    setNewQuoteItems((prev) => [
      ...prev,
      { id: `srv-${Date.now()}`, type: 'service', description: '', qty: 1, unitPriceUsd: 0 }
    ]);
  };

  const addInventoryPartLine = () => {
    const inv = inventory.find((i) => i.id === selectedPartToAdd);
    if (!inv) return;
    setNewQuoteItems((prev) => [
      ...prev,
      {
        id: `prt-${Date.now()}`,
        type: 'part',
        inventoryId: inv.id,
        description: inv.name,
        qty: 1,
        unitPriceUsd: inv.priceUsd
      }
    ]);
  };

  const updateQuoteItem = (id, field, value) => {
    setNewQuoteItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: field === 'description' ? value : Number(value)
            }
          : item
      )
    );
  };

  const removeQuoteItem = (id) => {
    setNewQuoteItems((prev) => (prev.length > 1 ? prev.filter((i) => i.id !== id) : prev));
  };

  const handleCreateQuote = (e) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === newQuoteClientId);
    if (!client) return;

    const validItems = newQuoteItems.filter((i) => i.description.trim() !== '');
    if (validItems.length === 0) {
      showToast('Agrega al menos un trabajo o repuesto válido', 'error');
      return;
    }

    if (editingQuoteId) {
      setQuotes((prev) =>
        prev.map((q) =>
          q.id === editingQuoteId
            ? {
                ...q,
                clientId: client.id,
                clientName: client.name,
                clientPhone: client.phone,
                machinery: newQuoteMachinery.trim(),
                notes: newQuoteNotes.trim() || 'Sin observaciones.',
                status: newQuoteStatus,
                items: validItems
              }
            : q
        )
      );
      showToast(`Cotización ${editingQuoteId} actualizada`);
    } else {
      const nextNum = String(quotes.length + 1).padStart(3, '0');
      const created = {
        id: `COT-${nextNum}`,
        clientId: client.id,
        clientName: client.name,
        clientPhone: client.phone,
        machinery: newQuoteMachinery.trim(),
        date: getCurrentDateStr(),
        status: newQuoteStatus,
        notes: newQuoteNotes.trim() || 'Sin observaciones.',
        items: validItems
      };
      setQuotes((prev) => [created, ...prev]);
      showToast(`Cotización ${created.id} creada`);
    }

    setQuoteDrawerOpen(false);
    setEditingQuoteId(null);
  };

  const sendQuoteWhatsApp = (quote) => {
    const totalUsd = calcItemsTotal(quote.items);
    const lines = quote.items
      .map((i) => `• ${i.qty}x ${i.description}: ${formatUsd(i.qty * i.unitPriceUsd)}`)
      .join('\n');
    const text = `*${workshopConfig.name}*\nCotización: *${quote.id}*\nCliente: ${quote.clientName}\n${
      quote.machinery ? `Maquinaria: ${quote.machinery}\n` : ''
    }\nDetalle:\n${lines}\n\n*TOTAL: ${formatUsd(totalUsd)}* (${formatBs(totalUsd)})\nTasa BCV: ${exchangeRate.toFixed(2)} Bs/$`;
    const phone = (quote.clientPhone || '').replace(/\D/g, '');
    const waPhone = phone.startsWith('0') ? `58${phone.slice(1)}` : phone;
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleConfirmApproveQuote = (e) => {
    e.preventDefault();
    if (!quoteToApprove) return;

    const depositAmt = Math.max(0, parseFloat(initialDepositUsd) || 0);
    const nextOrderNum = 101 + orders.length + dispatches.length;
    const newOrderId = `OT-${nextOrderNum}`;

    const newOrder = {
      id: newOrderId,
      quoteId: quoteToApprove.id,
      clientId: quoteToApprove.clientId,
      clientName: quoteToApprove.clientName,
      clientPhone: quoteToApprove.clientPhone,
      machinery: quoteToApprove.machinery,
      technician: approveTechnician || 'Sin asignar',
      date: getCurrentDateStr(),
      status: 'Recibido',
      notes: quoteToApprove.notes,
      items: quoteToApprove.items.map((it) => ({ ...it })),
      deposits:
        depositAmt > 0
          ? [
              {
                id: `dep-${Date.now()}`,
                date: getCurrentDateStr(),
                amountUsd: depositAmt,
                method: initialDepositMethod
              }
            ]
          : [],
      internalConsumption: [],
      photos: { before: null, after: null }
    };

    setQuotes((prev) =>
      prev.map((q) => (q.id === quoteToApprove.id ? { ...q, status: 'Aprobada' } : q))
    );
    setOrders((prev) => [newOrder, ...prev]);

    if (quoteToApprove.machinery) {
      setClients((prev) =>
        prev.map((c) => {
          if (c.id !== quoteToApprove.clientId) return c;
          if (c.equipmentHistory.includes(quoteToApprove.machinery)) return c;
          return { ...c, equipmentHistory: [...c.equipmentHistory, quoteToApprove.machinery] };
        })
      );
    }

    if (depositAmt > 0) {
      setCashMovements((prev) => [
        {
          id: `mov-${Date.now()}`,
          time: getCurrentTimeStr(),
          concept: `Anticipo ${newOrderId} (${quoteToApprove.clientName})`,
          method: initialDepositMethod,
          amountUsd: depositAmt
        },
        ...prev
      ]);
    }

    setQuoteToApprove(null);
    setActiveTab('taller');
    triggerStamp('APROBADO', `${newOrderId} • A TALLER`, 'emerald');
    showToast(`Cotización aprobada → Orden ${newOrderId} enviada a Taller`);
  };

  // --- Órdenes en Taller (Avanzar, Técnico, Extras, Abonos, Fotos, Consumo) ---

  const handleAdvanceOrder = (orderId) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        if (o.status === 'Recibido') return { ...o, status: 'En Proceso' };
        if (o.status === 'En Proceso') return { ...o, status: 'Listo para Despacho' };
        return o;
      })
    );
    playWorkshopSound('success', soundEnabled);
    triggerHaptic(18);
    showToast(`Estado de orden ${orderId} actualizado`);
  };

  const handleUpdateOrderTechnician = (orderId, tech) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, technician: tech } : o))
    );
    showToast(`Técnico asignado: ${tech}`);
  };

  const handleAddExtraToOrder = (e) => {
    e.preventDefault();
    if (!selectedOrder) return;

    let newItem = null;
    if (extraItemType === 'service') {
      const price = parseFloat(extraPriceUsd);
      if (!extraDesc.trim() || Number.isNaN(price) || price < 0) {
        showToast('Ingresa descripción y precio válido del trabajo extra', 'error');
        return;
      }
      newItem = {
        id: `ext-srv-${Date.now()}`,
        type: 'service',
        description: extraDesc.trim(),
        qty: Math.max(1, parseInt(extraQty, 10) || 1),
        unitPriceUsd: price
      };
    } else {
      const part = inventory.find((i) => i.id === extraPartId);
      if (!part) return;
      newItem = {
        id: `ext-prt-${Date.now()}`,
        type: 'part',
        inventoryId: part.id,
        description: part.name,
        qty: Math.max(1, parseInt(extraQty, 10) || 1),
        unitPriceUsd: part.priceUsd
      };
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === selectedOrder.id ? { ...o, items: [...o.items, newItem] } : o
      )
    );
    setExtraDesc('');
    setExtraPriceUsd('');
    setExtraQty(1);
    playWorkshopSound('success', soundEnabled);
    showToast(`Extra agregado a ${selectedOrder.id}`);
  };

  const handleRemoveOrderItem = (orderId, itemId) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        if (o.items.length <= 1) {
          showToast('La orden debe tener al menos 1 ítem', 'error');
          return o;
        }
        return { ...o, items: o.items.filter((it) => it.id !== itemId) };
      })
    );
  };

  const handleAddOrderDeposit = (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    const amt = parseFloat(newOrderDepositUsd);
    if (!amt || amt <= 0) return;

    const newDeposit = {
      id: `dep-${Date.now()}`,
      date: getCurrentDateStr(),
      amountUsd: amt,
      method: newOrderDepositMethod
    };

    setOrders((prev) =>
      prev.map((o) =>
        o.id === selectedOrder.id ? { ...o, deposits: [...o.deposits, newDeposit] } : o
      )
    );
    setCashMovements((prev) => [
      {
        id: `mov-${Date.now()}`,
        time: getCurrentTimeStr(),
        concept: `Abono ${selectedOrder.id} (${selectedOrder.clientName})`,
        method: newOrderDepositMethod,
        amountUsd: amt
      },
      ...prev
    ]);
    setNewOrderDepositUsd('');
    playWorkshopSound('success', soundEnabled);
    triggerHaptic(18);
    showToast(`Abono de ${formatUsd(amt)} registrado en ${selectedOrder.id}`);
  };

  const handlePhotoUpload = (type, file) => {
    if (!file || !selectedOrder) return;
    const reader = new FileReader();
    reader.onload = () => {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === selectedOrder.id
            ? { ...o, photos: { ...o.photos, [type]: reader.result } }
            : o
        )
      );
      showToast(`Foto "${type === 'before' ? 'Antes' : 'Después'}" cargada`);
    };
    reader.readAsDataURL(file);
  };

  const handleAddInternalConsumption = (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    const part = inventory.find((i) => i.id === consumptionPartId);
    const qty = Math.max(1, parseInt(consumptionQty, 10) || 1);
    if (!part) return;
    if (part.stock < qty) {
      showToast(`Stock insuficiente de ${part.name}`, 'error');
      return;
    }

    setInventory((prev) =>
      prev.map((i) => (i.id === part.id ? { ...i, stock: i.stock - qty } : i))
    );
    setOrders((prev) =>
      prev.map((o) =>
        o.id === selectedOrder.id
          ? {
              ...o,
              internalConsumption: [
                ...o.internalConsumption,
                {
                  id: `ic-${Date.now()}`,
                  inventoryId: part.id,
                  name: part.name,
                  qty,
                  costUsd: part.costUsd
                }
              ]
            }
          : o
      )
    );
    setConsumptionQty(1);
    showToast(`Descontado ${qty}x ${part.name} del almacén`);
  };

  // --- Inventario (Crear, Editar, Reponer Stock) ---

  const openNewPartDrawer = () => {
    setEditingPartId(null);
    setNewPart({
      sku: '',
      name: '',
      category: 'Crucetas y Cardanes',
      stock: 5,
      minStock: 3,
      costUsd: '',
      priceUsd: ''
    });
    setPartDrawerOpen(true);
  };

  const openEditPartDrawer = (item) => {
    setEditingPartId(item.id);
    setNewPart({
      sku: item.sku,
      name: item.name,
      category: item.category,
      stock: item.stock,
      minStock: item.minStock,
      costUsd: String(item.costUsd),
      priceUsd: String(item.priceUsd)
    });
    setPartDrawerOpen(true);
  };

  const handleSavePart = (e) => {
    e.preventDefault();
    const payload = {
      sku: newPart.sku.trim().toUpperCase(),
      name: newPart.name.trim(),
      category: newPart.category,
      stock: Number(newPart.stock) || 0,
      minStock: Number(newPart.minStock) || 1,
      costUsd: Number(newPart.costUsd) || 0,
      priceUsd: Number(newPart.priceUsd) || 0
    };

    if (editingPartId) {
      setInventory((prev) =>
        prev.map((i) => (i.id === editingPartId ? { ...i, ...payload } : i))
      );
      showToast(`Repuesto ${payload.sku} actualizado`);
    } else {
      const created = { id: `inv-${Date.now()}`, ...payload };
      setInventory((prev) => [created, ...prev]);
      showToast(`Repuesto ${created.sku} agregado al almacén`);
    }

    setEditingPartId(null);
    setPartDrawerOpen(false);
  };

  const handleConfirmRestock = (e) => {
    e.preventDefault();
    if (!restockPart) return;
    const addQty = parseInt(restockQty, 10);
    if (!addQty || addQty <= 0) {
      showToast('Ingresa una cantidad mayor a 0', 'error');
      return;
    }
    const updatedCost =
      restockNewCost !== '' && !Number.isNaN(parseFloat(restockNewCost))
        ? parseFloat(restockNewCost)
        : restockPart.costUsd;

    setInventory((prev) =>
      prev.map((i) =>
        i.id === restockPart.id
          ? { ...i, stock: i.stock + addQty, costUsd: updatedCost }
          : i
      )
    );
    playWorkshopSound('success', soundEnabled);
    showToast(`+${addQty} uds agregadas a ${restockPart.sku}`);
    setRestockPart(null);
  };

  // --- Clientes (Crear Nuevo Cliente / Finca + Abonos) ---

  const handleCreateClient = (e) => {
    e.preventDefault();
    if (!newClientForm.name.trim()) return;
    const created = {
      id: `cli-${Date.now()}`,
      name: newClientForm.name.trim(),
      rif: newClientForm.rif.trim().toUpperCase() || 'N/A',
      phone: newClientForm.phone.trim() || 'Sin teléfono',
      balanceUsd: Math.max(0, parseFloat(newClientForm.balanceUsd) || 0),
      equipmentHistory: newClientForm.equipment.trim()
        ? [newClientForm.equipment.trim()]
        : []
    };
    setClients((prev) => [created, ...prev]);
    setNewClientForm({ name: '', rif: '', phone: '', equipment: '', balanceUsd: '0' });
    setClientDrawerOpen(false);
    playWorkshopSound('success', soundEnabled);
    showToast(`Cliente "${created.name}" registrado`);
  };

  // --- Despacho y Nota de Entrega ---

  const handleConfirmDispatch = (e) => {
    e.preventDefault();
    if (!orderToDispatch) return;

    const totalUsd = calcItemsTotal(orderToDispatch.items);
    const paidPreviouslyUsd = calcDepositsTotal(orderToDispatch.deposits);
    const remainingUsd = Math.max(0, totalUsd - paidPreviouslyUsd);
    const client = clients.find((c) => c.id === orderToDispatch.clientId);

    const partItems = orderToDispatch.items.filter((i) => i.type === 'part' && i.inventoryId);
    if (partItems.length > 0) {
      setInventory((prev) =>
        prev.map((inv) => {
          const used = partItems
            .filter((p) => p.inventoryId === inv.id)
            .reduce((s, p) => s + Number(p.qty || 0), 0);
          return used > 0 ? { ...inv, stock: Math.max(0, inv.stock - used) } : inv;
        })
      );
    }

    const nextNoteNum = String(dispatches.length + 1).padStart(4, '0');
    const newNote = {
      id: `NE-${nextNoteNum}`,
      orderId: orderToDispatch.id,
      clientId: orderToDispatch.clientId,
      clientName: orderToDispatch.clientName,
      clientRif: client?.rif || 'N/A',
      clientPhone: orderToDispatch.clientPhone,
      machinery: orderToDispatch.machinery,
      technician: orderToDispatch.technician || 'Sin asignar',
      date: `${getCurrentDateStr()}, ${getCurrentTimeStr()}`,
      paymentMethod: dispatchPaymentMethod,
      exchangeRate,
      totalUsd,
      paidPreviouslyUsd,
      paidAtDispatchUsd: dispatchPaymentMethod === 'Crédito' ? 0 : remainingUsd,
      totalBs: totalUsd * exchangeRate,
      items: orderToDispatch.items.map((it) => ({ ...it }))
    };

    setDispatches((prev) => [newNote, ...prev]);
    setOrders((prev) => prev.filter((o) => o.id !== orderToDispatch.id));

    if (dispatchPaymentMethod === 'Crédito' && remainingUsd > 0) {
      setClients((prev) =>
        prev.map((c) =>
          c.id === orderToDispatch.clientId
            ? { ...c, balanceUsd: Number((c.balanceUsd + remainingUsd).toFixed(2)) }
            : c
        )
      );
    } else if (remainingUsd > 0) {
      setCashMovements((prev) => [
        {
          id: `mov-${Date.now()}`,
          time: getCurrentTimeStr(),
          concept: `Despacho ${newNote.id} (${orderToDispatch.clientName})`,
          method: dispatchPaymentMethod,
          amountUsd: remainingUsd
        },
        ...prev
      ]);
    }

    setOrderToDispatch(null);
    setDispatchTab('historial');
    setActiveDeliveryNote(newNote);
    triggerStamp('DESPACHADO', newNote.id, 'amber');
    showToast(`Despacho completado → Nota ${newNote.id} emitida`);
  };

  const sendDeliveryNoteWhatsApp = (note) => {
    const lines = note.items
      .map((i) => `• ${i.qty}x ${i.description}: ${formatUsd(i.qty * i.unitPriceUsd)}`)
      .join('\n');
    const text = `*${workshopConfig.name}*\nNota de Entrega: *${note.id}*\nFecha: ${note.date}\nCliente: ${note.clientName}\n${
      note.machinery ? `Maquinaria: ${note.machinery}\n` : ''
    }${note.technician ? `Técnico: ${note.technician}\n` : ''}\nTrabajos / Repuestos:\n${lines}\n\n*TOTAL: ${formatUsd(note.totalUsd)}*\nAbonado previo: ${formatUsd(note.paidPreviouslyUsd)}\nPagado al retirar: ${formatUsd(note.paidAtDispatchUsd)} (${note.paymentMethod})`;
    const phone = (note.clientPhone || '').replace(/\D/g, '');
    const waPhone = phone.startsWith('0') ? `58${phone.slice(1)}` : phone;
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // --- Abonos de Clientes ---

  const handleRegisterAbono = (e) => {
    e.preventDefault();
    if (!clientForPayment) return;
    const amt = parseFloat(paymentAmountUsd);
    if (!amt || amt <= 0) return;

    const applied = Math.min(amt, clientForPayment.balanceUsd);
    setClients((prev) =>
      prev.map((c) =>
        c.id === clientForPayment.id
          ? { ...c, balanceUsd: Math.max(0, Number((c.balanceUsd - applied).toFixed(2))) }
          : c
      )
    );
    setCashMovements((prev) => [
      {
        id: `mov-${Date.now()}`,
        time: getCurrentTimeStr(),
        concept: `Abono Cuenta (${clientForPayment.name})`,
        method: clientPaymentMethod,
        amountUsd: applied
      },
      ...prev
    ]);
    setClientForPayment(null);
    setPaymentAmountUsd('');
    playWorkshopSound('success', soundEnabled);
    triggerHaptic(18);
    showToast(`Abono de ${formatUsd(applied)} aplicado a ${clientForPayment.name}`);
  };

  // ============================================================================
  // GUARDIA DE AUTENTICACIÓN
  // ============================================================================

  if (!isAuthenticated) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        workshopName={workshopConfig.name}
        workshopSubtitle={workshopConfig.subtitle}
        sessionMessage={sessionMessage}
      />
    );
  }

  // ============================================================================
  // RENDERIZADO PRINCIPAL
  // ============================================================================

  return (
    <div
      onPointerDown={handleWorkshopClick}
      className="min-h-screen text-zinc-900 font-sans overflow-x-hidden pb-24 lg:pb-12"
      style={SHOP_FLOOR_STYLE}
    >
      {/* Estilos de impresión y efectos táctiles de taller */}
      <style>{`
        button:not(:disabled) {
          transition: transform 90ms cubic-bezier(0.22, 1, 0.36, 1),
                      background-color 150ms ease,
                      border-color 150ms ease,
                      box-shadow 180ms ease,
                      filter 150ms ease,
                      color 150ms ease;
        }
        button:not(:disabled):active {
          transform: translateY(1.5px) scale(0.98) !important;
          filter: brightness(0.97);
        }
        .premium-card {
          background: rgba(255, 255, 255, 0.94);
          backdrop-filter: blur(8px);
          border: 1px solid rgba(24, 24, 27, 0.09);
          box-shadow: 0 2px 6px rgba(15, 23, 42, 0.03), 0 12px 28px -12px rgba(15, 23, 42, 0.09);
          transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, border-color 200ms ease;
        }
        .premium-card:hover {
          box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05), 0 18px 36px -14px rgba(15, 23, 42, 0.14);
          border-color: rgba(245, 158, 11, 0.35);
        }
        .btn-machined-gold {
          background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 55%, #ea580c 100%);
          color: #09090b;
          box-shadow: 0 8px 20px -6px rgba(245, 158, 11, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.45);
        }
        .btn-machined-gold:hover {
          filter: brightness(1.05);
          box-shadow: 0 10px 24px -6px rgba(245, 158, 11, 0.68), inset 0 1px 0 rgba(255, 255, 255, 0.55);
        }
        .btn-machined-dark {
          background: linear-gradient(180deg, #27272a 0%, #111317 100%);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 6px 16px -6px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.12);
        }
        .btn-machined-dark:hover {
          background: linear-gradient(180deg, #323238 0%, #181a20 100%);
        }
        .btn-machined-emerald {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          color: #ffffff;
          box-shadow: 0 8px 20px -6px rgba(16, 185, 129, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.25);
        }
        .btn-machined-emerald:hover {
          filter: brightness(1.06);
        }
        @keyframes workshop-ring {
          0% { transform: translate(-50%, -50%) scale(0.2); opacity: 0.9; }
          100% { transform: translate(-50%, -50%) scale(2.4); opacity: 0; }
        }
        @keyframes spark-burst {
          0% { transform: translate(-50%, -50%) rotate(var(--angle)) translateX(0px) scale(1); opacity: 1; }
          100% { transform: translate(-50%, -50%) rotate(var(--angle)) translateX(22px) scale(0.2); opacity: 0; }
        }
        @keyframes drawer-slide {
          from { opacity: 0.6; transform: translateY(18px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes tab-enter {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes stamp-slam {
          0% { opacity: 0; transform: scale(2.4) rotate(-18deg); }
          32% { opacity: 1; transform: scale(0.92) rotate(-7deg); }
          48% { opacity: 1; transform: scale(1.03) rotate(-8deg); }
          82% { opacity: 1; transform: scale(1) rotate(-8deg); }
          100% { opacity: 0; transform: scale(1.06) rotate(-8deg); }
        }
        .workshop-ring { animation: workshop-ring 420ms cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .workshop-spark { animation: spark-burst 380ms cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .drawer-panel-enter { animation: drawer-slide 180ms ease-out; }
        .tab-panel-enter { animation: tab-enter 220ms cubic-bezier(0.16, 1, 0.3, 1); }
        .animate-stamp-slam { animation: stamp-slam 1350ms cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        .btn-steel-sheen {
          position: relative;
          overflow: hidden;
        }
        .btn-steel-sheen::after {
          content: '';
          position: absolute;
          top: -20%;
          left: -75%;
          width: 45%;
          height: 140%;
          background: linear-gradient(115deg, transparent 0%, rgba(255, 255, 255, 0.45) 50%, transparent 100%);
          transform: skewX(-22deg);
          transition: left 520ms cubic-bezier(0.22, 1, 0.36, 1);
          pointer-events: none;
        }
        .btn-steel-sheen:hover::after { left: 130%; }
        @media print {
          body * { visibility: hidden; }
          #printable-delivery-note, #printable-delivery-note * { visibility: visible; }
          #printable-delivery-note {
            position: fixed;
            left: 0;
            top: 0;
            width: 100%;
            padding: 20px;
            background: white !important;
            border: none !important;
            box-shadow: none !important;
          }
        }
      `}</style>

      {/* Capa de chispas al hacer clic */}
      <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden print:hidden">
        {clickSparks.map((spark) => (
          <div key={spark.id} style={{ left: spark.x, top: spark.y }} className="fixed">
            <span className="workshop-ring block w-6 h-6 rounded-full border-2 border-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.7)]" />
            {[0, 60, 120, 180, 240, 300].map((angle) => (
              <span
                key={angle}
                style={{ '--angle': `${angle}deg` }}
                className="workshop-spark block absolute top-0 left-0 w-2 h-0.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.95)]"
              />
            ))}
          </div>
        ))}
      </div>

      {/* Sello industrial estampado animado */}
      {stampEffect && (
        <div
          key={stampEffect.id}
          className="fixed inset-0 z-[95] pointer-events-none flex items-center justify-center p-4 print:hidden"
        >
          <div
            className={`animate-stamp-slam px-7 py-4 rounded-xl border-4 border-double bg-zinc-950/90 backdrop-blur-xs shadow-2xl text-center ${
              stampEffect.color === 'emerald'
                ? 'border-emerald-400 text-emerald-400 shadow-emerald-950/60'
                : 'border-amber-400 text-amber-400 shadow-amber-950/60'
            }`}
          >
            <div className="font-mono text-2xl sm:text-4xl font-black tracking-[0.22em] uppercase">
              {stampEffect.label}
            </div>
            {stampEffect.sub && (
              <div className="font-mono text-xs sm:text-sm font-bold tracking-widest text-white/90 mt-1 border-t border-current/40 pt-1">
                {stampEffect.sub}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ====================================================================
          BARRA DE MANDO SUPERIOR EN ACERO ANODIZADO PREMIUM
      ==================================================================== */}
      <header className="sticky top-0 z-30 bg-[#0b0d11]/95 backdrop-blur-xl text-white border-b border-white/10 shadow-[0_10px_35px_rgba(0,0,0,0.28)] print:hidden">
        <div className="h-[3px] w-full" style={HAZARD_STRIPE_STYLE} />

        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5">
          {/* Placa de Identidad */}
          <div
            onClick={() => setActiveTab('inicio')}
            className="flex items-center gap-3 cursor-pointer shrink-0 group"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 flex items-center justify-center shadow-[0_6px_18px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.45)] group-hover:scale-105 transition-transform">
              <Hammer className="w-4 h-4 sm:w-5 sm:h-5 text-zinc-950 stroke-[2.5]" />
            </div>
            <div className="leading-tight">
              <span className="font-black text-sm sm:text-base tracking-tight uppercase text-white block">
                {workshopConfig.name}
              </span>
              <span className="font-mono text-[10px] text-amber-400/90 uppercase tracking-[0.14em] block">
                {workshopConfig.subtitle}
              </span>
            </div>
          </div>

          {/* Controles derechos: Sonido, Config, Caja, Tasa BCV y Admin/Salir */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
            <button
              onClick={toggleSound}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                soundEnabled
                  ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/10 text-amber-400'
                  : 'bg-white/[0.02] hover:bg-white/[0.07] border-white/5 text-zinc-500'
              }`}
              title={soundEnabled ? 'Silenciar sonidos de taller' : 'Activar sonidos de taller'}
              aria-label="Alternar sonido"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              onClick={() => {
                setTempConfig(workshopConfig);
                setConfigDrawerOpen(true);
              }}
              className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-zinc-200 hover:text-amber-400 transition-colors cursor-pointer"
              title="Configuración del Taller y Técnicos"
              aria-label="Configuración del Taller"
            >
              <Settings className="w-4 h-4" />
            </button>

            <button
              onClick={() => {
                setCashTab('resumen');
                setCashDrawerOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/10 text-zinc-100 flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Cierre de Caja y Gastos"
            >
              <Calculator className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-[11px] sm:text-xs font-bold tracking-wide uppercase">Caja</span>
            </button>

            <button
              onClick={() => {
                setTempRate(exchangeRate.toFixed(2));
                setRateDrawerOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-400/25 text-amber-300 flex items-center gap-2 transition-colors cursor-pointer"
              title="Gestor de Tasa Oficial BCV"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  bcvStatus === 'connected'
                    ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.95)]'
                    : bcvStatus === 'loading'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-orange-500'
                }`}
              />
              <span className="font-mono text-[11px] sm:text-xs font-bold tabular-nums">
                BCV {exchangeRate.toFixed(2)}
              </span>
            </button>

            <div className="flex items-center rounded-xl bg-white/[0.05] border border-white/10 overflow-hidden">
              <span className="px-2.5 py-1.5 font-mono text-[11px] font-bold text-amber-400 flex items-center gap-1 border-r border-white/10">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xs:inline sm:inline">ADMIN</span>
              </span>
              <button
                onClick={handleLogout}
                className="px-2.5 py-1.5 hover:bg-red-500/20 text-zinc-300 hover:text-red-300 transition-colors flex items-center gap-1 cursor-pointer"
                title="Cerrar Sesión"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="text-[11px] sm:text-xs font-bold uppercase">Salir</span>
              </button>
            </div>
          </div>
        </div>

        {/* Fila 2 (PC): Barra de navegación refinada */}
        <div className="hidden lg:block bg-black/35 border-t border-white/[0.06]">
          <nav className="max-w-7xl mx-auto px-6 py-2 flex items-center gap-1.5 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold tracking-wide flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'btn-machined-gold'
                      : 'text-zinc-400 hover:text-white hover:bg-white/[0.07]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span
                      className={`ml-0.5 px-1.5 py-0.2 rounded-md font-mono text-[10px] font-bold ${
                        isActive
                          ? 'bg-zinc-950/85 text-amber-300'
                          : 'bg-white/10 text-amber-300 border border-white/10'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* TOAST DE TALLER */}
      {toast && (
        <div className="fixed top-20 right-4 z-50 max-w-sm print:hidden">
          <div
            className={`px-4 py-3 rounded-xl shadow-[0_18px_40px_rgba(0,0,0,0.35)] border backdrop-blur-md flex items-center gap-2.5 text-sm font-semibold ${
              toast.type === 'error'
                ? 'bg-zinc-950/95 text-red-200 border-red-500/40'
                : 'bg-zinc-950/95 text-white border-amber-500/40'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* ====================================================================
          CONTENIDO PRINCIPAL
      ==================================================================== */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-6 print:hidden">
        <div key={activeTab} className="tab-panel-enter">
          {/* 1. INICIO */}
          {activeTab === 'inicio' && (
            <div className="space-y-6">
              {/* Hero Command Banner en Acero Anodizado */}
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0e1117] via-[#151922] to-[#0c0e13] text-white p-5 sm:p-6 border border-white/10 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.45)]">
                <div
                  className="absolute -right-16 -top-24 w-72 h-72 rounded-full pointer-events-none opacity-30 blur-3xl"
                  style={{ background: 'radial-gradient(circle, #f59e0b 0%, transparent 70%)' }}
                />
                <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                  <div>
                    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/25 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      Centro de Mando • Turno Activo
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white mt-2.5">
                      Piso de Taller y Mostrador
                    </h1>
                    <p className="text-xs sm:text-sm text-zinc-400 mt-1 max-w-2xl">
                      Control unificado de cotizaciones a medida, bahías de tornería y soldadura, venta directa de repuestos y notas de entrega.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      onClick={openNewQuoteDrawer}
                      className="btn-steel-sheen btn-machined-gold px-4 py-2.5 rounded-xl font-extrabold uppercase tracking-wide text-xs flex items-center gap-2 cursor-pointer"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      Nueva Cotización
                    </button>
                    <button
                      onClick={() => {
                        setPosClientId('mostrador');
                        setPosPaymentMethod('USD Efectivo');
                        setPosDrawerOpen(true);
                      }}
                      className="btn-machined-emerald px-4 py-2.5 rounded-xl font-extrabold uppercase tracking-wide text-xs flex items-center gap-2 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4 text-emerald-100" />
                      Venta Mostrador
                    </button>
                    <button
                      onClick={openNewPartDrawer}
                      className="px-3.5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white font-bold uppercase tracking-wide text-xs flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <Package className="w-4 h-4 text-amber-400" />
                      + Repuesto
                    </button>
                  </div>
                </div>
              </div>

              {/* Flujo de Estaciones */}
              <div className="premium-card rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 bg-zinc-950/[0.03] border-b border-zinc-200/80 flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold uppercase tracking-[0.15em] text-zinc-700 flex items-center gap-2">
                    <Wrench className="w-3.5 h-3.5 text-amber-600" />
                    Flujo de Estaciones de Trabajo
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-zinc-500 tabular-nums">
                    TASA BCV: <strong className="text-zinc-900">{exchangeRate.toFixed(2)} Bs/$</strong>
                  </span>
                </div>
                <div className="p-4 grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {[
                    {
                      step: '01 • PRESUPUESTO',
                      label: 'Cotizaciones',
                      sub: 'Evaluación y precio libre',
                      value: kpis.pendingQuotes,
                      dot: 'bg-amber-500',
                      ring: 'hover:border-amber-400/70',
                      badge: 'bg-amber-50 text-amber-800 border-amber-200',
                      tab: 'cotizaciones'
                    },
                    {
                      step: '02 • PRODUCCIÓN',
                      label: 'Torno y Soldadura',
                      sub: 'Piezas en ejecución',
                      value: kpis.activeOrders,
                      dot: 'bg-orange-500',
                      ring: 'hover:border-orange-400/70',
                      badge: 'bg-orange-50 text-orange-800 border-orange-200',
                      tab: 'taller'
                    },
                    {
                      step: '03 • SALIDA',
                      label: 'Listo p/ Retirar',
                      sub: 'En zona de despacho',
                      value: kpis.readyToDispatch,
                      dot: 'bg-emerald-500',
                      ring: 'hover:border-emerald-400/70',
                      badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                      tab: 'despacho'
                    },
                    {
                      step: '04 • COMPLETADO',
                      label: 'Entregados',
                      sub: 'Notas de entrega emitidas',
                      value: dispatches.length,
                      dot: 'bg-zinc-700',
                      ring: 'hover:border-zinc-400',
                      badge: 'bg-zinc-100 text-zinc-800 border-zinc-200',
                      tab: 'despacho'
                    }
                  ].map((stage) => (
                    <button
                      key={stage.step}
                      onClick={() => {
                        setActiveTab(stage.tab);
                        if (stage.step.startsWith('04')) setDispatchTab('historial');
                        if (stage.step.startsWith('03')) setDispatchTab('pendientes');
                      }}
                      className={`group text-left p-4 rounded-xl border border-zinc-200/90 ${stage.ring} bg-white hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer`}
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono text-[10px] font-bold px-2 py-0.5 rounded-md border ${stage.badge}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${stage.dot}`} />
                          {stage.step}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-zinc-300 group-hover:text-zinc-900 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                      </div>
                      <div className="font-mono text-3xl font-black text-zinc-900 tabular-nums tracking-tight">
                        <AnimatedNumber value={stage.value} />
                      </div>
                      <div className="text-sm font-bold text-zinc-900 mt-1">
                        {stage.label}
                      </div>
                      <div className="text-[11px] text-zinc-500">{stage.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Indicadores Financieros y de Almacén */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div
                  onClick={() => {
                    setCashTab('resumen');
                    setCashDrawerOpen(true);
                  }}
                  className="premium-card rounded-2xl p-5 flex items-start justify-between cursor-pointer hover:-translate-y-0.5"
                >
                  <div>
                    <span className="font-mono text-[10px] font-bold text-zinc-500 uppercase tracking-[0.14em]">
                      Saldo Real en Caja Hoy
                    </span>
                    <div className="font-mono text-2xl sm:text-3xl font-black text-zinc-900 mt-1.5 tabular-nums tracking-tight">
                      <AnimatedNumber value={kpis.dailyNetCashUsd} format={formatUsd} />
                    </div>
                    <div className="font-mono text-[11px] text-zinc-500 mt-1 tabular-nums">
                      Ing: <span className="text-emerald-700 font-semibold">{formatUsd(kpis.dailyCashInUsd)}</span> • Gastos:{' '}
                      <span className="text-red-600 font-semibold">-{formatUsd(kpis.dailyExpensesUsd)}</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100/80 border border-emerald-200/80 text-emerald-700">
                    <Wallet className="w-5 h-5" />
                  </div>
                </div>

                <div
                  onClick={() => setActiveTab('clientes')}
                  className="premium-card rounded-2xl p-5 flex items-start justify-between cursor-pointer hover:-translate-y-0.5"
                >
                  <div>
                    <span className="font-mono text-[10px] font-bold text-zinc-500 uppercase tracking-[0.14em]">
                      Cuentas por Cobrar
                    </span>
                    <div className="font-mono text-2xl sm:text-3xl font-black text-zinc-900 mt-1.5 tabular-nums tracking-tight">
                      <AnimatedNumber value={kpis.totalReceivables} format={formatUsd} />
                    </div>
                    <div className="font-mono text-xs text-zinc-500 mt-1 tabular-nums">
                      {formatBs(kpis.totalReceivables)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-gradient-to-br from-amber-50 to-amber-100/80 border border-amber-200/80 text-amber-700">
                    <CreditCard className="w-5 h-5" />
                  </div>
                </div>

                <div className="premium-card rounded-2xl p-5 flex items-start justify-between sm:col-span-2 lg:col-span-1">
                  <div>
                    <span className="font-mono text-[10px] font-bold text-zinc-500 uppercase tracking-[0.14em]">
                      Alertas de Almacén
                    </span>
                    <div className="font-mono text-2xl sm:text-3xl font-black text-orange-600 mt-1.5 tabular-nums tracking-tight">
                      <AnimatedNumber value={kpis.lowStockItems.length} /> ÍTEMS
                    </div>
                    <button
                      onClick={() => setActiveTab('inventario')}
                      className="text-xs font-bold text-zinc-700 hover:text-amber-700 mt-1 inline-flex items-center gap-1 cursor-pointer"
                    >
                      Reponer repuestos <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-3 rounded-xl bg-gradient-to-br from-orange-50 to-orange-100/80 border border-orange-200/80 text-orange-600">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Tabla de Alertas de Stock Bajo */}
              <div className="premium-card rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-zinc-200/80 flex items-center justify-between bg-zinc-950/[0.025]">
                  <div className="flex items-center gap-2 font-mono font-bold text-[11px] uppercase tracking-[0.14em] text-zinc-800">
                    <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
                    Repuestos e Insumos Críticos ({kpis.lowStockItems.length})
                  </div>
                  <button
                    onClick={() => setActiveTab('inventario')}
                    className="text-xs font-bold text-amber-700 hover:text-amber-800 uppercase tracking-wide cursor-pointer"
                  >
                    Ver almacén →
                  </button>
                </div>
                <div className="divide-y divide-zinc-200/70">
                  {kpis.lowStockItems.length === 0 ? (
                    <p className="p-6 text-sm text-zinc-500 text-center">
                      Todo el almacén está por encima del stock mínimo.
                    </p>
                  ) : (
                    kpis.lowStockItems.map((item) => (
                      <div
                        key={item.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-amber-50/40 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[11px] font-bold text-zinc-800 bg-zinc-100 border border-zinc-200 px-2.5 py-1 rounded-lg">
                            {item.sku}
                          </span>
                          <div>
                            <div className="font-bold text-sm text-zinc-900">{item.name}</div>
                            <div className="text-xs text-zinc-500">{item.category}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-orange-50 text-orange-700 border border-orange-200 font-mono">
                            STOCK {item.stock} / MÍN {item.minStock}
                          </span>
                          <button
                            onClick={() => {
                              setRestockPart(item);
                              setRestockQty('5');
                              setRestockNewCost(String(item.costUsd));
                            }}
                            className="btn-machined-dark px-3 py-1.5 rounded-lg text-amber-400 font-bold text-xs cursor-pointer"
                          >
                            + Reponer
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. COTIZACIONES */}
          {activeTab === 'cotizaciones' && (
            <div className="space-y-5">
              <div className="premium-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber-600">
                    Presupuestos Variables
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900">
                    Cotizaciones de Taller
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-500">
                    Precios manuales por trabajo, edición rápida y envío directo por WhatsApp.
                  </p>
                </div>
                <button
                  onClick={openNewQuoteDrawer}
                  className="btn-steel-sheen btn-machined-gold px-4 py-2.5 rounded-xl font-extrabold uppercase tracking-wide text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  Nueva Cotización
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {quotes.map((quote) => {
                  const totalUsd = calcItemsTotal(quote.items);
                  const isApproved = quote.status === 'Aprobada';
                  const statusBadge = {
                    Aprobada: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
                    Rechazada: 'bg-red-500/15 text-red-300 border-red-400/30',
                    Borrador: 'bg-white/10 text-zinc-300 border-white/15',
                    Enviada: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
                    Pendiente: 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                  };
                  return (
                    <div
                      key={quote.id}
                      className="premium-card rounded-2xl flex flex-col justify-between overflow-hidden hover:-translate-y-0.5"
                    >
                      <div className="px-5 py-3 bg-gradient-to-r from-[#0e1117] to-[#171c26] text-white flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-amber-400">
                            {quote.id}
                          </span>
                          <span className="font-mono text-[11px] text-zinc-400">
                            • {quote.date}
                          </span>
                        </div>
                        <span
                          className={`font-mono text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                            statusBadge[quote.status] || statusBadge.Pendiente
                          }`}
                        >
                          {quote.status}
                        </span>
                      </div>

                      <div className="p-5">
                        <div className="mb-3">
                          <h3 className="font-extrabold text-base text-zinc-900">
                            {quote.clientName}
                          </h3>
                          {quote.machinery && (
                            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-lg mt-1.5">
                              <Tractor className="w-3.5 h-3.5 text-amber-600" />
                              {quote.machinery}
                            </div>
                          )}
                        </div>

                        <p className="text-xs text-zinc-600 bg-zinc-50 rounded-xl p-3 border border-zinc-200/80 mb-3">
                          {quote.notes}
                        </p>

                        <div className="space-y-2 border-t border-dashed border-zinc-200 pt-3">
                          {quote.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex justify-between items-start text-xs gap-2"
                            >
                              <div className="text-zinc-800">
                                <span className="font-mono font-bold text-zinc-900 bg-zinc-100 border border-zinc-200 px-1.5 py-0.5 rounded mr-1.5">
                                  {item.qty}x
                                </span>
                                <span>{item.description}</span>
                              </div>
                              <span className="font-mono font-bold text-zinc-900 tabular-nums shrink-0">
                                {formatUsd(item.qty * item.unitPriceUsd)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="px-5 py-3.5 bg-zinc-50/90 border-t border-zinc-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="font-mono text-xl font-black text-zinc-900 tabular-nums">
                            {formatUsd(totalUsd)}
                          </div>
                          <div className="font-mono text-xs text-zinc-500 tabular-nums">
                            {formatBs(totalUsd)}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {!isApproved && (
                            <button
                              onClick={() => openEditQuoteDrawer(quote)}
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-zinc-200 hover:border-amber-400 text-zinc-800 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                              title="Editar cotización"
                            >
                              <Pencil className="w-3.5 h-3.5 text-amber-600" />
                              Editar
                            </button>
                          )}

                          <button
                            onClick={() => handleDuplicateQuote(quote)}
                            className="p-1.5 rounded-lg bg-white hover:bg-zinc-100 border border-zinc-200 text-zinc-600 transition-colors cursor-pointer"
                            title="Duplicar cotización"
                          >
                            <Copy className="w-4 h-4" />
                          </button>

                          {!isApproved && (
                            <button
                              onClick={() => handleDeleteQuote(quote.id)}
                              className="p-1.5 rounded-lg bg-white hover:bg-red-50 border border-zinc-200 hover:border-red-300 text-zinc-500 hover:text-red-600 transition-colors cursor-pointer"
                              title="Eliminar cotización"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}

                          <button
                            onClick={() => sendQuoteWhatsApp(quote)}
                            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-emerald-50 border border-zinc-200 hover:border-emerald-300 text-zinc-800 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                            WhatsApp
                          </button>

                          {!isApproved ? (
                            <button
                              onClick={() => {
                                setQuoteToApprove(quote);
                                setInitialDepositUsd('0');
                                setInitialDepositMethod('USD Efectivo');
                                setApproveTechnician(
                                  workshopConfig.technicians[0] || 'Sin asignar'
                                );
                              }}
                              className="btn-machined-emerald px-3.5 py-1.5 rounded-lg font-bold uppercase text-xs flex items-center gap-1 cursor-pointer"
                            >
                              Aprobar
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <span className="font-mono text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              EN TALLER
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. TALLER Y TORNERÍA */}
          {activeTab === 'taller' && (
            <div className="space-y-5">
              <div className="premium-card p-5 rounded-2xl">
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-600">
                  Control de Producción
                </span>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900">
                  Bahías de Taller y Tornería
                </h1>
                <p className="text-xs sm:text-sm text-zinc-500">
                  Abre cualquier boleta para asignar técnico, cargar trabajos/repuestos extra, subir fotos o descontar consumibles.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                {[
                  {
                    status: 'Recibido',
                    bayTag: 'BAHÍA 01',
                    headerBg: 'bg-gradient-to-r from-[#181b22] to-[#232732]',
                    accentText: 'text-zinc-300',
                    dot: 'bg-zinc-400',
                    nextLabel: 'Iniciar Trabajo'
                  },
                  {
                    status: 'En Proceso',
                    bayTag: 'BAHÍA 02 • TORNO / SOLDADURA',
                    headerBg: 'bg-gradient-to-r from-[#13161d] to-[#1f1a14]',
                    accentText: 'text-amber-400',
                    dot: 'bg-amber-400',
                    nextLabel: 'Marcar Listo'
                  },
                  {
                    status: 'Listo para Despacho',
                    bayTag: 'BAHÍA 03 • SALIDA',
                    headerBg: 'bg-gradient-to-r from-[#0d1f18] to-[#122b21]',
                    accentText: 'text-emerald-400',
                    dot: 'bg-emerald-400',
                    nextLabel: null
                  }
                ].map((col) => {
                  const colOrders = orders.filter((o) => o.status === col.status);
                  return (
                    <div
                      key={col.status}
                      className="bg-zinc-900/[0.04] rounded-2xl border border-zinc-300/70 overflow-hidden"
                    >
                      <div className={`${col.headerBg} px-4 py-3.5 flex items-center justify-between`}>
                        <div>
                          <span className={`font-mono text-[10px] font-bold flex items-center gap-1.5 ${col.accentText}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${col.dot}`} />
                            {col.bayTag}
                          </span>
                          <span className="font-bold text-xs uppercase tracking-wider text-white mt-0.5 block">
                            {col.status}
                          </span>
                        </div>
                        <span className="font-mono text-xs font-black bg-white/10 border border-white/15 text-white px-2.5 py-0.5 rounded-lg">
                          {colOrders.length}
                        </span>
                      </div>

                      <div className="p-3 space-y-3">
                        {colOrders.length === 0 ? (
                          <div className="p-8 text-center font-mono text-xs text-zinc-400 border border-dashed border-zinc-300 rounded-xl bg-white/60">
                            SIN ÓRDENES EN ESTA BAHÍA
                          </div>
                        ) : (
                          colOrders.map((order) => {
                            const totalUsd = calcItemsTotal(order.items);
                            const paidUsd = calcDepositsTotal(order.deposits);
                            const remainingUsd = Math.max(0, totalUsd - paidUsd);
                            const paidPct =
                              totalUsd > 0 ? Math.min(100, Math.round((paidUsd / totalUsd) * 100)) : 0;

                            return (
                              <div
                                key={order.id}
                                className="premium-card rounded-xl p-4 space-y-3 hover:-translate-y-0.5"
                              >
                                <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
                                  <span className="font-mono text-xs font-black bg-zinc-900 text-amber-400 px-2.5 py-0.5 rounded-md">
                                    {order.id}
                                  </span>
                                  <span className="font-mono text-[11px] text-zinc-400 flex items-center gap-1">
                                    <Clock className="w-3 h-3" /> {order.date}
                                  </span>
                                </div>

                                <div
                                  onClick={() => {
                                    setSelectedOrderId(order.id);
                                    setOrderDetailTab('trabajos');
                                  }}
                                  className="cursor-pointer group"
                                >
                                  <h4 className="font-extrabold text-sm text-zinc-900 group-hover:text-amber-700 transition-colors">
                                    {order.clientName}
                                  </h4>
                                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                                    {order.machinery && (
                                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                        <Tractor className="w-3 h-3 text-amber-600" /> {order.machinery}
                                      </span>
                                    )}
                                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-zinc-700 bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded-md">
                                      <HardHat className="w-3 h-3 text-amber-600" />
                                      {order.technician || 'Sin asignar'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-zinc-500 mt-2 line-clamp-2">
                                    {order.notes}
                                  </p>
                                </div>

                                {/* Medidor de pago */}
                                <div className="space-y-1.5 bg-zinc-50 p-2.5 rounded-lg border border-zinc-200/80">
                                  <div className="flex justify-between text-[11px] font-mono">
                                    <span className="text-zinc-500">
                                      ABONO <strong className="text-zinc-900">{formatUsd(paidUsd)}</strong>
                                    </span>
                                    <span className="text-orange-600 font-bold">
                                      RESTA {formatUsd(remainingUsd)}
                                    </span>
                                  </div>
                                  <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all rounded-full"
                                      style={{ width: `${paidPct}%` }}
                                    />
                                  </div>
                                </div>

                                {(order.photos?.before || order.photos?.after) && (
                                  <div className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                                    <Camera className="w-3 h-3" /> Fotos Antes/Después
                                  </div>
                                )}

                                <div className="border-t border-zinc-100 pt-3 flex items-center justify-between gap-2">
                                  <button
                                    onClick={() => {
                                      setSelectedOrderId(order.id);
                                      setOrderDetailTab('trabajos');
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-bold transition-colors cursor-pointer"
                                  >
                                    Abrir Boleta
                                  </button>

                                  {col.nextLabel ? (
                                    <button
                                      onClick={() => handleAdvanceOrder(order.id)}
                                      className="btn-machined-dark px-3 py-1.5 rounded-lg text-amber-400 text-xs font-bold flex items-center gap-1 cursor-pointer"
                                    >
                                      {col.nextLabel}
                                      <ChevronRight className="w-3.5 h-3.5" />
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setActiveTab('despacho');
                                        setDispatchTab('pendientes');
                                      }}
                                      className="btn-machined-emerald px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
                                    >
                                      Despachar
                                      <Truck className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. DESPACHO Y NOTA DE ENTREGA */}
          {activeTab === 'despacho' && (
            <div className="space-y-5">
              <div className="premium-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-600">
                    Salida y Facturación
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900">
                    Despacho y Notas de Entrega
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-500">
                    Cierra trabajos terminados, aplica anticipos y genera la Nota de Entrega oficial.
                  </p>
                </div>

                <div className="inline-flex bg-zinc-200/80 p-1 rounded-xl border border-zinc-300/70 self-start">
                  <button
                    onClick={() => setDispatchTab('pendientes')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer ${
                      dispatchTab === 'pendientes'
                        ? 'bg-zinc-900 text-amber-400 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Pendientes ({kpis.readyToDispatch})
                  </button>
                  <button
                    onClick={() => setDispatchTab('historial')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer ${
                      dispatchTab === 'historial'
                        ? 'bg-zinc-900 text-amber-400 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    Historial ({dispatches.length})
                  </button>
                </div>
              </div>

              {dispatchTab === 'pendientes' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {orders.filter((o) => o.status === 'Listo para Despacho').length === 0 ? (
                    <div className="col-span-full premium-card rounded-2xl p-10 text-center">
                      <Truck className="w-10 h-10 mx-auto text-zinc-300 mb-2" />
                      <p className="font-bold text-zinc-800 uppercase text-sm">
                        No hay trabajos pendientes por despachar.
                      </p>
                      <p className="text-xs text-zinc-500 mt-1">
                        Cuando marques una orden como &quot;Listo para Despacho&quot; en Taller aparecerá aquí.
                      </p>
                    </div>
                  ) : (
                    orders
                      .filter((o) => o.status === 'Listo para Despacho')
                      .map((order) => {
                        const totalUsd = calcItemsTotal(order.items);
                        const paidUsd = calcDepositsTotal(order.deposits);
                        const remainingUsd = Math.max(0, totalUsd - paidUsd);
                        return (
                          <div
                            key={order.id}
                            className="premium-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
                          >
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-mono text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                  {order.id} • LISTO PARA RETIRAR
                                </span>
                                <span className="font-mono text-xs text-zinc-400">{order.date}</span>
                              </div>
                              <h3 className="font-extrabold text-lg text-zinc-900">
                                {order.clientName}
                              </h3>
                              <div className="flex flex-wrap gap-1.5 mt-1.5">
                                {order.machinery && (
                                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                    <Tractor className="w-3.5 h-3.5 text-amber-600" /> {order.machinery}
                                  </span>
                                )}
                                {order.technician && (
                                  <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-zinc-700 bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded-md">
                                    <HardHat className="w-3.5 h-3.5 text-amber-600" /> {order.technician}
                                  </span>
                                )}
                              </div>

                              <div className="bg-zinc-50 rounded-xl border border-zinc-200/80 p-3 space-y-1.5 mt-3">
                                {order.items.map((item) => (
                                  <div key={item.id} className="flex justify-between text-xs">
                                    <span className="text-zinc-800">
                                      <strong className="font-mono text-zinc-950">{item.qty}x</strong>{' '}
                                      {item.description}
                                    </span>
                                    <span className="font-mono font-bold text-zinc-900">
                                      {formatUsd(item.qty * item.unitPriceUsd)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="border-t border-zinc-200/80 pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="font-mono text-xs space-y-0.5 tabular-nums">
                                <div className="text-zinc-500">
                                  TOTAL: <strong className="text-zinc-900">{formatUsd(totalUsd)}</strong>
                                </div>
                                <div className="text-emerald-600 font-semibold">
                                  ABONADO: -{formatUsd(paidUsd)}
                                </div>
                                <div className="text-base font-black text-zinc-900">
                                  RESTA: {formatUsd(remainingUsd)}
                                </div>
                              </div>
                              <button
                                onClick={() => {
                                  setOrderToDispatch(order);
                                  setDispatchPaymentMethod('USD Efectivo');
                                }}
                                className="btn-steel-sheen btn-machined-gold px-4 py-2.5 rounded-xl font-extrabold uppercase text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Truck className="w-4 h-4" />
                                Despachar y Emitir Nota
                              </button>
                            </div>
                          </div>
                        );
                      })
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {dispatches.map((note) => (
                    <div
                      key={note.id}
                      className="premium-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-black bg-zinc-900 text-amber-400 px-2.5 py-0.5 rounded-md">
                            {note.id}
                          </span>
                          <span className="font-mono text-[11px] font-semibold bg-zinc-100 border border-zinc-200 text-zinc-700 px-2.5 py-0.5 rounded-full">
                            {note.paymentMethod}
                          </span>
                          <span className="font-mono text-xs text-zinc-400">{note.date}</span>
                        </div>
                        <h3 className="font-extrabold text-base text-zinc-900 mt-1.5">
                          {note.clientName}
                        </h3>
                        <p className="text-xs text-zinc-500">
                          Equipo: <strong className="text-zinc-800">{note.machinery || 'N/A'}</strong>{' '}
                          • Origen: <span className="font-mono font-bold text-zinc-700">{note.orderId}</span>
                          {note.technician && ` • ${note.technician}`}
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3">
                        <div className="text-left sm:text-right">
                          <div className="font-mono text-lg font-black text-emerald-700 tabular-nums">
                            {formatUsd(note.totalUsd)}
                          </div>
                          <div className="font-mono text-xs text-zinc-500 tabular-nums">
                            {note.totalBs.toLocaleString('es-VE', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2
                            })}{' '}
                            Bs
                          </div>
                        </div>
                        <button
                          onClick={() => sendDeliveryNoteWhatsApp(note)}
                          className="p-2.5 rounded-xl bg-white hover:bg-emerald-50 border border-zinc-200 hover:border-emerald-300 text-emerald-600 transition-colors cursor-pointer"
                          title="Enviar por WhatsApp"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setActiveDeliveryNote(note)}
                          className="btn-machined-dark px-3.5 py-2 rounded-xl text-amber-400 font-bold uppercase text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          Ver / PDF
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. INVENTARIO (ALMACÉN DE REPUESTOS E INSUMOS) */}
          {activeTab === 'inventario' && (
            <div className="space-y-5">
              <div className="premium-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-500">
                    Control de Existencias
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900">
                    Almacén de Repuestos e Insumos
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-500">
                    Repón mercancía de proveedores, edita precios o realiza ventas rápidas en mostrador.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setPosClientId('mostrador');
                      setPosPaymentMethod('USD Efectivo');
                      setPosDrawerOpen(true);
                    }}
                    className="btn-machined-emerald px-3.5 py-2.5 rounded-xl font-extrabold uppercase text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 text-emerald-100" />
                    Venta Mostrador
                  </button>
                  <button
                    onClick={openNewPartDrawer}
                    className="btn-steel-sheen btn-machined-gold px-4 py-2.5 rounded-xl font-extrabold uppercase text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    Agregar Repuesto
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                    placeholder="Buscar por nombre o código SKU..."
                    className={`${INPUT_CLS} pl-10`}
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setInvCategory(cat)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold tracking-wide transition-all cursor-pointer ${
                        invCategory === cat
                          ? 'bg-zinc-900 text-amber-400 shadow-xs'
                          : 'bg-white/90 text-zinc-600 border border-zinc-200 hover:border-zinc-300 hover:text-zinc-900'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredInventory.map((item) => {
                  const isLow = item.stock <= item.minStock;
                  const stockRatio = Math.min(
                    100,
                    Math.round((item.stock / Math.max(item.minStock * 2, 1)) * 100)
                  );
                  return (
                    <div
                      key={item.id}
                      className="premium-card rounded-2xl p-5 flex flex-col justify-between gap-3.5 hover:-translate-y-0.5"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <span className="font-mono text-[11px] font-bold text-zinc-700 bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 rounded-md">
                            {item.sku}
                          </span>
                          {isLow ? (
                            <span className="font-mono text-[10px] font-bold uppercase bg-orange-50 text-orange-700 border border-orange-200 px-2 py-0.5 rounded-full">
                              Stock Bajo
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                              Óptimo
                            </span>
                          )}
                        </div>
                        <h3 className="font-extrabold text-sm text-zinc-900 leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs text-zinc-500 mt-0.5">{item.category}</p>
                      </div>

                      <div className="space-y-3 border-t border-zinc-100 pt-3">
                        <div className="flex items-end justify-between">
                          <div>
                            <div className="font-mono text-xl font-black text-zinc-900 tabular-nums">
                              {formatUsd(item.priceUsd)}
                            </div>
                            <div className="font-mono text-xs text-zinc-500 tabular-nums">
                              {formatBs(item.priceUsd)}
                            </div>
                          </div>
                          <div className="text-right">
                            <div
                              className={`font-mono text-sm font-black tabular-nums ${
                                isLow ? 'text-orange-600' : 'text-emerald-700'
                              }`}
                            >
                              {item.stock} UDS
                            </div>
                            <div className="font-mono text-[11px] text-zinc-400">
                              COSTO {formatUsd(item.costUsd)}
                            </div>
                          </div>
                        </div>

                        <div className="w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isLow
                                ? 'bg-gradient-to-r from-orange-500 to-amber-500'
                                : 'bg-gradient-to-r from-emerald-500 to-emerald-400'
                            }`}
                            style={{ width: `${stockRatio}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <button
                            onClick={() => {
                              setRestockPart(item);
                              setRestockQty('5');
                              setRestockNewCost(String(item.costUsd));
                            }}
                            className="btn-machined-dark py-2 px-2.5 rounded-xl text-amber-400 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <PackagePlus className="w-3.5 h-3.5" />
                            + Reponer
                          </button>
                          <button
                            onClick={() => openEditPartDrawer(item)}
                            className="py-2 px-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Editar
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. CLIENTES E HISTORIAL POR MAQUINARIA */}
          {activeTab === 'clientes' && (
            <div className="space-y-5">
              <div className="premium-card flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 rounded-2xl">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-amber-600">
                    Directorio y Cuentas
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight text-zinc-900">
                    Clientes y Flota Agrícola
                  </h1>
                  <p className="text-xs sm:text-sm text-zinc-500">
                    Busca por finca, RIF o maquinaria (ej. &quot;John Deere&quot;, &quot;Rastra&quot;) y gestiona saldos.
                  </p>
                </div>
                <button
                  onClick={() => setClientDrawerOpen(true)}
                  className="btn-steel-sheen btn-machined-gold px-4 py-2.5 rounded-xl font-extrabold uppercase text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  Nuevo Cliente / Finca
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
                <input
                  type="text"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Buscar cliente, RIF o maquinaria/implemento..."
                  className={`${INPUT_CLS} pl-10`}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredClients.map((client) => (
                  <div
                    key={client.id}
                    className="premium-card rounded-2xl p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-extrabold text-base text-zinc-900">{client.name}</h3>
                          <p className="font-mono text-xs text-zinc-500 mt-0.5">
                            TEL: {client.phone}
                          </p>
                        </div>
                        <span className="font-mono text-[11px] font-bold bg-zinc-100 text-zinc-700 border border-zinc-200 px-2.5 py-1 rounded-lg">
                          {client.rif}
                        </span>
                      </div>

                      <div className="mt-4">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400 block mb-2">
                          Maquinaria / Implementos Atendidos
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {client.equipmentHistory.length === 0 ? (
                            <span className="text-xs text-zinc-400">Sin equipos registrados aún</span>
                          ) : (
                            client.equipmentHistory.map((eq, idx) => (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold bg-amber-50 border border-amber-200 text-amber-900 px-2.5 py-1 rounded-lg"
                              >
                                <Tractor className="w-3.5 h-3.5 text-amber-600" />
                                {eq}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-zinc-100 pt-3.5 flex items-center justify-between">
                      <div>
                        <span className="font-mono text-[10px] font-bold uppercase text-zinc-400 block">
                          Saldo Pendiente
                        </span>
                        <span
                          className={`font-mono text-xl font-black tabular-nums ${
                            client.balanceUsd > 0 ? 'text-orange-600' : 'text-emerald-600'
                          }`}
                        >
                          {formatUsd(client.balanceUsd)}
                        </span>
                        <span className="font-mono text-xs text-zinc-500 block tabular-nums">
                          {formatBs(client.balanceUsd)}
                        </span>
                      </div>

                      {client.balanceUsd > 0 ? (
                        <button
                          onClick={() => {
                            setClientForPayment(client);
                            setPaymentAmountUsd(client.balanceUsd.toFixed(2));
                            setClientPaymentMethod('USD Efectivo');
                          }}
                          className="btn-machined-gold px-3.5 py-2 rounded-xl font-extrabold uppercase text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <CreditCard className="w-4 h-4" />
                          Registrar Abono
                        </button>
                      ) : (
                        <span className="font-mono text-xs font-bold uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                          Solvente
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ====================================================================
          BARRA DE NAVEGACIÓN INFERIOR EN MÓVIL (DOCK ANODIZADO)
      ==================================================================== */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0b0d11]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-6 shadow-[0_-10px_30px_rgba(0,0,0,0.35)] print:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`py-2.5 px-1 flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer relative ${
                isActive
                  ? 'text-amber-400 font-bold'
                  : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {isActive && (
                <span className="absolute top-0 left-3 right-3 h-[2px] rounded-full bg-gradient-to-r from-amber-400 to-orange-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
              )}
              <Icon className="w-5 h-5" />
              <span className="text-[10px] leading-none truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ====================================================================
          DRAWER: VENTA RÁPIDA DE MOSTRADOR (POS)
      ==================================================================== */}
      <Drawer
        isOpen={posDrawerOpen}
        onClose={() => setPosDrawerOpen(false)}
        title="Venta Rápida de Mostrador"
        subtitle="Descuenta stock al instante, suma a caja y emite Nota de Entrega"
      >
        <form onSubmit={handleConfirmPosSale} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Cliente
            </label>
            <select
              value={posClientId}
              onChange={(e) => setPosClientId(e.target.value)}
              className={INPUT_CLS}
            >
              <option value="mostrador">Cliente de Mostrador (Contado)</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.rif})
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-white rounded-xl border border-zinc-300 space-y-2">
            <label className="block text-xs font-bold uppercase text-zinc-500">
              Agregar Repuesto / Insumo
            </label>
            <div className="flex gap-2">
              <select
                value={posSelectedPartId}
                onChange={(e) => setPosSelectedPartId(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-md border border-zinc-300 text-xs bg-white"
              >
                {inventory.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.name} — {formatUsd(inv.priceUsd)} (Stock: {inv.stock})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => handleAddToPosCart(posSelectedPartId)}
                className="px-3.5 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 text-amber-400 font-bold text-xs cursor-pointer shrink-0"
              >
                + Sumar
              </button>
            </div>
          </div>

          {/* Carrito de Mostrador */}
          <div className="bg-white rounded-xl border border-zinc-300 overflow-hidden">
            <div className="px-3.5 py-2 bg-zinc-100 border-b border-zinc-200 text-xs font-bold uppercase text-zinc-600">
              Artículos en Ticket ({posCart.length})
            </div>
            {posCart.length === 0 ? (
              <div className="p-6 text-center text-xs text-zinc-400">
                Selecciona repuestos arriba para armar la venta.
              </div>
            ) : (
              <div className="divide-y divide-zinc-200">
                {posCart.map((item) => (
                  <div key={item.id} className="p-3 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="font-bold text-zinc-900 truncate">{item.description}</div>
                      <div className="font-mono text-[11px] text-zinc-500">
                        {formatUsd(item.unitPriceUsd)} c/u
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center border border-zinc-300 rounded overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleUpdatePosCartQty(item.inventoryId, -1)}
                          className="p-1 bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 font-mono font-bold">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdatePosCartQty(item.inventoryId, 1)}
                          className="p-1 bg-zinc-100 hover:bg-zinc-200 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="font-mono font-bold text-zinc-900 w-16 text-right">
                        {formatUsd(item.qty * item.unitPriceUsd)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
              Método de Pago
            </label>
            <div className="grid grid-cols-2 gap-2">
              {PAYMENT_METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPosPaymentMethod(m)}
                  className={`p-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    posPaymentMethod === m
                      ? 'bg-zinc-900 text-amber-400 border-zinc-900'
                      : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900 text-white flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-zinc-400">Total a Cobrar</span>
            <div className="text-right font-mono">
              <div className="text-xl font-black text-amber-400 tabular-nums">
                {formatUsd(calcItemsTotal(posCart))}
              </div>
              <div className="text-xs text-zinc-300 tabular-nums">
                {formatBs(calcItemsTotal(posCart))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={posCart.length === 0}
            className="btn-steel-sheen w-full py-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 border-b-4 border-emerald-900 text-white font-extrabold uppercase text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            Cobrar y Emitir Nota de Entrega
          </button>
        </form>
      </Drawer>

      {/* ====================================================================
          DRAWER: CONFIGURACIÓN DEL TALLER Y TÉCNICOS
      ==================================================================== */}
      <Drawer
        isOpen={configDrawerOpen}
        onClose={() => setConfigDrawerOpen(false)}
        title="Configuración del Taller"
        subtitle="Datos para Notas de Entrega, WhatsApp y equipo técnico"
      >
        <form onSubmit={handleSaveWorkshopConfig} className="space-y-4">
          <div className="p-4 bg-white rounded-xl border border-zinc-300 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Identidad del Taller
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Nombre Comercial
              </label>
              <input
                type="text"
                value={tempConfig.name}
                onChange={(e) => setTempConfig({ ...tempConfig, name: e.target.value })}
                className={INPUT_CLS}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Especialidad / Subtítulo
              </label>
              <input
                type="text"
                value={tempConfig.subtitle}
                onChange={(e) => setTempConfig({ ...tempConfig, subtitle: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">RIF</label>
                <input
                  type="text"
                  value={tempConfig.rif}
                  onChange={(e) => setTempConfig({ ...tempConfig, rif: e.target.value })}
                  className={`${INPUT_CLS} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Teléfono</label>
                <input
                  type="text"
                  value={tempConfig.phone}
                  onChange={(e) => setTempConfig({ ...tempConfig, phone: e.target.value })}
                  className={`${INPUT_CLS} font-mono`}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Dirección</label>
              <input
                type="text"
                value={tempConfig.address}
                onChange={(e) => setTempConfig({ ...tempConfig, address: e.target.value })}
                className={INPUT_CLS}
              />
            </div>
          </div>

          <div className="p-4 bg-white rounded-xl border border-zinc-300 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Técnicos (Soldadores y Torneros)
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTechName}
                onChange={(e) => setNewTechName(e.target.value)}
                placeholder="Ej: Pedro Gómez (Tornero)"
                className={INPUT_CLS}
              />
              <button
                type="button"
                onClick={handleAddTechnician}
                className="px-3.5 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 text-amber-400 font-bold text-xs shrink-0 cursor-pointer"
              >
                + Añadir
              </button>
            </div>
            <div className="space-y-1.5">
              {tempConfig.technicians.map((tech) => (
                <div
                  key={tech}
                  className="flex items-center justify-between px-3 py-2 bg-zinc-50 border border-zinc-200 rounded-md text-xs font-semibold text-zinc-800"
                >
                  <span className="flex items-center gap-1.5">
                    <HardHat className="w-3.5 h-3.5 text-amber-600" />
                    {tech}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTechnician(tech)}
                    className="text-zinc-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="btn-steel-sheen w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 border-b-4 border-amber-700 text-zinc-950 font-extrabold uppercase text-sm cursor-pointer"
          >
            Guardar Configuración
          </button>
        </form>
      </Drawer>

      {/* ====================================================================
          DRAWER: GESTOR DE TASA BCV
      ==================================================================== */}
      <Drawer
        isOpen={rateDrawerOpen}
        onClose={() => setRateDrawerOpen(false)}
        title="Gestor de Tasa Oficial BCV"
        subtitle="Sincronización automática vía API oficial o ajuste manual"
      >
        <div className="space-y-5">
          <div className="p-4 bg-white rounded-xl border border-zinc-300 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-zinc-500">Estado API BCV</span>
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                  bcvStatus === 'connected'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-orange-50 text-orange-700 border-orange-200'
                }`}
              >
                {bcvStatus === 'connected' ? 'Conectado' : 'Modo Manual'}
              </span>
            </div>
            <div className="font-mono text-3xl font-bold text-zinc-900 tabular-nums">
              1 USD = {exchangeRate.toFixed(2)} Bs
            </div>
            {bcvUpdatedAt && (
              <div className="text-xs text-zinc-500">Última sincronización: {bcvUpdatedAt}</div>
            )}
            <button
              type="button"
              onClick={() => fetchBcvRate(false)}
              disabled={isSyncingBcv}
              className="w-full py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-400 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncingBcv ? 'animate-spin' : ''}`} />
              {isSyncingBcv ? 'Consultando BCV...' : 'Sincronizar con BCV ahora'}
            </button>
          </div>

          <form
            onSubmit={handleSaveManualRate}
            className="space-y-3 bg-white p-4 rounded-xl border border-zinc-300"
          >
            <label className="block text-xs font-semibold text-zinc-700">
              Ajuste Manual de Respaldo (Bs por 1 USD)
            </label>
            <input
              type="number"
              step="0.01"
              value={tempRate}
              onChange={(e) => setTempRate(e.target.value)}
              className={`${INPUT_CLS} font-mono text-lg font-bold`}
              required
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 border-b-2 border-amber-700 font-bold text-sm transition-colors cursor-pointer"
            >
              Guardar Tasa Manual
            </button>
          </form>
        </div>
      </Drawer>

      {/* ====================================================================
          DRAWER: CIERRE DE CAJA DIARIO + CONTROL DE GASTOS
      ==================================================================== */}
      <Drawer
        isOpen={cashDrawerOpen}
        onClose={() => setCashDrawerOpen(false)}
        title="Cierre de Caja y Gastos"
        subtitle="Ingresos − Gastos del Taller = Saldo Real en Caja"
      >
        <div className="space-y-4">
          {/* Resumen principal Ingresos / Gastos / Saldo Real */}
          <div className="p-4 rounded-xl bg-zinc-900 text-white space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono uppercase text-zinc-400">
                  Saldo Real en Caja
                </span>
                <div className="font-mono text-2xl font-black text-amber-400 tabular-nums">
                  {formatUsd(kpis.dailyNetCashUsd)}
                </div>
              </div>
              <div className="text-right font-mono text-xs text-zinc-300 tabular-nums">
                {formatBs(kpis.dailyNetCashUsd)}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800 font-mono text-xs">
              <div className="text-emerald-400">
                INGRESOS: +{formatUsd(kpis.dailyCashInUsd)}
              </div>
              <div className="text-red-400 text-right">
                GASTOS: -{formatUsd(kpis.dailyExpensesUsd)}
              </div>
            </div>
          </div>

          {/* Pestañas internas de Caja */}
          <div className="grid grid-cols-3 bg-zinc-200 p-1 rounded-xl border border-zinc-300">
            {[
              { id: 'resumen', label: 'Resumen' },
              { id: 'ingresos', label: `Ingresos (${cashMovements.length})` },
              { id: 'gastos', label: `Gastos (${cashExpenses.length})` }
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setCashTab(t.id)}
                className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  cashTab === t.id
                    ? 'bg-zinc-900 text-amber-400 shadow-xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {cashTab === 'resumen' && (
            <div className="grid grid-cols-2 gap-2.5">
              {cashSummaryByMethod.map((item) => (
                <div
                  key={item.method}
                  className="p-3.5 bg-white rounded-xl border border-zinc-300"
                >
                  <div className="text-xs font-bold text-zinc-700">{item.method}</div>
                  <div className="font-mono text-lg font-black text-zinc-900 mt-0.5 tabular-nums">
                    {formatUsd(item.netUsd)}
                  </div>
                  <div className="font-mono text-[10px] text-zinc-500 mt-0.5">
                    +{formatUsd(item.inUsd)} / -{formatUsd(item.outUsd)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {cashTab === 'ingresos' && (
            <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-300 bg-white overflow-hidden">
              {cashMovements.map((mov) => (
                <div key={mov.id} className="p-3.5 flex justify-between items-center gap-2 text-xs">
                  <div>
                    <div className="font-semibold text-zinc-800">{mov.concept}</div>
                    <div className="text-[11px] text-zinc-400 mt-0.5">
                      {mov.time} • {mov.method}
                    </div>
                  </div>
                  <div className="font-mono font-bold text-emerald-600 tabular-nums shrink-0">
                    +{formatUsd(mov.amountUsd)}
                  </div>
                </div>
              ))}
            </div>
          )}

          {cashTab === 'gastos' && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddCashExpense}
                className="p-4 bg-white rounded-xl border border-zinc-300 space-y-3"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-red-700 flex items-center gap-1.5">
                  <ArrowDownCircle className="w-4 h-4" />
                  Registrar Gasto / Salida de Caja
                </div>
                <input
                  type="text"
                  value={newExpenseConcept}
                  onChange={(e) => setNewExpenseConcept(e.target.value)}
                  placeholder="Ej: Recarga bombona oxígeno, compra discos, almuerzos..."
                  className={INPUT_CLS}
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newExpenseCategory}
                    onChange={(e) => setNewExpenseCategory(e.target.value)}
                    className={INPUT_CLS}
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <select
                    value={newExpenseMethod}
                    onChange={(e) => setNewExpenseMethod(e.target.value)}
                    className={INPUT_CLS}
                  >
                    {PAYMENT_METHODS.filter((m) => m !== 'Crédito').map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    value={newExpenseAmount}
                    onChange={(e) => setNewExpenseAmount(e.target.value)}
                    placeholder="Monto USD"
                    className={`${INPUT_CLS} font-mono font-bold`}
                    required
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-red-700 hover:bg-red-600 text-white font-bold text-xs shrink-0 cursor-pointer"
                  >
                    + Gasto
                  </button>
                </div>
              </form>

              <div className="divide-y divide-zinc-200 rounded-xl border border-zinc-300 bg-white overflow-hidden">
                {cashExpenses.length === 0 ? (
                  <p className="p-5 text-center text-xs text-zinc-400">
                    Sin gastos registrados hoy.
                  </p>
                ) : (
                  cashExpenses.map((exp) => (
                    <div
                      key={exp.id}
                      className="p-3.5 flex justify-between items-center gap-2 text-xs"
                    >
                      <div>
                        <div className="font-semibold text-zinc-800">{exp.concept}</div>
                        <div className="text-[11px] text-zinc-400 mt-0.5">
                          {exp.time} • {exp.category} • {exp.method}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-bold text-red-600 tabular-nums">
                          -{formatUsd(exp.amountUsd)}
                        </span>
                        <button
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="text-zinc-400 hover:text-red-600 cursor-pointer"
                          title="Eliminar gasto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </Drawer>

      {/* ====================================================================
          DRAWER: NUEVA / EDITAR COTIZACIÓN
      ==================================================================== */}
      <Drawer
        isOpen={quoteDrawerOpen}
        onClose={() => {
          setQuoteDrawerOpen(false);
          setEditingQuoteId(null);
        }}
        title={
          editingQuoteId ? `Editar Cotización ${editingQuoteId}` : 'Nueva Cotización a Medida'
        }
        subtitle="Trabajos con precio manual, maquinaria y repuestos"
      >
        <form onSubmit={handleCreateQuote} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Cliente / Finca
              </label>
              <select
                value={newQuoteClientId}
                onChange={(e) => setNewQuoteClientId(e.target.value)}
                className={INPUT_CLS}
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.rif})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Estado</label>
              <select
                value={newQuoteStatus}
                onChange={(e) => setNewQuoteStatus(e.target.value)}
                className={INPUT_CLS}
              >
                <option value="Borrador">Borrador</option>
                <option value="Pendiente">Pendiente</option>
                <option value="Enviada">Enviada</option>
                <option value="Rechazada">Rechazada</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Maquinaria / Implemento
            </label>
            <input
              type="text"
              value={newQuoteMachinery}
              onChange={(e) => setNewQuoteMachinery(e.target.value)}
              placeholder="Ej: Tractor John Deere 6110, Rastra 24 Discos..."
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Diagnóstico / Notas del Trabajo
            </label>
            <textarea
              rows={2}
              value={newQuoteNotes}
              onChange={(e) => setNewQuoteNotes(e.target.value)}
              placeholder="Describe el daño o el trabajo requerido..."
              className={INPUT_CLS}
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                Ítems de Cotización
              </span>
              <button
                type="button"
                onClick={addFreeServiceLine}
                className="px-2.5 py-1 rounded-md bg-zinc-900 hover:bg-zinc-800 text-amber-400 text-xs font-semibold cursor-pointer"
              >
                + Trabajo Libre
              </button>
            </div>

            {newQuoteItems.map((item) => (
              <div
                key={item.id}
                className="p-3 bg-white rounded-xl border border-zinc-300 space-y-2 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700">
                    {item.type === 'service' ? 'Servicio de Taller' : 'Repuesto'}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeQuoteItem(item.id)}
                    className="text-zinc-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => updateQuoteItem(item.id, 'description', e.target.value)}
                  placeholder="Descripción del trabajo o repuesto"
                  className={INPUT_CLS}
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-500 mb-0.5">
                      Cantidad
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={item.qty}
                      onChange={(e) => updateQuoteItem(item.id, 'qty', e.target.value)}
                      className={`${INPUT_CLS} font-mono font-semibold`}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-zinc-500 mb-0.5">
                      Precio Unitario (USD)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={item.unitPriceUsd}
                      onChange={(e) => updateQuoteItem(item.id, 'unitPriceUsd', e.target.value)}
                      className={`${INPUT_CLS} font-mono font-semibold`}
                    />
                  </div>
                </div>
              </div>
            ))}

            <div className="p-3 bg-zinc-200/70 rounded-xl border border-dashed border-zinc-400 flex gap-2">
              <select
                value={selectedPartToAdd}
                onChange={(e) => setSelectedPartToAdd(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-lg border border-zinc-300 text-xs bg-white"
              >
                {inventory.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.name} ({formatUsd(inv.priceUsd)})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addInventoryPartLine}
                className="px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white font-semibold text-xs cursor-pointer shrink-0"
              >
                + Repuesto
              </button>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900 text-white flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-zinc-400">
              Total Cotización
            </span>
            <div className="text-right">
              <div className="font-mono text-xl font-bold text-amber-400 tabular-nums">
                {formatUsd(calcItemsTotal(newQuoteItems))}
              </div>
              <div className="font-mono text-xs text-zinc-300 tabular-nums">
                {formatBs(calcItemsTotal(newQuoteItems))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn-steel-sheen w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 border-b-4 border-amber-700 text-zinc-950 font-extrabold uppercase text-sm shadow-xs transition-colors cursor-pointer"
          >
            {editingQuoteId ? 'Guardar Cambios' : 'Guardar Cotización'}
          </button>
        </form>
      </Drawer>

      {/* ====================================================================
          DRAWER: APROBAR COTIZACIÓN CON ANTICIPO Y TÉCNICO
      ==================================================================== */}
      <Drawer
        isOpen={Boolean(quoteToApprove)}
        onClose={() => setQuoteToApprove(null)}
        title="Aprobar y Enviar a Taller"
        subtitle={quoteToApprove ? `${quoteToApprove.id} • ${quoteToApprove.clientName}` : ''}
      >
        {quoteToApprove && (
          <form onSubmit={handleConfirmApproveQuote} className="space-y-4">
            <div className="p-4 bg-white rounded-xl border border-zinc-300 flex justify-between items-center">
              <span className="text-xs font-semibold uppercase text-zinc-500">
                Total Presupuesto
              </span>
              <span className="font-mono text-xl font-bold text-zinc-900 tabular-nums">
                {formatUsd(calcItemsTotal(quoteToApprove.items))}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Asignar Técnico Responsable (Soldador / Tornero)
              </label>
              <select
                value={approveTechnician}
                onChange={(e) => setApproveTechnician(e.target.value)}
                className={INPUT_CLS}
              >
                <option value="Sin asignar">Sin asignar</option>
                {workshopConfig.technicians.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Anticipo / Abono Inicial (USD) - Opcional
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max={calcItemsTotal(quoteToApprove.items)}
                value={initialDepositUsd}
                onChange={(e) => setInitialDepositUsd(e.target.value)}
                className={`${INPUT_CLS} font-mono text-lg font-bold`}
              />
            </div>

            {parseFloat(initialDepositUsd) > 0 && (
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Método de Pago del Anticipo
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {PAYMENT_METHODS.filter((m) => m !== 'Crédito').map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setInitialDepositMethod(m)}
                      className={`p-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        initialDepositMethod === m
                          ? 'bg-zinc-900 text-amber-400 border-zinc-900'
                          : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 border-b-4 border-emerald-900 text-white font-bold uppercase text-sm shadow-xs transition-colors cursor-pointer"
            >
              Confirmar y Crear Orden en Taller
            </button>
          </form>
        )}
      </Drawer>

      {/* ====================================================================
          DRAWER: DETALLE DE ORDEN EN TALLER (TÉCNICO, EXTRAS, ABONOS, FOTOS, CONSUMO)
      ==================================================================== */}
      <Drawer
        isOpen={Boolean(selectedOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={selectedOrder ? `Orden ${selectedOrder.id}` : ''}
        subtitle={
          selectedOrder
            ? `${selectedOrder.clientName} • ${selectedOrder.machinery || 'Taller'}`
            : ''
        }
      >
        {selectedOrder && (
          <div className="space-y-4">
            {/* Selector rápido de técnico asignado */}
            <div className="p-3 bg-white rounded-xl border border-zinc-300 flex items-center justify-between gap-3">
              <span className="text-xs font-bold uppercase text-zinc-600 flex items-center gap-1.5 shrink-0">
                <HardHat className="w-4 h-4 text-amber-600" />
                Técnico:
              </span>
              <select
                value={selectedOrder.technician || 'Sin asignar'}
                onChange={(e) => handleUpdateOrderTechnician(selectedOrder.id, e.target.value)}
                className="flex-1 px-2.5 py-1.5 bg-zinc-50 border border-zinc-300 rounded-md text-xs font-bold text-zinc-900"
              >
                <option value="Sin asignar">Sin asignar</option>
                {workshopConfig.technicians.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* Pestañas internas */}
            <div className="grid grid-cols-3 bg-zinc-200 p-1 rounded-xl border border-zinc-300">
              {[
                { id: 'trabajos', label: 'Trabajos / Abonos', icon: DollarSign },
                { id: 'fotos', label: 'Fotos', icon: Camera },
                { id: 'consumo', label: 'Consumo', icon: Flame }
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setOrderDetailTab(t.id)}
                    className={`py-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      orderDetailTab === t.id
                        ? 'bg-zinc-900 text-amber-400 shadow-xs'
                        : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {/* PESTAÑA 1: TRABAJOS, EXTRAS Y ABONOS */}
            {orderDetailTab === 'trabajos' && (
              <div className="space-y-4">
                <div className="p-4 bg-white rounded-xl border border-zinc-300 space-y-2 text-xs">
                  <div className="font-bold uppercase tracking-wider text-zinc-400">
                    Trabajos y Repuestos de la Orden
                  </div>
                  {selectedOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between items-center gap-2 text-zinc-700"
                    >
                      <span>
                        <strong className="font-mono text-zinc-900">{item.qty}x</strong>{' '}
                        {item.description}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono font-semibold text-zinc-900">
                          {formatUsd(item.qty * item.unitPriceUsd)}
                        </span>
                        {selectedOrder.items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveOrderItem(selectedOrder.id, item.id)}
                            className="text-zinc-400 hover:text-red-600 cursor-pointer"
                            title="Quitar ítem"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  <div className="border-t border-zinc-200 pt-2.5 mt-2 flex justify-between font-mono font-bold text-sm text-zinc-900">
                    <span>TOTAL ORDEN</span>
                    <span>{formatUsd(calcItemsTotal(selectedOrder.items))}</span>
                  </div>
                  <div className="flex justify-between font-mono text-xs text-emerald-600 font-semibold">
                    <span>ABONADO</span>
                    <span>-{formatUsd(calcDepositsTotal(selectedOrder.deposits))}</span>
                  </div>
                  <div className="flex justify-between font-mono text-sm text-orange-600 font-bold">
                    <span>RESTA POR PAGAR</span>
                    <span>
                      {formatUsd(
                        Math.max(
                          0,
                          calcItemsTotal(selectedOrder.items) -
                            calcDepositsTotal(selectedOrder.deposits)
                        )
                      )}
                    </span>
                  </div>
                </div>

                {/* Agregar Extra (Trabajo o Repuesto) a la orden abierta */}
                <form
                  onSubmit={handleAddExtraToOrder}
                  className="p-4 bg-white rounded-xl border border-zinc-300 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                      + Agregar Extra a esta Orden
                    </span>
                    <div className="inline-flex rounded-md bg-zinc-100 border border-zinc-300 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setExtraItemType('service')}
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          extraItemType === 'service'
                            ? 'bg-zinc-900 text-amber-400'
                            : 'text-zinc-600'
                        }`}
                      >
                        Trabajo
                      </button>
                      <button
                        type="button"
                        onClick={() => setExtraItemType('part')}
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          extraItemType === 'part'
                            ? 'bg-zinc-900 text-amber-400'
                            : 'text-zinc-600'
                        }`}
                      >
                        Repuesto
                      </button>
                    </div>
                  </div>

                  {extraItemType === 'service' ? (
                    <>
                      <input
                        type="text"
                        value={extraDesc}
                        onChange={(e) => setExtraDesc(e.target.value)}
                        placeholder="Ej: Relleno adicional de eje o roscado extra..."
                        className={INPUT_CLS}
                        required
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min="1"
                          value={extraQty}
                          onChange={(e) => setExtraQty(e.target.value)}
                          placeholder="Cant."
                          className={`${INPUT_CLS} font-mono font-bold`}
                        />
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={extraPriceUsd}
                          onChange={(e) => setExtraPriceUsd(e.target.value)}
                          placeholder="Precio USD"
                          className={`${INPUT_CLS} font-mono font-bold`}
                          required
                        />
                      </div>
                    </>
                  ) : (
                    <div className="flex gap-2">
                      <select
                        value={extraPartId}
                        onChange={(e) => setExtraPartId(e.target.value)}
                        className="flex-1 px-2.5 py-2 border border-zinc-300 rounded-md text-xs bg-white"
                      >
                        {inventory.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.name} ({formatUsd(inv.priceUsd)})
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        value={extraQty}
                        onChange={(e) => setExtraQty(e.target.value)}
                        className="w-16 px-2 py-2 border border-zinc-300 rounded-md font-mono text-xs font-bold bg-white"
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-400 font-bold text-xs cursor-pointer"
                  >
                    Sumar a la Orden
                  </button>
                </form>

                {/* Registrar Abono Parcial */}
                <form
                  onSubmit={handleAddOrderDeposit}
                  className="p-4 bg-white rounded-xl border border-zinc-300 space-y-3"
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Registrar Abono Parcial
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      value={newOrderDepositUsd}
                      onChange={(e) => setNewOrderDepositUsd(e.target.value)}
                      placeholder="Monto USD"
                      className={`${INPUT_CLS} font-mono font-bold`}
                      required
                    />
                    <select
                      value={newOrderDepositMethod}
                      onChange={(e) => setNewOrderDepositMethod(e.target.value)}
                      className={INPUT_CLS}
                    >
                      {PAYMENT_METHODS.filter((m) => m !== 'Crédito').map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs transition-colors cursor-pointer"
                  >
                    + Agregar Abono
                  </button>
                </form>
              </div>
            )}

            {/* PESTAÑA 2: FOTOS ANTES Y DESPUÉS */}
            {orderDetailTab === 'fotos' && (
              <div className="space-y-4">
                {['before', 'after'].map((type) => (
                  <div
                    key={type}
                    className="p-4 bg-white rounded-xl border border-zinc-300 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-zinc-700">
                        {type === 'before'
                          ? 'Foto ANTES (Recepción de pieza)'
                          : 'Foto DESPUÉS (Trabajo terminado)'}
                      </span>
                      <label className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-400 text-xs font-semibold cursor-pointer">
                        Subir Foto
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handlePhotoUpload(type, e.target.files?.[0])}
                        />
                      </label>
                    </div>
                    {selectedOrder.photos?.[type] ? (
                      <img
                        src={selectedOrder.photos[type]}
                        alt={type}
                        className="w-full h-44 object-cover rounded-lg border border-zinc-200"
                      />
                    ) : (
                      <div className="h-28 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 flex flex-col items-center justify-center text-zinc-400 text-xs">
                        <Camera className="w-6 h-6 mb-1" />
                        Sin foto cargada
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* PESTAÑA 3: CONSUMO INTERNO Y GANANCIA NETA */}
            {orderDetailTab === 'consumo' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleAddInternalConsumption}
                  className="p-4 bg-white rounded-xl border border-zinc-300 space-y-3"
                >
                  <div className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                    Cargar Material Consumido (Electrodos, Discos, Bronce)
                  </div>
                  <select
                    value={consumptionPartId}
                    onChange={(e) => setConsumptionPartId(e.target.value)}
                    className={INPUT_CLS}
                  >
                    {inventory.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.name} (Stock: {inv.stock} • Costo: {formatUsd(inv.costUsd)})
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      value={consumptionQty}
                      onChange={(e) => setConsumptionQty(e.target.value)}
                      className="w-24 px-3 py-2 border border-zinc-300 rounded-lg font-mono text-sm font-bold bg-white"
                    />
                    <button
                      type="submit"
                      className="flex-1 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs transition-colors cursor-pointer"
                    >
                      Descontar del Stock
                    </button>
                  </div>
                </form>

                <div className="p-4 bg-white rounded-xl border border-zinc-300 space-y-2 text-xs">
                  <div className="font-bold uppercase tracking-wider text-zinc-400">
                    Materiales Consumidos
                  </div>
                  {selectedOrder.internalConsumption.length === 0 ? (
                    <p className="text-zinc-400">Sin consumos internos registrados.</p>
                  ) : (
                    selectedOrder.internalConsumption.map((c) => (
                      <div key={c.id} className="flex justify-between">
                        <span className="text-zinc-700">
                          <strong className="font-mono text-zinc-900">{c.qty}x</strong> {c.name}
                        </span>
                        <span className="font-mono text-orange-600 font-semibold">
                          -{formatUsd(c.qty * c.costUsd)}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-4 rounded-xl bg-zinc-900 text-white space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase text-amber-400">
                    <TrendingUp className="w-4 h-4" />
                    Rentabilidad Estimada de la Orden
                  </div>
                  <div className="flex justify-between text-xs font-mono text-zinc-300">
                    <span>Ingreso Bruto:</span>
                    <span>{formatUsd(calcItemsTotal(selectedOrder.items))}</span>
                  </div>
                  <div className="flex justify-between text-xs font-mono text-orange-300">
                    <span>Costo Consumo Interno:</span>
                    <span>-{formatUsd(calcConsumptionCost(selectedOrder.internalConsumption))}</span>
                  </div>
                  <div className="border-t border-zinc-700 pt-2 flex justify-between font-mono text-base font-bold text-emerald-400">
                    <span>GANANCIA NETA:</span>
                    <span>
                      {formatUsd(
                        calcItemsTotal(selectedOrder.items) -
                          calcConsumptionCost(selectedOrder.internalConsumption)
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* ====================================================================
          DRAWER: NUEVO / EDITAR REPUESTO
      ==================================================================== */}
      <Drawer
        isOpen={partDrawerOpen}
        onClose={() => {
          setPartDrawerOpen(false);
          setEditingPartId(null);
        }}
        title={editingPartId ? 'Editar Repuesto / Insumo' : 'Agregar Repuesto o Insumo'}
        subtitle="Registra o actualiza crucetas, electrodos, discos o materiales"
      >
        <form onSubmit={handleSavePart} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Código SKU / Medida
              </label>
              <input
                type="text"
                value={newPart.sku}
                onChange={(e) => setNewPart({ ...newPart, sku: e.target.value })}
                placeholder="Ej: CRU-S8-3510"
                className={`${INPUT_CLS} font-mono uppercase`}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Categoría</label>
              <select
                value={newPart.category}
                onChange={(e) => setNewPart({ ...newPart, category: e.target.value })}
                className={INPUT_CLS}
              >
                {CATEGORIES.filter((c) => c !== 'Todos').map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Nombre del Repuesto / Insumo
            </label>
            <input
              type="text"
              value={newPart.name}
              onChange={(e) => setNewPart({ ...newPart, name: e.target.value })}
              placeholder="Ej: Cruceta Cardán Serie 8"
              className={INPUT_CLS}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">Costo (USD)</label>
              <input
                type="number"
                step="0.01"
                value={newPart.costUsd}
                onChange={(e) => setNewPart({ ...newPart, costUsd: e.target.value })}
                className={`${INPUT_CLS} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Precio Venta (USD)
              </label>
              <input
                type="number"
                step="0.01"
                value={newPart.priceUsd}
                onChange={(e) => setNewPart({ ...newPart, priceUsd: e.target.value })}
                className={`${INPUT_CLS} font-mono font-bold`}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Stock Actual
              </label>
              <input
                type="number"
                min="0"
                value={newPart.stock}
                onChange={(e) => setNewPart({ ...newPart, stock: e.target.value })}
                className={`${INPUT_CLS} font-mono`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Stock Mínimo
              </label>
              <input
                type="number"
                min="1"
                value={newPart.minStock}
                onChange={(e) => setNewPart({ ...newPart, minStock: e.target.value })}
                className={`${INPUT_CLS} font-mono`}
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 border-b-4 border-amber-700 text-zinc-950 font-extrabold uppercase text-sm shadow-xs transition-colors cursor-pointer"
          >
            {editingPartId ? 'Guardar Cambios' : 'Guardar Repuesto'}
          </button>
        </form>
      </Drawer>

      {/* ====================================================================
          DRAWER: REPONER STOCK (ENTRADA DE PROVEEDOR)
      ==================================================================== */}
      <Drawer
        isOpen={Boolean(restockPart)}
        onClose={() => setRestockPart(null)}
        title="Reponer Mercancía"
        subtitle={restockPart ? `${restockPart.sku} • ${restockPart.name}` : ''}
      >
        {restockPart && (
          <form onSubmit={handleConfirmRestock} className="space-y-4">
            <div className="p-4 bg-white rounded-xl border border-zinc-300 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-zinc-500">Stock Actual</span>
              <span className="font-mono text-xl font-black text-zinc-900">
                {restockPart.stock} UDS
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Cantidad Recibida (Unidades a Sumar)
              </label>
              <div className="flex gap-2 mb-2">
                {[5, 10, 20].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRestockQty(String(preset))}
                    className="px-3 py-1 rounded bg-zinc-200 hover:bg-zinc-300 font-mono text-xs font-bold cursor-pointer"
                  >
                    +{preset}
                  </button>
                ))}
              </div>
              <input
                type="number"
                min="1"
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
                className={`${INPUT_CLS} font-mono text-lg font-bold`}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Actualizar Costo Unitario (USD) - Opcional
              </label>
              <input
                type="number"
                step="0.01"
                value={restockNewCost}
                onChange={(e) => setRestockNewCost(e.target.value)}
                className={`${INPUT_CLS} font-mono`}
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 border-b-4 border-emerald-900 text-white font-extrabold uppercase text-sm cursor-pointer"
            >
              Confirmar Entrada al Almacén
            </button>
          </form>
        )}
      </Drawer>

      {/* ====================================================================
          DRAWER: NUEVO CLIENTE / FINCA
      ==================================================================== */}
      <Drawer
        isOpen={clientDrawerOpen}
        onClose={() => setClientDrawerOpen(false)}
        title="Registrar Cliente / Finca"
        subtitle="Agrega productores, talleres o empresas agrícolas"
      >
        <form onSubmit={handleCreateClient} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Nombre / Razón Social / Finca
            </label>
            <input
              type="text"
              value={newClientForm.name}
              onChange={(e) => setNewClientForm({ ...newClientForm, name: e.target.value })}
              placeholder="Ej: Agropecuaria Santa Rosa C.A."
              className={INPUT_CLS}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                RIF / Cédula
              </label>
              <input
                type="text"
                value={newClientForm.rif}
                onChange={(e) => setNewClientForm({ ...newClientForm, rif: e.target.value })}
                placeholder="J-12345678-9"
                className={`${INPUT_CLS} font-mono uppercase`}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Teléfono / WhatsApp
              </label>
              <input
                type="text"
                value={newClientForm.phone}
                onChange={(e) => setNewClientForm({ ...newClientForm, phone: e.target.value })}
                placeholder="04141234567"
                className={`${INPUT_CLS} font-mono`}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Maquinaria / Equipo Principal (Opcional)
            </label>
            <input
              type="text"
              value={newClientForm.equipment}
              onChange={(e) => setNewClientForm({ ...newClientForm, equipment: e.target.value })}
              placeholder="Ej: Tractor New Holland TS6020"
              className={INPUT_CLS}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">
              Saldo Pendiente Inicial (USD)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={newClientForm.balanceUsd}
              onChange={(e) => setNewClientForm({ ...newClientForm, balanceUsd: e.target.value })}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>

          <button
            type="submit"
            className="btn-steel-sheen w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 border-b-4 border-amber-700 text-zinc-950 font-extrabold uppercase text-sm cursor-pointer"
          >
            Guardar Cliente
          </button>
        </form>
      </Drawer>

      {/* ====================================================================
          DRAWER: PROCESAR DESPACHO
      ==================================================================== */}
      <Drawer
        isOpen={Boolean(orderToDispatch)}
        onClose={() => setOrderToDispatch(null)}
        title="Procesar Despacho"
        subtitle={
          orderToDispatch ? `${orderToDispatch.id} • ${orderToDispatch.clientName}` : ''
        }
      >
        {orderToDispatch && (
          <form onSubmit={handleConfirmDispatch} className="space-y-4">
            <div className="p-4 bg-white rounded-xl border border-zinc-300 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="font-semibold text-zinc-500">Total Orden</span>
                <span className="font-mono font-bold text-zinc-900">
                  {formatUsd(calcItemsTotal(orderToDispatch.items))}
                </span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span className="font-semibold">Abonado Previo</span>
                <span className="font-mono font-semibold">
                  -{formatUsd(calcDepositsTotal(orderToDispatch.deposits))}
                </span>
              </div>
              <div className="border-t border-zinc-200 pt-2.5 flex justify-between text-base font-bold">
                <span className="text-zinc-900">RESTA POR COBRAR</span>
                <span className="font-mono text-orange-600">
                  {formatUsd(
                    Math.max(
                      0,
                      calcItemsTotal(orderToDispatch.items) -
                        calcDepositsTotal(orderToDispatch.deposits)
                    )
                  )}
                </span>
              </div>
              <div className="text-right font-mono text-xs text-zinc-500">
                {formatBs(
                  Math.max(
                    0,
                    calcItemsTotal(orderToDispatch.items) -
                      calcDepositsTotal(orderToDispatch.deposits)
                  )
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-2">
                Método de Pago del Saldo Restante
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setDispatchPaymentMethod(method)}
                    className={`p-2.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      dispatchPaymentMethod === method
                        ? 'bg-zinc-900 text-amber-400 border-zinc-900'
                        : 'bg-white text-zinc-700 border-zinc-300 hover:bg-zinc-50'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 border-b-4 border-emerald-900 text-white font-bold uppercase text-sm flex items-center justify-center gap-2 shadow-xs transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Confirmar Despacho y Generar Nota
            </button>
          </form>
        )}
      </Drawer>

      {/* ====================================================================
          DRAWER: NOTA DE ENTREGA (USA DATOS CONFIGURABLES DEL TALLER)
      ==================================================================== */}
      <Drawer
        isOpen={Boolean(activeDeliveryNote)}
        onClose={() => setActiveDeliveryNote(null)}
        title={activeDeliveryNote ? `Nota de Entrega ${activeDeliveryNote.id}` : ''}
        subtitle="Documento oficial de entrega listo para imprimir o enviar"
      >
        {activeDeliveryNote && (
          <div className="space-y-4">
            <div className="flex gap-2 print:hidden">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-amber-400 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                Imprimir / PDF
              </button>
              <button
                onClick={() => sendDeliveryNoteWhatsApp(activeDeliveryNote)}
                className="flex-1 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </button>
            </div>

            <div
              id="printable-delivery-note"
              className="bg-white rounded-xl border border-zinc-300 p-5 space-y-4 text-xs shadow-xs"
            >
              <div className="flex justify-between items-start border-b border-zinc-200 pb-3.5">
                <div>
                  <h3 className="font-bold text-base uppercase text-zinc-900">
                    {workshopConfig.name}
                  </h3>
                  <p className="text-[11px] text-zinc-600">{workshopConfig.subtitle}</p>
                  <p className="text-[10px] font-mono text-zinc-500 mt-0.5">
                    RIF: {workshopConfig.rif} • Tel: {workshopConfig.phone}
                  </p>
                  {workshopConfig.address && (
                    <p className="text-[10px] text-zinc-500">{workshopConfig.address}</p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono text-sm font-bold bg-zinc-900 text-amber-400 px-2.5 py-0.5 rounded-md inline-block">
                    {activeDeliveryNote.id}
                  </div>
                  <div className="font-mono text-[10px] text-zinc-500 mt-1">
                    {activeDeliveryNote.date}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-zinc-50 rounded-lg p-3 border border-zinc-200">
                <div>
                  <span className="font-semibold uppercase text-[10px] text-zinc-400 block">
                    Cliente / Finca
                  </span>
                  <span className="font-bold text-zinc-900">{activeDeliveryNote.clientName}</span>
                  <span className="block font-mono text-[10px] text-zinc-500">
                    RIF: {activeDeliveryNote.clientRif}
                  </span>
                </div>
                <div>
                  <span className="font-semibold uppercase text-[10px] text-zinc-400 block">
                    Maquinaria / Origen
                  </span>
                  <span className="font-bold text-zinc-900">
                    {activeDeliveryNote.machinery || 'N/A'}
                  </span>
                  <span className="block font-mono text-[10px] text-zinc-500">
                    {activeDeliveryNote.orderId} • {activeDeliveryNote.paymentMethod}
                  </span>
                  {activeDeliveryNote.technician && (
                    <span className="block font-mono text-[10px] text-zinc-600">
                      Técnico: {activeDeliveryNote.technician}
                    </span>
                  )}
                </div>
              </div>

              <div className="border-t border-b border-zinc-200 py-2.5 space-y-1.5">
                {activeDeliveryNote.items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-2 text-zinc-700">
                    <span>
                      <strong className="font-mono text-zinc-900">{item.qty}x</strong>{' '}
                      {item.description}
                    </span>
                    <span className="font-mono font-semibold text-zinc-900 shrink-0">
                      {formatUsd(item.qty * item.unitPriceUsd)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-1 font-mono">
                <div className="flex justify-between font-bold text-sm text-zinc-900">
                  <span>TOTAL USD:</span>
                  <span>{formatUsd(activeDeliveryNote.totalUsd)}</span>
                </div>
                <div className="flex justify-between text-zinc-500 text-[11px]">
                  <span>
                    TOTAL BS (Tasa {Number(activeDeliveryNote.exchangeRate).toFixed(2)}):
                  </span>
                  <span>
                    {Number(activeDeliveryNote.totalBs).toLocaleString('es-VE', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}{' '}
                    Bs
                  </span>
                </div>
                <div className="border-t border-zinc-200 pt-2 mt-2 space-y-0.5 text-[11px]">
                  <div className="flex justify-between text-emerald-700">
                    <span>Abonado previamente:</span>
                    <span>{formatUsd(activeDeliveryNote.paidPreviouslyUsd)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-zinc-900">
                    <span>Pagado al retirar:</span>
                    <span>{formatUsd(activeDeliveryNote.paidAtDispatchUsd)}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-10 text-center text-[11px] font-semibold uppercase text-zinc-600">
                <div className="border-t border-zinc-400 pt-1.5">Entregado Por</div>
                <div className="border-t border-zinc-400 pt-1.5">Recibido Conforme</div>
              </div>
            </div>
          </div>
        )}
      </Drawer>

      {/* ====================================================================
          DRAWER: REGISTRAR ABONO A CLIENTE
      ==================================================================== */}
      <Drawer
        isOpen={Boolean(clientForPayment)}
        onClose={() => setClientForPayment(null)}
        title="Registrar Abono a Cuenta"
        subtitle={clientForPayment ? clientForPayment.name : ''}
      >
        {clientForPayment && (
          <form onSubmit={handleRegisterAbono} className="space-y-4">
            <div className="p-4 bg-white rounded-xl border border-zinc-300 flex justify-between items-center">
              <span className="text-xs font-semibold uppercase text-zinc-500">Saldo Actual</span>
              <span className="font-mono text-lg font-bold text-orange-600 tabular-nums">
                {formatUsd(clientForPayment.balanceUsd)}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Monto del Abono (USD)
              </label>
              <input
                type="number"
                step="0.01"
                max={clientForPayment.balanceUsd}
                value={paymentAmountUsd}
                onChange={(e) => setPaymentAmountUsd(e.target.value)}
                className={`${INPUT_CLS} font-mono text-lg font-bold`}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Método de Pago
              </label>
              <select
                value={clientPaymentMethod}
                onChange={(e) => setClientPaymentMethod(e.target.value)}
                className={INPUT_CLS}
              >
                {PAYMENT_METHODS.filter((m) => m !== 'Crédito').map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 border-b-4 border-emerald-900 text-white font-bold uppercase text-sm shadow-xs transition-colors cursor-pointer"
            >
              Confirmar Abono
            </button>
          </form>
        )}
      </Drawer>
    </div>
  );
}