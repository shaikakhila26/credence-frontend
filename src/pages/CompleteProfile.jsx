import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { normalizePhone, isValidPhone } from '../lib/validation';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export default function CompleteProfile() {
  const { refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!isValidPhone(phone)) {
      toast.error('Enter a valid phone number, e.g. +91 98765 43210');
      return;
    }
    setLoading(true);
    try {
      await api.post(
        '/profile/phone',
        {
          phone:
            normalizePhone(
              phone
            ),
        }
      );
      await refreshProfile();
      navigate('/verify');
    } catch (err) {
      toast.error(err.message || 'Could not save your phone number');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />
      <main className="max-w-md mx-auto px-6 pt-16 pb-24">
        <h1 className="text-2xl mb-2">One more thing</h1>
        <p className="text-muted text-sm mb-8">
          We need a phone number on file so we can verify it's really you at each step.
        </p>
        <form onSubmit={handleSubmit} className="card space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">Phone number</label>
            <input
              type="tel"
              className="input-field"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Saving…' : 'Continue'}
          </button>
        </form>
      </main>
    </div>
  );
}
