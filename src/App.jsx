import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';

// ============================================================================
// SUPABASE KONFIGURATION
// Funktioniert komplett ohne externe Pakete über die native Supabase REST-API
// ============================================================================
const SUPABASE_URL = 'https://cnlflqwsobsszyktaecn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9nHh_f1SSXnXCgvL38t66Q_OLKmgeuv';

const isSupabaseConfigured =
  typeof SUPABASE_URL === 'string' &&
  typeof SUPABASE_ANON_KEY === 'string' &&
  SUPABASE_URL !== 'DEINE_SUPABASE_URL' &&
  SUPABASE_ANON_KEY !== 'DEIN_SUPABASE_ANON_KEY' &&
  SUPABASE_URL.startsWith('http');

const BARKEEPER_PIN = '7788';
const LS_BARKEEPER_KEY = 'barkeeper_unlocked';
const LS_ORDERS_KEY = 'stand_orders_fallback_v1';

// ============================================================================
// NATIVE FETCH-BASIERTE SUPABASE REST-API HELPER (0 externe Abhängigkeiten)
// ============================================================================
const supabaseRestHeaders = () => ({
  apikey: SUPABASE_ANON_KEY,
  Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  'Content-Type': 'application/json',
});

const supabaseFetchOrders = async () => {
  if (!isSupabaseConfigured) return null;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const cleanUrl = SUPABASE_URL.replace(/\/+$/, '');
  const endpoint = `${cleanUrl}/rest/v1/orders?select=*&created_at=gte.${encodeURIComponent(
    startOfDay.toISOString()
  )}&order=created_at.desc`;

  const response = await fetch(endpoint, {
    method: 'GET',
    headers: supabaseRestHeaders(),
  });
  if (!response.ok) return null;
  return await response.json();
};

const supabaseInsertOrder = async (payload) => {
  if (!isSupabaseConfigured) return null;
  const cleanUrl = SUPABASE_URL.replace(/\/+$/, '');
  const endpoint = `${cleanUrl}/rest/v1/orders`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      ...supabaseRestHeaders(),
      Prefer: 'return=representation',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) return null;
  const rows = await response.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
};

const supabaseUpdateOrderStatus = async (orderId, nextStatus) => {
  if (!isSupabaseConfigured) return false;
  const cleanUrl = SUPABASE_URL.replace(/\/+$/, '');
  const endpoint = `${cleanUrl}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}`;

  const response = await fetch(endpoint, {
    method: 'PATCH',
    headers: {
      ...supabaseRestHeaders(),
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ status: nextStatus }),
  });
  return response.ok;
};

// ============================================================================
// EIGENE INLINE-SVG ICONS (Keine externen Icon-Pakete -> 0% Absturzrisiko)
// ============================================================================
const IconWine = ({ className = 'w-6 h-6' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 22h8" />
    <path d="M12 15v7" />
    <path d="M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5Z" />
    <path d="M7 10h10" />
  </svg>
);

const IconCupSoda = ({ className = 'w-6 h-6' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m6 8 1.75 12.28a2 2 0 0 0 2 1.72h4.54a2 2 0 0 0 2-1.72L18 8" />
    <path d="M5 8h14" />
    <path d="M7 15a6.47 6.47 0 0 1 5 0 6.47 6.47 0 0 0 5 0" />
    <path d="m12 8 1-6h2" />
  </svg>
);

const IconArrowLeft = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="m12 19-7-7 7-7" />
    <path d="M19 12H5" />
  </svg>
);

const IconPlus = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14" />
    <path d="M12 5v14" />
  </svg>
);

const IconMinus = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12h14" />
  </svg>
);

const IconBag = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
    <path d="M3 6h18" />
    <path d="M16 10a4 4 0 0 1-8 0" />
  </svg>
);

const IconTrash = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 6h18" />
    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
  </svg>
);

const IconUser = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const IconBanknote = ({ className = 'w-6 h-6' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="12" x="2" y="6" rx="2" />
    <circle cx="12" cy="12" r="2" />
    <path d="M6 12h.01M18 12h.01" />
  </svg>
);

const IconCard = ({ className = 'w-6 h-6' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="14" x="2" y="5" rx="2" />
    <line x1="2" x2="22" y1="10" y2="10" />
  </svg>
);

const IconBell = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
  </svg>
);

const IconClock = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </svg>
);

const IconCheckCircle = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

const IconVolumeOn = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
  </svg>
);

const IconVolumeOff = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <line x1="23" x2="17" y1="9" y2="15" />
    <line x1="17" x2="23" y1="9" y2="15" />
  </svg>
);

const IconLock = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const IconUndo = ({ className = 'w-4 h-4' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 7v6h6" />
    <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
  </svg>
);

const IconClose = ({ className = 'w-5 h-5' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

// ============================================================================
// SORTIMENT (Heiße Getränke jeweils ganz oben in jeder Kategorie)
// ============================================================================
const INITIAL_MENU = {
  alcoholic: [
    {
      id: 'alc-hot-aperol',
      name: 'Hot Aperol',
      description: 'Mit heißem Apfelsaft, nicht komplett heiß',
      variants: [
        { id: 'alc-hot-aperol-klein', label: 'Klein', price: 3.5 },
        { id: 'alc-hot-aperol-gross', label: 'Groß', price: 6.0 },
      ],
    },
    {
      id: 'alc-hot-captain',
      name: 'Hot Captain Morgan',
      description: 'Mit heißem Apfelsaft',
      variants: [
        { id: 'alc-hot-captain-klein', label: 'Klein', price: 3.5 },
        { id: 'alc-hot-captain-gross', label: 'Groß', price: 6.0 },
      ],
    },
    { id: 'alc-gluehwein', name: 'Glühwein', price: 3.5 },
    { id: 'alc-gluehwein-amaretto', name: 'Glühwein + Amaretto', price: 4.0 },
    { id: 'alc-prosecco', name: 'Prosecco', price: 3.5 },
    { id: 'alc-wein', name: 'Wein', price: 3.5 },
    { id: 'alc-weinschorle-suess', name: 'Weinschorle süß', price: 3.5 },
    { id: 'alc-weinschorle-sauer', name: 'Weinschorle sauer', price: 3.5 },
    { id: 'alc-aperol-spritz', name: 'Aperol-Spritz', price: 6.0 },
    { id: 'alc-campari-spritz', name: 'Campari-Spritz', price: 6.0 },
    { id: 'alc-whisky-cola', name: 'Whisky-Cola', price: 6.0 },
    { id: 'alc-captain-cola', name: 'Captain Morgan-Cola', price: 6.0 },
    { id: 'alc-wildberry-lillet', name: 'Wildberry-Lillet', price: 6.0 },
  ],
  nonAlcoholic: [
    {
      id: 'non-heisser-apfelsaft',
      name: 'Heißer Apfelsaft',
      variants: [
        { id: 'non-heisser-apfelsaft-klein', label: 'Klein', price: 2.5 },
        { id: 'non-heisser-apfelsaft-gross', label: 'Groß', price: 3.5 },
      ],
    },
    { id: 'non-kinder-punsch', name: 'Kinder Punsch Apfel-Mandarine', price: 3.5 },
    {
      id: 'non-sprudel-wasser',
      name: 'Sprudel Wasser',
      variants: [
        { id: 'non-sprudel-wasser-klein', label: 'Klein', price: 1.5 },
        { id: 'non-sprudel-wasser-gross', label: 'Groß', price: 2.5 },
      ],
    },
    { id: 'non-orange-maracuja', name: 'Orange-Maracuja Limo', price: 3.0 },
    { id: 'non-bionade-holunder', name: 'Bionade Holunder', price: 3.0 },
    { id: 'non-apfelschorle', name: 'Apfelschorle', price: 3.0 },
    {
      id: 'non-kinder-lillet',
      name: 'Kinder Lillet',
      description: 'Nur Wildberry mit Beeren',
      price: 3.0,
    },
  ],
};

// Preisformatierung (z. B. "6,00 €")
const formatPrice = (amount) => {
  return Number(amount || 0).toFixed(2).replace('.', ',') + ' €';
};

// ============================================================================
// WEB AUDIO API SOUND-ENGINE (Entsperrt Audio beim ersten Tipp für Handys)
// ============================================================================
let sharedAudioCtx = null;

const getOrUnlockAudioContext = () => {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => {});
    }

    // Stiller 1ms-Impuls zum Entsperren auf iOS/Android
    const buffer = sharedAudioCtx.createBuffer(1, 1, 22050);
    const source = sharedAudioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(sharedAudioCtx.destination);
    source.start(0);

    return sharedAudioCtx;
  } catch (err) {
    return null;
  }
};

