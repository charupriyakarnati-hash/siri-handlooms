import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Package, LogOut, User as UserIcon, ShieldCheck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import LotusLogo from './LotusLogo';
import { formatINR } from '../data/products';

export default function AuthModal() {
  const {
    isAuthOpen,
    setIsAuthOpen,
    user,
    loginWithCredentials,
    registerAccount,
    logoutUser,
    orders,
  } = useStore();

  const [tab, setTab] = useState(user ? 'orders' : 'signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isAuthOpen) return null;

  const handleSignIn = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginWithCredentials(email, password);
      setPassword('');
    } catch (err) {
      setError(err.message || 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await registerAccount({ name, email, phone, password });
      setPassword('');
    } catch (err) {
      setError(err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-[2px] animate-fade-in"
      onClick={() => setIsAuthOpen(false)}
    >
      <div
        className="bg-ivory border border-gold/40 rounded-sm max-w-md w-full max-h-[88vh] overflow-hidden shadow-2xl flex flex-col animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-white border-b border-ivory-deep flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <LotusLogo className="w-8 h-8" />
            <h2 className="font-serif text-lg text-maroon">
              {user ? `Namaste, ${user.name.split(' ')[0]}` : 'Siri Handlooms Account'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setIsAuthOpen(false)}
            className="p-1.5 rounded-full text-charcoal-muted hover:text-maroon hover:bg-ivory-warm"
            aria-label="Close account modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-ivory-deep bg-white text-xs font-medium uppercase tracking-wider">
          <button
            type="button"
            onClick={() => { setError(''); setTab(user ? 'profile' : 'signin'); }}
            className={`flex-1 py-3 border-b-2 transition-colors ${
              tab === 'signin' || tab === 'profile'
                ? 'border-maroon text-maroon'
                : 'border-transparent text-charcoal-light hover:text-charcoal'
            }`}
          >
            {user ? 'Profile' : 'Sign In'}
          </button>
          {!user && (
            <button
              type="button"
              onClick={() => { setError(''); setTab('register'); }}
              className={`flex-1 py-3 border-b-2 transition-colors ${
                tab === 'register'
                  ? 'border-maroon text-maroon'
                  : 'border-transparent text-charcoal-light hover:text-charcoal'
              }`}
            >
              Register
            </button>
          )}
          <button
            type="button"
            onClick={() => { setError(''); setTab('orders'); }}
            className={`flex-1 py-3 border-b-2 transition-colors ${
              tab === 'orders'
                ? 'border-maroon text-maroon'
                : 'border-transparent text-charcoal-light hover:text-charcoal'
            }`}
          >
            Orders ({orders.length})
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {tab === 'orders' ? (
            orders.length === 0 ? (
              <div className="text-center py-8">
                <Package className="w-10 h-10 text-gold mx-auto mb-3" />
                <p className="font-serif text-lg text-charcoal mb-1">No orders placed yet</p>
                <p className="text-xs text-charcoal-muted">
                  Orders placed with your account are persisted in PostgreSQL.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => {
                  const num = order.order_number || order.id;
                  const total = order.grand_total_inr ?? order.grandTotal ?? 0;
                  const est = order.estimated_delivery || order.estimatedDelivery;
                  const status = order.payment_status || order.status;
                  return (
                    <Link
                      key={num}
                      to={`/order-confirmation/${num}`}
                      onClick={() => setIsAuthOpen(false)}
                      className="block bg-white border border-ivory-deep hover:border-gold rounded-sm p-4 space-y-1.5 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-sm font-semibold text-maroon">#{num}</span>
                        <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-sm bg-gold-soft text-gold-dark">
                          {status}
                        </span>
                      </div>
                      <p className="text-xs text-charcoal-muted">
                        {(order.items || []).length} item(s) ·{' '}
                        <strong className="text-charcoal">{formatINR(total)}</strong>
                      </p>
                      {est && <p className="text-[11px] text-charcoal-light">Est. Delivery: {est}</p>}
                    </Link>
                  );
                })}
              </div>
            )
          ) : user ? (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 bg-white p-4 rounded-sm border border-ivory-deep">
                <div className="w-12 h-12 rounded-full bg-maroon-soft text-maroon flex items-center justify-center">
                  <UserIcon className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="font-serif text-base text-charcoal truncate">{user.name}</p>
                  <p className="text-xs text-charcoal-muted truncate">{user.email}</p>
                  <p className="text-[10px] uppercase tracking-wider font-semibold text-gold-dark mt-0.5">
                    {user.role}
                  </p>
                </div>
              </div>
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  onClick={() => setIsAuthOpen(false)}
                  className="btn-gold w-full text-xs"
                >
                  <ShieldCheck className="w-4 h-4" /> Open Admin Dashboard
                </Link>
              )}
              <button type="button" onClick={logoutUser} className="btn-outline w-full text-xs">
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          ) : tab === 'register' ? (
            <form onSubmit={handleRegister} className="space-y-3.5">
              {error && (
                <div className="p-2.5 rounded-sm bg-maroon-soft border border-maroon/30 text-xs text-maroon">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ananya Reddy"
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="98480 12345"
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="input-boutique"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignIn} className="space-y-3.5">
              {error && (
                <div className="p-2.5 rounded-sm bg-maroon-soft border border-maroon/30 text-xs text-maroon">
                  {error}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ananya@example.com"
                  className="input-boutique"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-charcoal mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="input-boutique"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Signing In...' : 'Sign In'}
              </button>
              <div className="p-3 rounded-sm bg-white border border-ivory-deep text-[11px] text-charcoal-muted space-y-1">
                <p><strong>Customer:</strong> <code>ananya@example.com</code> / <code>Patron@2026</code></p>
                <p><strong>Admin:</strong> <code>admin@sirihandlooms.in</code> / <code>SiriAdmin@2026</code></p>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
