import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../lib/api';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export default function VerifyPhone() {
  const { profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [sent, setSent] = useState('');
  const [phone, setPhone] = useState('');
  const [entered, setEntered] = useState('');
  const [loading, setLoading] = useState(false);

  // Prevent duplicate OTP generation caused by React StrictMode
  // during development.
  const autoRequestedFor = useRef(null);

  async function send() {
    if (!profile?.phone) return;

    setLoading(true);

    try {
      const { data } = await api.post('/auth/phone/request-otp', {
        phone: profile.phone,
        purpose: 'login',
      });

      setPhone(data.phone);
      setSent(data.code);
      setEntered('');

      toast.success('Demo phone OTP generated');
    } catch (error) {
      const detail = error.response?.data?.detail;
      const message =
        error.response?.data?.error ||
        'Could not generate a code';

      toast.error(
        detail ? `${message} — ${detail}` : message
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!profile?.phone || profile.phone_verified) {
      return;
    }

    /*
     * IMPORTANT:
     *
     * React StrictMode can run effects twice during development.
     *
     * Previously this caused:
     *
     * OTP #1 generated
     * OTP #2 generated
     * OTP #1 invalidated
     * UI sometimes displayed OTP #1
     *
     * Then entering the displayed OTP resulted in 400.
     */
    if (autoRequestedFor.current === profile.phone) {
      return;
    }

    autoRequestedFor.current = profile.phone;

    send();
  }, [profile?.phone, profile?.phone_verified]);

  async function verify(event) {
    event.preventDefault();

    if (!profile?.phone) {
      return;
    }

    setLoading(true);

    try {
      /*
       * This page is the phone-verification gate for an
       * already-created account.
       *
       * It is NOT a new signup request.
       */
      const { data } = await api.post(
        '/auth/phone/verify-otp',
        {
          phone: phone || profile.phone,
          code: entered,
          purpose: 'login',
        }
      );

      await refreshProfile();

      toast.success(
        'Phone verified. Your account is ready.'
      );

      /*
       * Normally this page is reached only after email
       * verification. This additional check keeps the flow
       * safe if somebody reaches it through another route.
       */
      if (data?.requiresEmailVerification) {
        navigate('/verify-email', {
          replace: true,
        });
      } else {
        navigate('/dashboard', {
          replace: true,
        });
      }
    } catch (error) {
      const detail = error.response?.data?.detail;

      const message =
        error.response?.data?.error ||
        error.message ||
        'Verification failed';

      toast.error(
        detail
          ? `${message} — ${detail}`
          : message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <main className="max-w-md mx-auto px-6 pt-16 pb-24">
        <h1 className="text-2xl mb-2">
          Verify your phone
        </h1>

        <p className="text-muted text-sm mb-8">
          Email and phone verification are both required
          before you can start a loan application.
        </p>

        <div className="card space-y-4">

          {sent && (
            <div className="rounded-xl bg-teal/10 border border-teal/20 px-4 py-3 text-sm text-teal">
              Demo mode: your OTP is{' '}
              <span className="font-semibold">
                {sent}
              </span>
            </div>
          )}

          <form
            onSubmit={verify}
            className="space-y-4"
          >
            <input
              className="input-field tracking-widest text-center text-lg"
              maxLength={6}
              inputMode="numeric"
              value={entered}
              onChange={(event) =>
                setEntered(
                  event.target.value.replace(/\D/g, '')
                )
              }
              placeholder="6-digit code"
              required
            />

            <button
              type="submit"
              disabled={
                loading ||
                entered.length !== 6
              }
              className="btn-primary w-full"
            >
              {loading
                ? 'Verifying…'
                : 'Verify phone'}
            </button>
          </form>

          <button
            type="button"
            onClick={send}
            disabled={loading}
            className="text-sm text-navy-deep font-medium w-full text-center"
          >
            Resend code
          </button>

        </div>
      </main>
    </div>
  );
}