// 1. Barkeeper-Sound bei neuer Bestellung: Doppel-Gong (880Hz + 1108.73Hz)
const playBarkeeperIncomingSound = () => {
  try {
    const ctx = getOrUnlockAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [880, 1108.73]; // A5 -> C#6

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.28, now + idx * 0.14 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.48);
    });
  } catch (err) {
    // Sicher abfangen
  }
};

// 2. Kunden-Sound wenn Getränk abholbereit ist: Aufsteigender Dreiklang + Vibration
const playCustomerReadySound = () => {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([200, 100, 200]);
    }
  } catch (err) {
    // Vibration nicht unterstützt
  }

  try {
    const ctx = getOrUnlockAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);

      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.3, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.52);
    });
  } catch (err) {
    // Sicher abfangen
  }
};

// Datenbank-Zeile aus Supabase in App-Format umwandeln
const mapRowToOrder = (row) => {
  const created = row.created_at ? new Date(row.created_at) : new Date();
  const timestamp = created.toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return {
    id: String(row.id),
    number: Number(row.order_number ?? row.pickup_number ?? row.number ?? 14),
    items: Array.isArray(row.items) ? row.items : [],
    totalPrice: Number(row.total_price ?? row.totalPrice ?? 0),
    paymentMethod: row.payment_method || row.paymentMethod || 'bar',
    customerName: row.customer_name || row.customerName || '',
    status: row.status || 'preparing', // 'preparing' | 'ready' | 'completed'
    timestamp,
  };
};

// Sicheres Lesen/Schreiben von localStorage
const safeGetStorage = (key, fallback = null) => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const val = window.localStorage.getItem(key);
    return val !== null ? val : fallback;
  } catch (e) {
    return fallback;
  }
};

const safeSetStorage = (key, value) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch (e) {
    // Ignorieren
  }
};

const safeRemoveStorage = (key) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch (e) {
    // Ignorieren
  }
};

