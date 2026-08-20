import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import { supabase } from '../lib/supabaseClient';
import {
  normalizePhone,
  isValidPhone,
} from '../lib/validation';

import Navbar from '../components/Navbar';
import PhoneAuthForm from '../components/PhoneAuthForm';

export default function Signup() {
  const navigate = useNavigate();

  const [mode, setMode] = useState('email');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);

  async function handleEmailSignup(event) {
    event.preventDefault();

    const trimmedName = fullName.trim();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = normalizePhone(phone);

    if (trimmedName.length < 2) {
      toast.error('Enter your full name');
      return;
    }

    if (!normalizedEmail) {
      toast.error('Enter your email address');
      return;
    }

    if (!isValidPhone(normalizedPhone)) {
      toast.error(
        'Enter a valid phone number, e.g. +91 98765 43210'
      );
      return;
    }

    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setLoading(true);

    try {
      /*
       * IMPORTANT:
       *
       * We only create the Supabase account here.
       *
       * We DO NOT call:
       *
       *   /api/applications/me
       *
       * Signup is a public page and the user may not have
       * an authenticated session yet.
       */
      const {
        data,
        error,
      } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,

        options: {
          data: {
            full_name: trimmedName,
            phone: normalizedPhone,
          },

          /*
           * Email confirmation should return through
           * AuthCallback so role/verification is checked
           * before deciding where the user goes.
           */
          emailRedirectTo:
            `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        throw error;
      }

      if (!data?.user) {
        throw new Error('Could not create your account');
      }

      toast.success(
        'Account created. Check your email to verify your account.'
      );

      /*
       * The user has not completed email verification yet.
       *
       * This is a PUBLIC page, so we don't require
       * /applications/me here.
       */
      navigate(
        `/verify-email?email=${encodeURIComponent(normalizedEmail)}`,
        {
          replace: true,
        }
      );
    } catch (error) {
      console.error('Email signup failed:', error);

      toast.error(
        error?.message ||
        'Signup failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function continueWithGoogle() {
    try {
      const {
        error,
      } = await supabase.auth.signInWithOAuth({
        provider: 'google',

        options: {
          redirectTo:
            `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error('Google signup failed:', error);

      toast.error(
        error?.message ||
        'Could not continue with Google.'
      );
    }
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <main className="max-w-md mx-auto px-6 pt-16 pb-24">

        <div className="mb-8">
          <h1 className="text-2xl mb-2">
            Welcome to Credence
          </h1>

          <p className="text-muted text-sm leading-6">
            More than credit. Support when life asks for
            a little more.
          </p>
        </div>

        {/* Signup method */}
        <div className="flex gap-2 mb-4">

          <TabButton
            active={mode === 'email'}
            onClick={() => setMode('email')}
          >
            Email
          </TabButton>

          <TabButton
            active={mode === 'phone'}
            onClick={() => setMode('phone')}
          >
            Phone
          </TabButton>

        </div>

        {/* EMAIL SIGNUP */}
        {mode === 'email' && (
          <form
            onSubmit={handleEmailSignup}
            className="card space-y-4"
          >

            <Field label="Full name">
              <input
                className="input-field"
                value={fullName}
                onChange={(event) =>
                  setFullName(event.target.value)
                }
                autoComplete="name"
                required
              />
            </Field>

            <Field label="Email">
              <input
                type="email"
                className="input-field"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                autoComplete="email"
                required
              />
            </Field>

            <Field label="Phone number">
              <input
                type="tel"
                className="input-field"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(event) =>
                  setPhone(event.target.value)
                }
                autoComplete="tel"
                required
              />

              <p className="text-xs text-muted mt-1">
                Phone OTP verification is required after
                email verification.
              </p>
            </Field>

            <Field label="Password">
              <input
                type="password"
                minLength={6}
                className="input-field"
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                autoComplete="new-password"
                required
              />
            </Field>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full"
            >
              {loading
                ? 'Creating account…'
                : 'Create account'}
            </button>

          </form>
        )}

        {/* PHONE SIGNUP */}
        {mode === 'phone' && (
          <div className="card">

            <p className="text-sm text-muted mb-5 leading-6">
              Phone signup uses a real email identity,
              simulated phone OTP verification, and email
              confirmation before dashboard access.
            </p>

            <PhoneAuthForm mode="signup" />

          </div>
        )}

        {/* GOOGLE */}
        <div className="flex items-center gap-3 my-6">

          <div className="h-px bg-border flex-1" />

          <span className="text-xs text-muted">
            OR
          </span>

          <div className="h-px bg-border flex-1" />

        </div>

        <button
          type="button"
          onClick={continueWithGoogle}
          className="btn-secondary w-full"
        >
          Continue with Google
        </button>

        <p className="text-sm text-muted text-center mt-6">
          Already have an account?{' '}

          <Link
            to="/login"
            className="text-navy-deep font-medium"
          >
            Log in
          </Link>
        </p>

      </main>
    </div>
  );
}

function Field({
  label,
  children,
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-ink mb-1.5">
        {label}
      </label>

      {children}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 py-2 rounded-xl text-sm font-medium border ${
        active
          ? 'bg-navy-deep text-white border-navy-deep'
          : 'bg-white text-ink border-border'
      }`}
    >
      {children}
    </button>
  );
}