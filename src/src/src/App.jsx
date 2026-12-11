import React, { useState, useEffect } from 'react';
import { ShoppingBag, Plus, Minus, Check, Clock, Lock, RefreshCw, ChevronRight, X, Sparkles, Utensils } from 'lucide-react';

// --- SUPABASE KONFIGURATION ---
const SUPABASE_URL = 'https://cnlflqwsobsszyktaecn.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_9nHh_f1SSXnXCgvL38t66Q_OLKmgeuv';

const MENU_ITEMS = [
  { id: 'gluehwein', name: 'Heißer Hirsch Glühwein', desc: 'Bio-Winzerglühwein, aromatisch gewürzt', price: 4.00, tag: 'Beliebt' },
  { id: 'gluehwein-amaretto', name: 'Glühwein mit Amaretto', desc: 'Heißer Hirsch Glühwein + 2cl Madruzzo Amaretto', price: 5.00, tag: 'Tipp' },
  { id: 'apfelsaft', name: 'Heißer Apfelsaft mit Zimt', desc: 'Naturtrüber Apfelsaft mit echter Zimtstange (alkoholfrei)', price: 3.50, tag: 'Alkoholfrei' },
  { id: 'punsch', name: 'Kinderpunsch', desc: 'Fruchtiger Winterpunsch ohne Alkohol', price: 3.00, tag: 'Alkoholfrei' }
];