export default function App() {
  // Barkeeper-Freischaltung aus localStorage lesen (Standard: false -> immer Kunden-Ansicht)
  const [isBarkeeperUnlocked, setIsBarkeeperUnlocked] = useState(() => {
    return safeGetStorage(LS_BARKEEPER_KEY) === 'true';
  });

  // PIN-Modal State (ausgelöst durch 5x Tippen oben rechts innerhalb von 2,5 Sekunden)
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const secretTapTimestampsRef = useRef([]);

  // Kunden-Navigation: 'home' | 'alcoholic' | 'nonAlcoholic' | 'checkout' | 'status'
  const [view, setView] = useState('home');

  // Warenkorb: { [itemId]: quantity }
  const [cart, setCart] = useState({});

  // Checkout-Felder
  const [paymentMethod, setPaymentMethod] = useState('bar'); // 'bar' | 'karte'
  const [customerName, setCustomerName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Bestellungen (Echtzeit via Supabase REST-API oder Fallback im localStorage)
  const [orders, setOrders] = useState(() => {
    if (isSupabaseConfigured) return [];
    try {
      const saved = safeGetStorage(LS_ORDERS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Aktuelle Bestell-ID des Kunden für Status-Überwachung & Fertig-Sound
  const [activeCustomerOrderId, setActiveCustomerOrderId] = useState(null);
  const previousCustomerStatusRef = useRef(null);

  // Barkeeper-Tabs & Ton
  const [barkeeperTab, setBarkeeperTab] = useState('open'); // 'open' | 'done'
  const [soundEnabled, setSoundEnabled] = useState(true);
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const isBarkeeperRef = useRef(isBarkeeperUnlocked);
  isBarkeeperRef.current = isBarkeeperUnlocked;

  const usedNumbersRef = useRef(new Set());
  const knownOrderIdsRef = useRef(new Set());
  const hasInitialLoadedRef = useRef(false);

  // AudioContext beim ersten Tippen irgendwo auf dem Bildschirm entsperren
  useEffect(() => {
    const unlockOnce = () => {
      getOrUnlockAudioContext();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('touchstart', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('touchstart', unlockOnce);
    };
  }, []);

  // Fallback-Synchronisation zwischen Browser-Tabs (wenn Supabase noch nicht eingetragen ist)
  useEffect(() => {
    if (isSupabaseConfigured) return;

    const handleStorageSync = (e) => {
      if (e.key === LS_ORDERS_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setOrders((prev) => {
            if (
              isBarkeeperRef.current &&
              soundEnabledRef.current &&
              parsed.length > prev.length
            ) {
              playBarkeeperIncomingSound();
            }
            return parsed;
          });
        } catch (err) {
          // Ignorieren
        }
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  // ==========================================================================
  // SUPABASE REST-API POLLING (Alle 2,5 Sekunden synchronisieren ohne externe Libs)
  // ==========================================================================
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let isMounted = true;

    const syncOrdersFromSupabase = async () => {
      try {
        const rows = await supabaseFetchOrders();
        if (!rows || !isMounted) return;

        const mapped = rows.map(mapRowToOrder);

        // Prüfen, ob neue Bestellungen seit dem letzten Abruf eingetroffen sind
        if (hasInitialLoadedRef.current) {
          const hasNewOrder = mapped.some(
            (o) => !knownOrderIdsRef.current.has(o.id)
          );
          if (hasNewOrder && isBarkeeperRef.current && soundEnabledRef.current) {
            playBarkeeperIncomingSound();
          }
        }

        knownOrderIdsRef.current = new Set(mapped.map((o) => o.id));
        hasInitialLoadedRef.current = true;
        setOrders(mapped);
      } catch (err) {
        // Netzwerkfehler abfangen, damit die UI niemals abstürzt
      }
    };

    syncOrdersFromSupabase();
    const intervalId = setInterval(syncOrdersFromSupabase, 2500);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
    };
  }, []);

  // ==========================================================================
  // GEHEIMER 5-FACH-TIPP OBEN RECHTS (innerhalb von 2,5 Sekunden)
  // ==========================================================================
  const handleSecretCornerTap = () => {
    getOrUnlockAudioContext();
    if (isBarkeeperUnlocked) return;

    const now = Date.now();
    const recentTaps = secretTapTimestampsRef.current.filter(
      (ts) => now - ts <= 2500
    );
    recentTaps.push(now);
    secretTapTimestampsRef.current = recentTaps;

    if (recentTaps.length >= 5) {
      secretTapTimestampsRef.current = [];
      setPinInput('');
      setPinError(false);
      setShowPinModal(true);
    }
  };

  // PIN-Eingabe prüfen (7788)
  const handlePinDigit = (digit) => {
    getOrUnlockAudioContext();
    if (pinInput.length >= 4) return;

    const nextPin = pinInput + digit;
    setPinInput(nextPin);
    setPinError(false);

    if (nextPin.length === 4) {
      if (nextPin === BARKEEPER_PIN) {
        safeSetStorage(LS_BARKEEPER_KEY, 'true');
        setIsBarkeeperUnlocked(true);
        setShowPinModal(false);
        setPinInput('');
        playBarkeeperIncomingSound();
      } else {
        setPinError(true);
        setTimeout(() => {
          setPinInput('');
          setPinError(false);
        }, 650);
      }
    }
  };

  // Barkeeper wieder sperren -> zurück zur reinen Kunden-Ansicht
  const handleLockBarkeeper = () => {
    safeRemoveStorage(LS_BARKEEPER_KEY);
    setIsBarkeeperUnlocked(false);
    setView('home');
  };

  // Flache Liste aller bestellbaren Produkte & Varianten
  const allItems = useMemo(() => {
    const list = [];
    [...INITIAL_MENU.alcoholic, ...INITIAL_MENU.nonAlcoholic].forEach((item) => {
      if (item.variants) {
        item.variants.forEach((v) => {
          list.push({
            id: v.id,
            name: `${item.name} (${v.label})`,
            price: v.price,
          });
        });
      } else {
        list.push({
          id: item.id,
          name: item.name,
          price: item.price,
        });
      }
    });
    return list;
  }, []);

  // Warenkorb-Zusammenfassung berechnen
  const cartSummary = useMemo(() => {
    let totalCount = 0;
    let totalPrice = 0;
    const items = [];

    Object.entries(cart).forEach(([id, qty]) => {
      if (qty > 0) {
        const product = allItems.find((p) => p.id === id);
        if (product) {
          totalCount += qty;
          totalPrice += product.price * qty;
          items.push({ ...product, quantity: qty });
        }
      }
    });

    return { totalCount, totalPrice, items };
  }, [cart, allItems]);

  // Menge im Warenkorb ändern
  const updateQuantity = (itemId, delta) => {
    getOrUnlockAudioContext();
    setCart((prev) => {
      const current = prev[itemId] || 0;
      const next = Math.max(0, current + delta);
      const copy = { ...prev };
      if (next === 0) {
        delete copy[itemId];
      } else {
        copy[itemId] = next;
      }
      return copy;
    });
  };

  // Eindeutige 2-stellige Abholnummer (10–99)
  const createPickupNumber = useCallback(() => {
    if (usedNumbersRef.current.size >= 85) {
      usedNumbersRef.current.clear();
    }
    let num;
    do {
      num = Math.floor(10 + Math.random() * 89);
    } while (usedNumbersRef.current.has(num));
    usedNumbersRef.current.add(num);
    return num;
  }, []);

  // Aktive Bestellung des Kunden ermitteln
  const activeCustomerOrder = useMemo(() => {
    if (!activeCustomerOrderId) return null;
    return orders.find((o) => o.id === activeCustomerOrderId) || null;
  }, [orders, activeCustomerOrderId]);

  // Kunden-Fertig-Sound + Vibration auslösen, sobald Bestellung von 'preparing' auf 'ready' springt
  useEffect(() => {
    if (!activeCustomerOrder) {
      previousCustomerStatusRef.current = null;
      return;
    }

    const prevStatus = previousCustomerStatusRef.current;
    const currentStatus = activeCustomerOrder.status;

    if (prevStatus === 'preparing' && currentStatus === 'ready') {
      playCustomerReadySound();
    }

    previousCustomerStatusRef.current = currentStatus;
  }, [activeCustomerOrder]);

  // Barkeeper-Listen & Kennzahlen
  const barkeeperData = useMemo(() => {
    const openOrders = orders.filter((o) => o.status === 'preparing');
    const doneOrders = orders.filter((o) => o.status === 'ready');
    const dailyRevenue = orders.reduce((sum, o) => sum + o.totalPrice, 0);
    return { openOrders, doneOrders, dailyRevenue };
  }, [orders]);

  // Helper zum Speichern im lokalen Fallback
  const persistLocalOrders = (updater) => {
    setOrders((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      try {
        safeSetStorage(LS_ORDERS_KEY, JSON.stringify(next));
      } catch (e) {
        // Ignorieren
      }
      return next;
    });
  };

  // Bestellung durch Kunden absenden (Supabase REST-API oder lokaler Fallback)
  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cartSummary.totalCount === 0 || isSubmitting) return;

    getOrUnlockAudioContext();
    setIsSubmitting(true);

    const pickupNumber = createPickupNumber();
    const cleanName = customerName.trim();
    const nowTime = new Date().toLocaleTimeString('de-DE', {
      hour: '2-digit',
      minute: '2-digit',
    });

    if (isSupabaseConfigured) {
      try {
        const insertedRow = await supabaseInsertOrder({
          order_number: pickupNumber,
          items: cartSummary.items,
          total_price: cartSummary.totalPrice,
          payment_method: paymentMethod,
          customer_name: cleanName || null,
          status: 'preparing',
        });

        if (insertedRow) {
          const created = mapRowToOrder(insertedRow);
          knownOrderIdsRef.current.add(created.id);
          setOrders((prev) =>
            prev.some((o) => o.id === created.id) ? prev : [created, ...prev]
          );
          setActiveCustomerOrderId(created.id);
          previousCustomerStatusRef.current = 'preparing';
          setCart({});
          setView('status');
          setIsSubmitting(false);
          return;
        }
      } catch (err) {
        // Bei Netzwerkfehler auf lokalen Zustand zurückfallen
      }
    }

    // Fallback (wenn Supabase-Keys noch Platzhalter sind)
    const fallbackOrder = {
      id: `ord-${Date.now()}-${pickupNumber}`,
      number: pickupNumber,
      items: cartSummary.items,
      totalPrice: cartSummary.totalPrice,
      paymentMethod,
      customerName: cleanName,
      status: 'preparing',
      timestamp: nowTime,
    };

    persistLocalOrders((prev) => [fallbackOrder, ...prev]);
    setActiveCustomerOrderId(fallbackOrder.id);
    previousCustomerStatusRef.current = 'preparing';
    setCart({});
    setView('status');
    setIsSubmitting(false);
  };

  // Barkeeper: Testbestellung im lokalen Demo-Modus auslösen
  const handleCreateDemoOrder = () => {
    getOrUnlockAudioContext();
    const pickupNumber = createPickupNumber();
    const demoNames = ['Lukas', 'Marie', 'Jonas', 'Sophie', 'Tim'];
    const randomName = demoNames[Math.floor(Math.random() * demoNames.length)];
    const demoOrder = {
      id: `ord-${Date.now()}-${pickupNumber}`,
      number: pickupNumber,
      items: [
        { id: 'alc-aperol-spritz', name: 'Aperol-Spritz', price: 6.0, quantity: 2 },
        { id: 'non-apfelschorle', name: 'Apfelschorle', price: 3.0, quantity: 1 },
      ],
      totalPrice: 15.0,
      paymentMethod: Math.random() > 0.5 ? 'bar' : 'karte',
      customerName: randomName,
      status: 'preparing',
      timestamp: new Date().toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    persistLocalOrders((prev) => [demoOrder, ...prev]);
    if (soundEnabledRef.current) {
      playBarkeeperIncomingSound();
    }
  };

  // Barkeeper: Bestellung auf "Fertig" ('ready') setzen
  const handleMarkReady = async (orderId) => {
    getOrUnlockAudioContext();

    if (isSupabaseConfigured) {
      try {
        await supabaseUpdateOrderStatus(orderId, 'ready');
      } catch (err) {
        // Ignorieren
      }
    }

    persistLocalOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'ready' } : o))
    );
  };

  // Barkeeper: Bestellung abschließen ('completed')
  const handleCompleteOrder = async (orderId) => {
    if (isSupabaseConfigured) {
      try {
        await supabaseUpdateOrderStatus(orderId, 'completed');
      } catch (err) {
        // Ignorieren
      }
    }

    persistLocalOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'completed' } : o))
    );
  };

  // Barkeeper: Bestellung zurück auf "Offen" ('preparing') setzen
  const handleReopenOrder = async (orderId) => {
    if (isSupabaseConfigured) {
      try {
        await supabaseUpdateOrderStatus(orderId, 'preparing');
      } catch (err) {
        // Ignorieren
      }
    }

    persistLocalOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'preparing' } : o))
    );
  };

  // Kunde: Neue Bestellung starten
  const handleNewCustomerOrder = () => {
    setActiveCustomerOrderId(null);
    previousCustomerStatusRef.current = null;
    setCustomerName('');
    setView('home');
  };

  return (
    <div className="min-h-screen bg-stone-200 flex items-center justify-center sm:p-4 font-sans text-stone-900">
      {/* ==================================================================== */}
      {/* SMARTPHONE-CONTAINER (Startet immer direkt in der Kunden-Ansicht)    */}
      {/* ==================================================================== */}
      <div className="w-full max-w-md h-screen sm:h-[840px] sm:max-h-[880px] bg-stone-50 sm:rounded-[2.5rem] sm:shadow-2xl sm:border-[8px] sm:border-stone-900 flex flex-col overflow-hidden relative">
        
        {/* UNSICHTBARE GEHEIME TIPP-ZONE OBEN RECHTS (64x64px, 5x innerhalb 2,5s) */}
        {!isBarkeeperUnlocked && (
          <button
            type="button"
            onClick={handleSecretCornerTap}
            aria-label="Stand-Zugang"
            className="absolute top-0 right-0 w-16 h-16 z-40 bg-transparent border-0 outline-none focus:outline-none cursor-default select-none"
            style={{ WebkitTapHighlightColor: 'transparent' }}
          />
        )}

        {/* ================================================================== */}
        {/* 1. KUNDEN-ANSICHT                                                  */}
        {/* ================================================================== */}
        {!isBarkeeperUnlocked && (
          <>
            {/* Header nur im Checkout, Status-Screen oder wenn auf Startseite Artikel im Warenkorb liegen */}
            {(view === 'checkout' ||
              view === 'status' ||
              (view === 'home' && cartSummary.totalCount > 0)) && (
              <header className="bg-white border-b border-stone-200 px-5 py-4 flex items-center justify-between sticky top-0 z-20">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 block">
                    Schnellbestellung am Stand
                  </span>
                  <h1 className="text-xl font-extrabold tracking-tight text-stone-900">
                    Dein Getränkestand
                  </h1>
                </div>
                {view !== 'status' && cartSummary.totalCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setView('checkout')}
                    className="relative bg-stone-900 text-white p-2.5 rounded-full active:scale-95 transition-transform mr-4"
                    aria-label="Warenkorb öffnen"
                  >
                    <IconBag className="w-5 h-5" />
                    <span className="absolute -top-1 -right-1 bg-amber-500 text-stone-950 text-xs font-extrabold w-5 h-5 rounded-full flex items-center justify-center">
                      {cartSummary.totalCount}
                    </span>
                  </button>
                )}
              </header>
            )}

            {/* Hauptbereich der Kunden-App */}
            <main
              className={`flex-1 overflow-y-auto p-5 pb-32 ${
                view === 'home' ? 'flex flex-col justify-center items-center' : ''
              }`}
            >
              {/* STARTSEITE ('home'): Nur die zwei großen zentrierten Buttons */}
              {view === 'home' && (
                <div className="w-full flex flex-col justify-center items-center space-y-5">
                  <button
                    type="button"
                    onClick={() => {
                      getOrUnlockAudioContext();
                      setView('alcoholic');
                    }}
                    className="group w-full text-left bg-gradient-to-br from-amber-500 to-orange-600 text-white p-7 rounded-3xl shadow-lg shadow-orange-500/20 active:scale-[0.98] transition-all flex items-center justify-between"
                  >
                    <h3 className="text-2xl font-extrabold tracking-tight leading-snug">
                      Alkoholische
                      <br />
                      Getränke
                    </h3>
                    <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <IconWine className="w-8 h-8 text-white" />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      getOrUnlockAudioContext();
                      setView('nonAlcoholic');
                    }}
                    className="group w-full text-left bg-gradient-to-br from-emerald-500 to-teal-600 text-white p-7 rounded-3xl shadow-lg shadow-teal-500/20 active:scale-[0.98] transition-all flex items-center justify-between"
                  >
                    <h3 className="text-2xl font-extrabold tracking-tight leading-snug">
                      Alkoholfreie
                      <br />
                      Getränke
                    </h3>
                    <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                      <IconCupSoda className="w-8 h-8 text-white" />
                    </div>
                  </button>
                </div>
              )}

              {/* KATEGORIE-ANSICHT ('alcoholic' & 'nonAlcoholic') */}
              {(view === 'alcoholic' || view === 'nonAlcoholic') && (
                <div className="space-y-4">
                  {/* Ganz oben in einer Zeile: Zurück-Pfeil links direkt neben dem Titel */}
                  <div className="flex items-center gap-3.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setView('home')}
                      className="w-10 h-10 rounded-2xl bg-white border border-stone-200 text-stone-800 flex items-center justify-center shrink-0 active:scale-95 transition-transform shadow-sm"
                      aria-label="Zurück zur Startseite"
                    >
                      <IconArrowLeft className="w-5 h-5" />
                    </button>
                    <h2 className="text-2xl font-extrabold text-stone-900 leading-tight">
                      {view === 'alcoholic'
                        ? 'Alkoholische Getränke'
                        : 'Alkoholfreie Getränke'}
                    </h2>
                  </div>

                  {/* Getränke-Liste */}
                  <div className="space-y-3">
                    {INITIAL_MENU[view].map((item) => {
                      if (item.variants) {
                        const totalVariantQty = item.variants.reduce(
                          (sum, v) => sum + (cart[v.id] || 0),
                          0
                        );
                        return (
                          <div
                            key={item.id}
                            className={`bg-white rounded-2xl p-4 border transition-all space-y-3 ${
                              totalVariantQty > 0
                                ? 'border-stone-900 shadow-md'
                                : 'border-stone-200 shadow-sm'
                            }`}
                          >
                            <div>
                              <h3 className="font-bold text-base text-stone-900">
                                {item.name}
                              </h3>
                              {item.description && (
                                <p className="text-xs text-stone-500 mt-0.5">
                                  {item.description}
                                </p>
                              )}
                            </div>

                            <div className="space-y-2 pt-1 border-t border-stone-100">
                              {item.variants.map((variant) => {
                                const qty = cart[variant.id] || 0;
                                return (
                                  <div
                                    key={variant.id}
                                    className="flex items-center justify-between gap-2 bg-stone-50 px-3 py-2 rounded-xl"
                                  >
                                    <div className="flex items-baseline gap-2">
                                      <span className="text-xs font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-md bg-white border border-stone-200 text-stone-700">
                                        {variant.label}
                                      </span>
                                      <span className="font-extrabold text-sm text-stone-900">
                                        {formatPrice(variant.price)}
                                      </span>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                      {qty > 0 && (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() => updateQuantity(variant.id, -1)}
                                            className="w-9 h-9 rounded-xl bg-white border border-stone-200 hover:bg-stone-100 text-stone-800 flex items-center justify-center active:scale-90 transition-transform"
                                            aria-label="Menge verringern"
                                          >
                                            <IconMinus className="w-4 h-4" />
                                          </button>
                                          <span className="w-5 text-center font-extrabold text-base">
                                            {qty}
                                          </span>
                                        </>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => updateQuantity(variant.id, 1)}
                                        className={`w-9 h-9 rounded-xl flex items-center justify-center active:scale-90 transition-transform shadow-sm ${
                                          view === 'alcoholic'
                                            ? 'bg-orange-500 text-white'
                                            : 'bg-emerald-600 text-white'
                                        }`}
                                        aria-label="Hinzufügen"
                                      >
                                        <IconPlus className="w-5 h-5" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      }

                      const qty = cart[item.id] || 0;
                      return (
                        <div
                          key={item.id}
                          className={`bg-white rounded-2xl p-4 border transition-all flex items-center justify-between gap-3 ${
                            qty > 0
                              ? 'border-stone-900 shadow-md'
                              : 'border-stone-200 shadow-sm'
                          }`}
                        >
                          <div className="flex-1 min-w-0">
                            <h3 className="font-bold text-base text-stone-900">
                              {item.name}
                            </h3>
                            {item.description && (
                              <p className="text-xs text-stone-500 mt-0.5">
                                {item.description}
                              </p>
                            )}
                            <p className="font-extrabold text-stone-900 mt-1.5">
                              {formatPrice(item.price)}
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            {qty > 0 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => updateQuantity(item.id, -1)}
                                  className="w-10 h-10 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 flex items-center justify-center active:scale-90 transition-transform"
                                  aria-label="Menge verringern"
                                >
                                  <IconMinus className="w-5 h-5" />
                                </button>
                                <span className="w-6 text-center font-extrabold text-lg">
                                  {qty}
                                </span>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, 1)}
                              className={`w-11 h-11 rounded-xl flex items-center justify-center active:scale-90 transition-transform shadow-sm ${
                                view === 'alcoholic'
                                  ? 'bg-orange-500 text-white'
                                  : 'bg-emerald-600 text-white'
                              }`}
                              aria-label="Hinzufügen"
                            >
                              <IconPlus className="w-6 h-6" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* CHECKOUT ('checkout') */}
              {view === 'checkout' && (
                <form onSubmit={handlePlaceOrder} className="space-y-5">
                  <button
                    type="button"
                    onClick={() => setView('home')}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-stone-700 bg-white border border-stone-200 px-3.5 py-2 rounded-xl active:scale-95 transition-transform shadow-sm"
                  >
                    <IconArrowLeft className="w-4 h-4" />
                    <span>Weiter auswählen</span>
                  </button>

                  <div>
                    <h2 className="text-2xl font-extrabold text-stone-900">
                      Deine Bestellung
                    </h2>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Prüfe deine Auswahl und wähle deine Zahlungsart am Stand.
                    </p>
                  </div>

                  {cartSummary.items.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 text-center border border-stone-200 space-y-3">
                      <p className="text-stone-500 font-medium">
                        Dein Warenkorb ist noch leer.
                      </p>
                      <button
                        type="button"
                        onClick={() => setView('home')}
                        className="px-4 py-2 bg-stone-900 text-white text-sm font-bold rounded-xl"
                      >
                        Getränke aussuchen
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100 overflow-hidden shadow-sm">
                        {cartSummary.items.map((item) => (
                          <div
                            key={item.id}
                            className="p-4 flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="font-bold text-stone-900">
                                <span className="text-orange-600 mr-1.5">
                                  {item.quantity}x
                                </span>
                                {item.name}
                              </p>
                              <p className="text-xs text-stone-500">
                                {formatPrice(item.price)} pro Stück
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-stone-900 mr-2">
                                {formatPrice(item.price * item.quantity)}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, -1)}
                                className="w-8 h-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center"
                              >
                                {item.quantity === 1 ? (
                                  <IconTrash className="w-4 h-4 text-red-500" />
                                ) : (
                                  <IconMinus className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, 1)}
                                className="w-8 h-8 rounded-lg bg-stone-100 text-stone-700 flex items-center justify-center"
                              >
                                <IconPlus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                        <div className="p-4 bg-stone-50 flex items-center justify-between">
                          <span className="font-bold text-stone-600">
                            Gesamtsumme
                          </span>
                          <span className="text-xl font-extrabold text-stone-900">
                            {formatPrice(cartSummary.totalPrice)}
                          </span>
                        </div>
                      </div>

                      {/* Zahlungsart: Bar vs. Karte */}
                      <div className="space-y-2.5">
                        <label className="block text-sm font-extrabold text-stone-900">
                          Wie möchtest du am Stand bezahlen?
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => setPaymentMethod('bar')}
                            className={`p-4 rounded-2xl border-2 text-left transition-all flex flex-col gap-2 ${
                              paymentMethod === 'bar'
                                ? 'border-stone-900 bg-stone-900 text-white shadow-md'
                                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                            }`}
                          >
                            <IconBanknote
                              className={`w-6 h-6 ${
                                paymentMethod === 'bar'
                                  ? 'text-emerald-400'
                                  : 'text-stone-500'
                              }`}
                            />
                            <div>
                              <div className="font-extrabold text-sm">
                                Barzahlung
                              </div>
                              <div
                                className={`text-[11px] ${
                                  paymentMethod === 'bar'
                                    ? 'text-stone-300'
                                    : 'text-stone-400'
                                }`}
                              >
                                Direkt bei Abholung
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPaymentMethod('karte')}
                            className={`p-4 rounded-2xl border-2 text-left transition-all flex flex-col gap-2 ${
                              paymentMethod === 'karte'
                                ? 'border-stone-900 bg-stone-900 text-white shadow-md'
                                : 'border-stone-200 bg-white text-stone-700 hover:border-stone-300'
                            }`}
                          >
                            <IconCard
                              className={`w-6 h-6 ${
                                paymentMethod === 'karte'
                                  ? 'text-amber-400'
                                  : 'text-stone-500'
                              }`}
                            />
                            <div>
                              <div className="font-extrabold text-sm">
                                Kartenzahlung
                              </div>
                              <div
                                className={`text-[11px] ${
                                  paymentMethod === 'karte'
                                    ? 'text-stone-300'
                                    : 'text-stone-400'
                                }`}
                              >
                                EC / Kreditkarte / Handy
                              </div>
                            </div>
                          </button>
                        </div>
                      </div>

                      {/* Optionaler Vorname */}
                      <div className="space-y-1.5">
                        <label
                          htmlFor="customerName"
                          className="block text-sm font-bold text-stone-700"
                        >
                          Dein Vorname{' '}
                          <span className="text-stone-400 font-normal">
                            (optional)
                          </span>
                        </label>
                        <div className="relative">
                          <span className="text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2">
                            <IconUser className="w-4 h-4" />
                          </span>
                          <input
                            id="customerName"
                            type="text"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            placeholder="z. B. Lukas"
                            className="w-full pl-10 pr-4 py-3 bg-white border border-stone-200 rounded-xl text-sm font-medium focus:outline-none focus:border-stone-900"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-4 bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white font-extrabold text-base rounded-2xl shadow-lg shadow-orange-600/25 active:scale-[0.98] transition-all"
                      >
                        {isSubmitting
                          ? 'Wird gesendet...'
                          : `Bestellung abschicken (${formatPrice(cartSummary.totalPrice)})`}
                      </button>
                    </>
                  )}
                </form>
              )}

              {/* STATUS-SCREEN ('status') */}
              {view === 'status' && activeCustomerOrder && (
                <div className="space-y-5 py-2">
                  <div
                    className={`rounded-3xl p-6 text-center transition-colors duration-500 border-2 ${
                      activeCustomerOrder.status === 'ready' ||
                      activeCustomerOrder.status === 'completed'
                        ? 'bg-emerald-600 border-emerald-500 text-white shadow-xl shadow-emerald-600/25'
                        : 'bg-amber-50 border-amber-300 text-stone-900'
                    }`}
                  >
                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider mb-3 bg-black/10">
                      {activeCustomerOrder.status === 'ready' ||
                      activeCustomerOrder.status === 'completed' ? (
                        <>
                          <IconBell className="w-4 h-4" />
                          <span>Abholbereit!</span>
                        </>
                      ) : (
                        <>
                          <IconClock className="w-4 h-4" />
                          <span>In Zubereitung</span>
                        </>
                      )}
                    </div>

                    <p
                      className={`text-xs font-bold uppercase tracking-widest ${
                        activeCustomerOrder.status === 'ready' ||
                        activeCustomerOrder.status === 'completed'
                          ? 'text-emerald-100'
                          : 'text-stone-500'
                      }`}
                    >
                      Deine Abholnummer
                    </p>
                    <div className="text-6xl font-black tracking-tight my-1">
                      #{activeCustomerOrder.number}
                    </div>
                    {activeCustomerOrder.customerName && (
                      <p
                        className={`text-sm font-bold ${
                          activeCustomerOrder.status === 'ready' ||
                          activeCustomerOrder.status === 'completed'
                            ? 'text-white'
                            : 'text-stone-700'
                        }`}
                      >
                        für {activeCustomerOrder.customerName}
                      </p>
                    )}

                    <div
                      className={`mt-4 pt-4 border-t text-sm font-medium ${
                        activeCustomerOrder.status === 'ready' ||
                        activeCustomerOrder.status === 'completed'
                          ? 'border-emerald-500 text-emerald-50'
                          : 'border-amber-200/80 text-stone-600'
                      }`}
                    >
                      {activeCustomerOrder.status === 'ready' ||
                      activeCustomerOrder.status === 'completed' ? (
                        <span className="font-bold text-base flex items-center justify-center gap-2">
                          <IconCheckCircle className="w-5 h-5 shrink-0" />
                          <span>
                            Deine Getränke sind fertig! Bitte vorne abholen.
                          </span>
                        </span>
                      ) : (
                        'Wir mixen deine Getränke gerade frisch. Sobald sie fertig sind, ertönt ein Signal und diese Anzeige wird grün.'
                      )}
                    </div>
                  </div>

                  {/* Bestellübersicht */}
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between text-xs text-stone-500 border-b border-stone-100 pb-2.5">
                      <span>Bestellt um {activeCustomerOrder.timestamp} Uhr</span>
                      <span className="font-bold text-stone-800 bg-stone-100 px-2.5 py-1 rounded-lg">
                        {activeCustomerOrder.paymentMethod === 'bar'
                          ? '💵 Barzahlung'
                          : '💳 Kartenzahlung'}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {activeCustomerOrder.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex justify-between text-sm"
                        >
                          <span className="font-semibold text-stone-800">
                            {item.quantity}x {item.name}
                          </span>
                          <span className="text-stone-600 font-medium">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-stone-100 pt-2.5 flex justify-between items-center font-extrabold text-stone-900">
                      <span>Zu zahlen am Stand</span>
                      <span className="text-lg">
                        {formatPrice(activeCustomerOrder.totalPrice)}
                      </span>
                    </div>
                  </div>

                  {(activeCustomerOrder.status === 'ready' ||
                    activeCustomerOrder.status === 'completed') && (
                    <button
                      type="button"
                      onClick={handleNewCustomerOrder}
                      className="w-full py-3.5 bg-white border border-stone-300 text-stone-800 font-bold text-sm rounded-2xl hover:bg-stone-50 transition-colors"
                    >
                      Weitere Bestellung aufgeben
                    </button>
                  )}
                </div>
              )}
            </main>

            {/* Fixierte Warenkorb-Leiste unten (immer sichtbar in den Kategorien) */}
            {(view === 'alcoholic' ||
              view === 'nonAlcoholic' ||
              (view === 'home' && cartSummary.totalCount > 0)) && (
              <div className="fixed sm:absolute bottom-0 inset-x-0 z-30 p-4 bg-gradient-to-t from-stone-50 via-stone-50 to-transparent pt-6 pointer-events-none">
                {cartSummary.totalCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => setView('checkout')}
                    className="pointer-events-auto w-full bg-stone-900 hover:bg-stone-800 text-white p-4 rounded-2xl shadow-xl flex items-center justify-between active:scale-[0.98] transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <span className="bg-amber-500 text-stone-950 font-extrabold text-sm w-7 h-7 rounded-lg flex items-center justify-center">
                        {cartSummary.totalCount}
                      </span>
                      <span className="font-bold text-sm">
                        Warenkorb ansehen
                      </span>
                    </div>
                    <span className="font-extrabold text-base">
                      {formatPrice(cartSummary.totalPrice)}
                    </span>
                  </button>
                ) : (
                  <div className="pointer-events-auto w-full bg-stone-200/95 text-stone-500 p-4 rounded-2xl border border-stone-300/80 shadow-sm flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="bg-stone-300 text-stone-600 font-extrabold text-sm w-7 h-7 rounded-lg flex items-center justify-center">
                        0
                      </span>
                      <span className="font-bold text-sm">Warenkorb leer</span>
                    </div>
                    <span className="font-extrabold text-base">
                      {formatPrice(0)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ================================================================== */}
        {/* 2. BARKEEPER-STAND ("Stand-Zentrale")                              */}
        {/* ================================================================== */}
        {isBarkeeperUnlocked && (
          <div className="flex-1 flex flex-col bg-stone-950 text-white overflow-hidden">
            {/* Dunkler, kontrastreicher Header */}
            <header className="bg-stone-900 border-b border-stone-800 px-5 pt-4 pb-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isSupabaseConfigured ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                    <span>
                      {isSupabaseConfigured
                        ? 'Supabase Live'
                        : 'Lokaler Modus'}
                    </span>
                  </span>
                  <h1 className="text-xl font-black tracking-tight text-white">
                    Stand-Zentrale
                  </h1>
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Testbestellung im lokalen Modus */}
                  {!isSupabaseConfigured && (
                    <button
                      type="button"
                      onClick={handleCreateDemoOrder}
                      className="px-2.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-extrabold active:scale-95 transition-all"
                      title="Testbestellung simulieren"
                    >
                      + Test
                    </button>
                  )}

                  {/* Ton-An/Aus-Button */}
                  <button
                    type="button"
                    onClick={() => {
                      const nextState = !soundEnabled;
                      setSoundEnabled(nextState);
                      if (nextState) playBarkeeperIncomingSound();
                    }}
                    className={`px-2.5 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1 transition-all ${
                      soundEnabled
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-stone-800 border-stone-700 text-stone-400'
                    }`}
                  >
                    {soundEnabled ? (
                      <>
                        <IconVolumeOn className="w-4 h-4" />
                        <span>Ton</span>
                      </>
                    ) : (
                      <>
                        <IconVolumeOff className="w-4 h-4" />
                        <span>Stumm</span>
                      </>
                    )}
                  </button>

                  {/* Sperren / Kunden-Ansicht Button */}
                  <button
                    type="button"
                    onClick={handleLockBarkeeper}
                    className="px-2.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs font-extrabold flex items-center gap-1.5 active:scale-95 transition-all"
                    title="Zurück zur Kunden-Ansicht sperren"
                  >
                    <IconLock className="w-3.5 h-3.5 text-amber-400" />
                    <span>Sperren</span>
                  </button>
                </div>
              </div>

              {/* Kennzahlen: Offene Bestellungen & Tagesumsatz */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-stone-800/90 border border-stone-700/80 rounded-2xl px-3.5 py-2.5">
                  <span className="text-[11px] font-bold text-stone-400 block">
                    Offene Bestellungen
                  </span>
                  <span className="text-xl font-black text-amber-400">
                    {barkeeperData.openOrders.length}
                  </span>
                </div>

                <div className="bg-stone-800/90 border border-stone-700/80 rounded-2xl px-3.5 py-2.5">
                  <span className="text-[11px] font-bold text-stone-400 block">
                    Tagesumsatz
                  </span>
                  <span className="text-xl font-black text-emerald-400">
                    {formatPrice(barkeeperData.dailyRevenue)}
                  </span>
                </div>
              </div>

              {/* Tabs: "Offen" (mit Zähler) & "Abgeholt / Fertig" */}
              <div className="grid grid-cols-2 gap-1.5 bg-stone-950 p-1 rounded-2xl border border-stone-800">
                <button
                  type="button"
                  onClick={() => setBarkeeperTab('open')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                    barkeeperTab === 'open'
                      ? 'bg-amber-500 text-stone-950 shadow-sm'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  <span>Offen</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                      barkeeperTab === 'open'
                        ? 'bg-stone-950 text-amber-400'
                        : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    {barkeeperData.openOrders.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setBarkeeperTab('done')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                    barkeeperTab === 'done'
                      ? 'bg-emerald-500 text-stone-950 shadow-sm'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  <span>Abgeholt / Fertig</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                      barkeeperTab === 'done'
                        ? 'bg-stone-950 text-emerald-400'
                        : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    {barkeeperData.doneOrders.length}
                  </span>
                </button>
              </div>
            </header>

            {/* Bestellkarten-Liste im Barkeeper-Stand */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
              {/* TAB 1: OFFENE BESTELLUNGEN */}
              {barkeeperTab === 'open' && (
                <>
                  {barkeeperData.openOrders.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12 space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-stone-900 border border-stone-800 flex items-center justify-center text-2xl">
                        🍹
                      </div>
                      <p className="font-extrabold text-base text-stone-200">
                        Keine offenen Bestellungen
                      </p>
                      <p className="text-xs text-stone-400 max-w-xs">
                        Sobald ein Kunde bestellt, erscheint die Bestellung hier sofort mit Signalton.
                      </p>
                      {!isSupabaseConfigured && (
                        <button
                          type="button"
                          onClick={handleCreateDemoOrder}
                          className="mt-2 px-4 py-2.5 rounded-xl bg-amber-500 text-stone-950 font-black text-xs active:scale-95 transition-transform"
                        >
                          + Testbestellung auslösen
                        </button>
                      )}
                    </div>
                  ) : (
                    barkeeperData.openOrders.map((order) => (
                      <div
                        key={order.id}
                        className="rounded-3xl p-4 bg-stone-900 border-2 border-amber-500/75 shadow-lg shadow-amber-500/10 space-y-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-3xl font-black tracking-tight text-white">
                                #{order.number}
                              </span>
                              {order.customerName && (
                                <span className="text-base font-extrabold text-amber-300">
                                  {order.customerName}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-semibold text-stone-400">
                              {order.timestamp} Uhr
                            </span>
                          </div>

                          {order.paymentMethod === 'bar' ? (
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-black text-xs tracking-wide shrink-0">
                              BAR • {formatPrice(order.totalPrice)}
                            </span>
                          ) : (
                            <span className="px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-500/50 text-sky-300 font-black text-xs tracking-wide shrink-0">
                              KARTE • {formatPrice(order.totalPrice)}
                            </span>
                          )}
                        </div>

                        <div className="bg-stone-950 rounded-2xl p-3.5 border border-stone-800 space-y-2">
                          {order.items.map((item, idx) => (
                            <div
                              key={`${order.id}-${item.id || idx}`}
                              className="flex items-center justify-between gap-2 text-base"
                            >
                              <div className="font-extrabold text-white">
                                <span className="inline-block min-w-[2.2rem] text-amber-400 font-black text-lg">
                                  {item.quantity}x
                                </span>
                                <span>{item.name}</span>
                              </div>
                              <span className="text-xs font-bold text-stone-400 shrink-0">
                                {formatPrice(item.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleMarkReady(order.id)}
                          className="w-full py-4 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 active:scale-[0.98] transition-all"
                        >
                          <IconBell className="w-5 h-5" />
                          <span>Fertig & Kunde benachrichtigen</span>
                        </button>
                      </div>
                    ))
                  )}
                </>
              )}

              {/* TAB 2: ABGEHOLT / FERTIG */}
              {barkeeperTab === 'done' && (
                <>
                  {barkeeperData.doneOrders.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12 space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-stone-900 border border-stone-800 flex items-center justify-center text-2xl">
                        ✅
                      </div>
                      <p className="font-extrabold text-base text-stone-200">
                        Keine abholbereiten Bestellungen
                      </p>
                      <p className="text-xs text-stone-400 max-w-xs">
                        Fertig gemeldete Bestellungen erscheinen hier, bis der Kunde sie abgeholt hat.
                      </p>
                    </div>
                  ) : (
                    barkeeperData.doneOrders.map((order) => (
                      <div
                        key={order.id}
                        className="rounded-3xl p-4 bg-stone-900 border-2 border-emerald-500/70 shadow-lg shadow-emerald-500/10 space-y-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-3xl font-black tracking-tight text-white">
                                #{order.number}
                              </span>
                              {order.customerName && (
                                <span className="text-base font-extrabold text-emerald-300">
                                  {order.customerName}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-semibold text-stone-400">
                              {order.timestamp} Uhr • Kunde benachrichtigt
                            </span>
                          </div>

                          {order.paymentMethod === 'bar' ? (
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-black text-xs tracking-wide shrink-0">
                              BAR • {formatPrice(order.totalPrice)}
                            </span>
                          ) : (
                            <span className="px-3 py-1.5 rounded-xl bg-sky-500/20 border border-sky-500/50 text-sky-300 font-black text-xs tracking-wide shrink-0">
                              KARTE • {formatPrice(order.totalPrice)}
                            </span>
                          )}
                        </div>

                        <div className="bg-stone-950 rounded-2xl p-3.5 border border-stone-800 space-y-1.5">
                          {order.items.map((item, idx) => (
                            <div
                              key={`${order.id}-${item.id || idx}`}
                              className="flex items-center justify-between gap-2 text-sm"
                            >
                              <div className="font-bold text-stone-200">
                                <span className="inline-block min-w-[2rem] text-emerald-400 font-black">
                                  {item.quantity}x
                                </span>
                                <span>{item.name}</span>
                              </div>
                              <span className="text-xs text-stone-400">
                                {formatPrice(item.price * item.quantity)}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleReopenOrder(order.id)}
                            className="py-3 px-3 rounded-2xl bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 font-extrabold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                          >
                            <IconUndo className="w-4 h-4" />
                            <span>Zurück zu Offen</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCompleteOrder(order.id)}
                            className="py-3 px-3 rounded-2xl bg-white hover:bg-stone-100 text-stone-950 font-black text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all"
                          >
                            <IconCheckCircle className="w-4 h-4 text-emerald-600" />
                            <span>Abgeholt</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* 3. GEHEIMES PIN-MODAL (Nach 5x Tippen oben rechts)                 */}
        {/* ================================================================== */}
        {showPinModal && (
          <div className="absolute inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-5">
            <div className="w-full max-w-xs bg-stone-900 border border-stone-700 rounded-3xl p-6 text-white shadow-2xl space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
                    <IconLock className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-black text-base leading-tight">
                      Barkeeper-Zugang
                    </h3>
                    <p className="text-[11px] text-stone-400">
                      4-stellige PIN eingeben
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setShowPinModal(false);
                    setPinInput('');
                  }}
                  className="w-8 h-8 rounded-xl bg-stone-800 text-stone-400 hover:text-white flex items-center justify-center"
                  aria-label="Schließen"
                >
                  <IconClose className="w-4 h-4" />
                </button>
              </div>

              {/* 4 PIN-Punkte */}
              <div className="flex justify-center gap-3 py-2">
                {[0, 1, 2, 3].map((idx) => {
                  const filled = idx < pinInput.length;
                  return (
                    <div
                      key={idx}
                      className={`w-4 h-4 rounded-full transition-all ${
                        pinError
                          ? 'bg-red-500 scale-110'
                          : filled
                          ? 'bg-amber-400 scale-110'
                          : 'bg-stone-700'
                      }`}
                    />
                  );
                })}
              </div>

              {pinError && (
                <p className="text-center text-xs font-bold text-red-400 -mt-2">
                  Falsche PIN – bitte erneut versuchen
                </p>
              )}

              {/* Ziffernblock 1-9, 0 & Löschen */}
              <div className="grid grid-cols-3 gap-2.5">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => handlePinDigit(digit)}
                    className="py-3.5 rounded-2xl bg-stone-800 hover:bg-stone-700 active:scale-95 text-lg font-black text-white transition-all"
                  >
                    {digit}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPinInput('')}
                  className="py-3.5 rounded-2xl bg-stone-800/60 hover:bg-stone-800 text-xs font-bold text-stone-400 active:scale-95 transition-all"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => handlePinDigit('0')}
                  className="py-3.5 rounded-2xl bg-stone-800 hover:bg-stone-700 active:scale-95 text-lg font-black text-white transition-all"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={() => setPinInput((prev) => prev.slice(0, -1))}
                  className="py-3.5 rounded-2xl bg-stone-800/60 hover:bg-stone-800 text-xs font-bold text-stone-400 active:scale-95 transition-all"
                >
                  ⌫
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
