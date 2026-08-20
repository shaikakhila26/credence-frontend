import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail } from 'lucide-react';

import { supabase } from '../lib/supabaseClient';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

export default function VerifyEmail() {
  const { user } = useAuth();

  const [searchParams] =
    useSearchParams();

  const navigate =
    useNavigate();

  const [sending, setSending] =
    useState(false);

  const email =
    user?.email ||
    searchParams.get('email') ||
    '';

  const redirectTo =
    `${window.location.origin}/auth/callback`;

  async function resend() {
    if (!email) {
      toast.error(
        'We could not determine your email address.'
      );

      return;
    }

    setSending(true);

    try {
      const {
        error,
      } =
        await supabase.auth.resend({
          type: 'signup',

          email,

          options: {
            emailRedirectTo:
              redirectTo,
          },
        });

      if (error) {
        throw error;
      }

      toast.success(
        'Verification email resent'
      );
    } catch (error) {
      toast.error(
        error.message ||
          'Could not resend the verification email'
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <main className="max-w-md mx-auto px-6 pt-16 pb-24 text-center">
        <Mail
          className="mx-auto text-teal mb-4"
          size={36}
        />

        <h1 className="text-2xl mb-2">
          Check your email
        </h1>

        <p className="text-muted text-sm mb-6">
          We sent a verification link to{' '}
          <span className="font-medium text-ink">
            {email || 'your email address'}
          </span>
          .
        </p>

        <p className="text-muted text-sm mb-8">
          Click the verification link in your email.
          After verification, CREDENCE will automatically
          continue your authentication flow.
        </p>

        <button
          onClick={resend}
          disabled={
            sending || !email
          }
          className="btn-secondary w-full"
        >
          {sending
            ? 'Sending…'
            : 'Resend verification email'}
        </button>

        {!user && (
          <button
            type="button"
            onClick={() =>
              navigate('/login')
            }
            className="mt-4 text-sm text-navy-deep font-medium"
          >
            Back to login
          </button>
        )}
      </main>
    </div>
  );
}