export default function App() {
  const [cart, setCart] = useState({});
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('bar');
  const [activeOrder, setActiveOrder] = useState(null);
  const [orders, setOrders] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Barkeeper-Modus
  const [secretTaps, setSecretTaps] = useState(0);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [isBartender, setIsBartender] = useState(false);
  const [isLive, setIsLive] = useState(false);

  const headers = {
    'apikey': SUPABASE_ANON_KEY,
    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
  };

  // Bestellungen aus Supabase laden
  const fetchOrders = async () => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/orders?select=*&order=created_at.desc`, { headers });
      if (res.ok) {
        const data = await res.json();
        setOrders(data);
        setIsLive(true);
        if (activeOrder) {
          const updated = data.find(o => o.id === activeOrder.id);
          if (updated) setActiveOrder(updated);
        }
      }
    } catch (e) {
      setIsLive(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 3000);
    return () => clearInterval(interval);
  }, [activeOrder?.id]);

  // Warenkorb-Funktionen
  const updateCart = (id, delta) => {
    setCart(prev => {
      const next = { ...prev };
      const qty = (next[id] || 0) + delta;
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
  };

  const cartEntries = Object.entries(cart).map(([id, qty]) => {
    const item = MENU_ITEMS.find(i => i.id === id);
    return { ...item, qty };
  });

  const totalPrice = cartEntries.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalCount = cartEntries.reduce((sum, item) => sum + item.qty, 0);

  // Bestellung abschicken
  const submitOrder = async () => {
    if (cartEntries.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    const orderNumber = Math.floor(100 + Math.random() * 900);

    const payload = {
      order_number: orderNumber,
      items: cartEntries.map(({ id, name, qty, price }) => ({ id, name, qty, price })),
      total_price: totalPrice,
      payment_method: paymentMethod,
      customer_name: customerName.trim() || null,
      status: 'preparing'
    };

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const [created] = await res.json();
        setActiveOrder(created);
        setCart({});
        fetchOrders();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Status ändern (Barkeeper)
  const updateStatus = async (id, status) => {
    await fetch(`${SUPABASE_URL}/rest/v1/orders?id=eq.${id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status })
    });
    fetchOrders();
  };

  // Geheimer Zugang (5x oben rechts tippen -> PIN 7788)
  const handleSecretTap = () => {
    const next = secretTaps + 1;
    if (next >= 5) {
      setSecretTaps(0);
      setShowPinModal(true);
    } else {
      setSecretTaps(next);
      setTimeout(() => setSecretTaps(0), 2500);
    }
  };

  const checkPin = (val) => {
    setPinInput(val);
    if (val === '7788') {
      setIsBartender(true);
      setShowPinModal(false);
      setPinInput('');
    }
  };

  // --- BARKEEPER-ANSICHT ---
  if (isBartender) {
    const openOrders = orders.filter(o => o.status !== 'picked_up');
    return (
      <div className="min-h-screen bg-stone-950 text-stone-100 p-4 pb-20">
        <div className="max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-6 pt-2">
            <div>
              <div className="flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-full ${isLive ? 'bg-emerald-400 animate-pulse' : 'bg-red-500'}`} />
                <span className="text-xs font-medium text-stone-400">
                  {isLive ? 'Supabase Live' : 'Verbinde...'}
                </span>
              </div>
              <h1 className="text-2xl font-bold mt-1">Ausschank & Bestellungen</h1>
            </div>
            <div className="flex gap-2">
              <button onClick={fetchOrders} className="p-2.5 bg-stone-800 rounded-xl active:scale-95">
                <RefreshCw className="w-5 h-5" />
              </button>
              <button onClick={() => setIsBartender(false)} className="px-3 py-2 bg-stone-800 rounded-xl text-sm font-medium">
                Kundensicht
              </button>
            </div>
          </div>

          {openOrders.length === 0 ? (
            <div className="text-center py-20 bg-stone-900/60 rounded-3xl border border-stone-800">
              <p className="text-stone-400">Aktuell keine offenen Bestellungen.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {openOrders.map(order => (
                <div key={order.id} className={`p-5 rounded-3xl border ${order.status === 'ready' ? 'bg-emerald-950/30 border-emerald-700/60' : 'bg-stone-900 border-stone-800'}`}>
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <span className="text-3xl font-black text-amber-400">#{order.order_number}</span>
                      {order.customer_name && (
                        <span className="ml-3 text-lg font-semibold text-white">{order.customer_name}</span>
                      )}
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold uppercase bg-stone-800 text-stone-300">
                      {order.payment_method === 'paypal' ? 'PayPal' : 'Barzahlung'} · {Number(order.total_price).toFixed(2)} €
                    </span>
                  </div>

                  <ul className="space-y-1.5 mb-4 border-y border-stone-800 py-3">
                    {order.items.map((item, idx) => (
                      <li key={idx} className="flex justify-between text-base">
                        <span><strong className="text-amber-400">{item.qty}×</strong> {item.name}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex gap-2">
                    {order.status === 'preparing' ? (
                      <button
                        onClick={() => updateStatus(order.id, 'ready')}
                        className="w-full py-3.5 rounded-2xl bg-amber-500 text-stone-950 font-bold text-base active:scale-98"
                      >
                        Fertig zur Abholung melden
                      </button>
                    ) : (
                      <button
                        onClick={() => updateStatus(order.id, 'picked_up')}
                        className="w-full py-3.5 rounded-2xl bg-emerald-500 text-stone-950 font-bold text-base active:scale-98"
                      >
                        Abgeholt & abschließen
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // --- KUNDEN-BESTELLSTATUS ---
  if (activeOrder) {
    const isReady = activeOrder.status === 'ready';
    const isDone = activeOrder.status === 'picked_up';
    return (
      <div className="min-h-screen bg-stone-950 text-stone-100 p-5 flex flex-col justify-between">
        <div className="max-w-md mx-auto w-full pt-8 text-center">
          <div className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center mb-6 ${isReady ? 'bg-emerald-500 text-stone-950 animate-bounce' : 'bg-amber-500/20 text-amber-400'}`}>
            {isReady ? <Check className="w-10 h-10 stroke-[3]" /> : <Clock className="w-10 h-10" />}
          </div>

          <p className="text-sm uppercase tracking-widest text-stone-400">Deine Abholnummer</p>
          <h1 className="text-6xl font-black text-amber-400 my-2">#{activeOrder.order_number}</h1>

          <div className={`mt-6 p-5 rounded-3xl border ${isReady ? 'bg-emerald-950/40 border-emerald-600' : 'bg-stone-900 border-stone-800'}`}>
            <h2 className="text-xl font-bold">
              {isDone ? 'Bestellung abgeholt!' : isReady ? 'Deine Getränke sind fertig!' : 'Wird frisch zubereitet...'}
            </h2>
            <p className="text-stone-400 text-sm mt-1">
              {isReady
                ? 'Bitte komm direkt vor zur Ausgabe.'
                : 'Diese Seite aktualisiert sich automatisch, sobald du dran bist.'}
            </p>
          </div>

          <div className="mt-6 bg-stone-900/70 rounded-3xl p-5 text-left border border-stone-800/80">
            <h3 className="text-xs font-bold uppercase text-stone-400 mb-3">Deine Bestellung</h3>
            {activeOrder.items.map((item, i) => (
              <div key={i} className="flex justify-between py-1 text-sm">
                <span>{item.qty}× {item.name}</span>
                <span className="text-stone-400">{(item.qty * item.price).toFixed(2)} €</span>
              </div>
            ))}
            <div className="border-t border-stone-800 mt-3 pt-3 flex justify-between font-bold">
              <span>Gesamt ({activeOrder.payment_method === 'paypal' ? 'PayPal' : 'Bar'})</span>
              <span className="text-amber-400">{Number(activeOrder.total_price).toFixed(2)} €</span>
            </div>
          </div>
        </div>

        <div className="max-w-md mx-auto w-full pb-4">
          <button
            onClick={() => setActiveOrder(null)}
            className="w-full py-4 rounded-2xl bg-stone-800 text-stone-200 font-semibold"
          >
            Weitere Bestellung aufgeben
          </button>
        </div>
      </div>
    );
  }

  // --- KUNDEN-SPEISEKARTE ---
  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 pb-36 relative">
      {/* Unsichtbarer Barkeeper-Button oben rechts */}
      <button
        onClick={handleSecretTap}
        aria-label="Admin"
        className="fixed top-0 right-0 w-16 h-16 z-50 opacity-0"
      />

      {/* PIN-Modal */}
      {showPinModal && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-6 w-full max-w-xs text-center">
            <div className="flex justify-between items-center mb-4">
              <span className="text-sm font-bold text-stone-400 flex items-center gap-1.5"><Lock className="w-4 h-4" /> Barkeeper PIN</span>
              <button onClick={() => setShowPinModal(false)}><X className="w-5 h-5 text-stone-400" /></button>
            </div>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => checkPin(e.target.value)}
              placeholder="••••"
              autoFocus
              className="w-full text-center text-3xl tracking-widest bg-stone-950 border border-stone-700 rounded-2xl py-3 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-gradient-to-b from-amber-950/50 to-stone-950 px-5 pt-10 pb-6">
        <div className="max-w-md mx-auto">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Frisch & heiß ausgeschenkt
          </span>
          <h1 className="text-3xl font-black tracking-tight">Getränkestand</h1>
          <p className="text-stone-400 text-sm mt-1">Direkt am Handy bestellen & ohne Warten abholen.</p>
        </div>
      </div>

      {/* Getränkekarte */}
      <div className="max-w-md mx-auto px-5 space-y-3">
        {MENU_ITEMS.map(item => {
          const qty = cart[item.id] || 0;
          return (
            <div key={item.id} className="p-4 rounded-3xl bg-stone-900/90 border border-stone-800/90 flex items-center justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="font-bold text-base text-white">{item.name}</h2>
                </div>
                <p className="text-xs text-stone-400 mt-0.5 leading-relaxed">{item.desc}</p>
                <p className="text-amber-400 font-extrabold mt-2">{item.price.toFixed(2)} €</p>
              </div>

              <div className="flex items-center gap-2 bg-stone-950 p-1.5 rounded-2xl border border-stone-800">
                {qty > 0 && (
                  <>
                    <button onClick={() => updateCart(item.id, -1)} className="w-8 h-8 rounded-xl bg-stone-800 flex items-center justify-center active:scale-90">
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-5 text-center font-bold text-sm">{qty}</span>
                  </>
                )}
                <button onClick={() => updateCart(item.id, 1)} className="w-8 h-8 rounded-xl bg-amber-500 text-stone-950 flex items-center justify-center active:scale-90">
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>
          );
        })}

        {/* Optionale Angaben bei gefülltem Warenkorb */}
        {totalCount > 0 && (
          <div className="mt-6 p-5 rounded-3xl bg-stone-900 border border-stone-800 space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase text-stone-400 mb-1.5">Dein Name (optional)</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="z. B. Max"
                className="w-full px-4 py-3 rounded-2xl bg-stone-950 border border-stone-800 text-sm focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-400 mb-1.5">Bezahlung bei Abholung</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('bar')}
                  className={`py-2.5 rounded-xl text-sm font-semibold border ${paymentMethod === 'bar' ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'bg-stone-950 border-stone-800 text-stone-400'}`}
                >
                  Barzahlung
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('paypal')}
                  className={`py-2.5 rounded-xl text-sm font-semibold border ${paymentMethod === 'paypal' ? 'bg-amber-500/20 border-amber-500 text-amber-300' : 'bg-stone-950 border-stone-800 text-stone-400'}`}
                >
                  PayPal vor Ort
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bestell-Leiste unten */}
      {totalCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 p-4 bg-gradient-to-t from-stone-950 via-stone-950 to-transparent">
          <div className="max-w-md mx-auto">
            <button
              onClick={submitOrder}
              disabled={isSubmitting}
              className="w-full py-4 px-6 rounded-2xl bg-amber-500 text-stone-950 font-black text-base flex items-center justify-between shadow-lg shadow-amber-500/20 active:scale-98"
            >
              <span className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" />
                {isSubmitting ? 'Wird gesendet...' : `Jetzt bestellen (${totalCount})`}
              </span>
              <span className="flex items-center gap-1">
                {totalPrice.toFixed(2)} € <ChevronRight className="w-5 h-5" />
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
