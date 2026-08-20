import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase } from '../lib/supabaseClient';
import Navbar from '../components/Navbar';
import PhoneAuthForm from '../components/PhoneAuthForm';

export default function Login() {
  const navigate = useNavigate();
  const [mode, setMode] = useState('email'); // email | phone
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      // AuthCallback decides where to go — admin, verification gates, or dashboard —
      // so login never has to duplicate that routing logic.
      navigate('/auth/callback');
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) toast.error(error.message);
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />
      <main className="max-w-md mx-auto px-6 pt-16 pb-24">
        <h1 className="text-2xl mb-2">Welcome back</h1>
        <p className="text-muted text-sm mb-8">Let's continue your financial journey.</p>

        <div className="flex gap-2 mb-4">
          <TabButton active={mode === 'email'} onClick={() => setMode('email')}>Email</TabButton>
          <TabButton active={mode === 'phone'} onClick={() => setMode('phone')}>Phone</TabButton>
        </div>

        {mode === 'email' ? (
          <form onSubmit={handleLogin} className="card space-y-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">Email</label>
              <input type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">Password</label>
              <input type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Logging in…' : 'Log in'}
            </button>
          </form>
        ) : (
          <div className="card">
            <PhoneAuthForm mode="login" onSignedIn={() => navigate('/auth/callback')} />
          </div>
        )}

        <div className="flex items-center gap-3 my-6">
          <div className="h-px bg-border flex-1" />
          <span className="text-xs text-muted">OR</span>
          <div className="h-px bg-border flex-1" />
        </div>

        <button onClick={handleGoogleLogin} className="btn-secondary w-full">
          Continue with Google
        </button>

        <p className="text-sm text-muted text-center mt-6">
          New to Credence?{' '}
          <Link to="/signup" className="text-navy-deep font-medium">
            Create an account
          </Link>
        </p>
      </main>
    </div>
  );
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors
        ${active ? 'bg-navy-deep text-white border-navy-deep' : 'bg-white text-ink border-border hover:border-navy-slate'}`}
    >
      {children}
    </button>
  );
}
