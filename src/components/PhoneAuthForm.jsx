import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

import api from '../lib/api';
import { supabase } from '../lib/supabaseClient';

import {
  normalizePhone,
  isValidPhone,
} from '../lib/validation';

export default function PhoneAuthForm({
  mode = 'login',
}) {
  const navigate = useNavigate();

  const isSignup =
    mode === 'signup';

  const [step, setStep] =
    useState('details');

  const [fullName, setFullName] =
    useState('');

  const [email, setEmail] =
    useState('');

  const [password, setPassword] =
    useState('');

  const [phone, setPhone] =
    useState('');

  const [code, setCode] =
    useState('');

  const [demoCode, setDemoCode] =
    useState('');

  const [expiresAt, setExpiresAt] =
    useState(null);

  const [resendCooldown, setResendCooldown] =
    useState(0);

  const [loading, setLoading] =
    useState(false);

  async function startCooldown(seconds = 60) {
    setResendCooldown(seconds);

    let remaining = seconds;

    while (remaining > 0) {
      await new Promise((resolve) =>
        setTimeout(resolve, 1000)
      );

      remaining -= 1;

      setResendCooldown(remaining);
    }
  }

  async function requestOtp(event) {
    event.preventDefault();

    const normalizedPhone =
      normalizePhone(phone);

    if (
      !isValidPhone(
        normalizedPhone
      )
    ) {
      toast.error(
        'Enter a valid phone number, e.g. +91 98765 43210'
      );

      return;
    }

    if (isSignup) {
      if (
        fullName.trim().length < 2
      ) {
        toast.error(
          'Enter your full name'
        );
        return;
      }

      if (!email.trim()) {
        toast.error(
          'Enter your email address'
        );
        return;
      }

      if (password.length < 6) {
        toast.error(
          'Password must be at least 6 characters'
        );
        return;
      }
    }

    setLoading(true);

    try {
      let userId;

      /*
       * ------------------------------------------------------
       * PHONE SIGNUP
       * ------------------------------------------------------
       *
       * This is the ONLY place where we create the Auth user.
       *
       * Existing email/password signup remains completely
       * unchanged elsewhere in the application.
       */
      if (isSignup) {
        const {
          data,
          error,
        } =
          await supabase.auth.signUp({
            email:
              email
                .trim()
                .toLowerCase(),

            password,

            options: {
              data: {
                full_name:
                  fullName.trim(),
              },

              emailRedirectTo:
                `${window.location.origin}/auth/callback`,
            },
          });

        if (error) {
          throw error;
        }

        if (!data?.user) {
          throw new Error(
            'Could not create the account'
          );
        }

        userId =
          data.user.id;
      }

      /*
       * ------------------------------------------------------
       * REQUEST PHONE OTP
       * ------------------------------------------------------
       */
      const {
        data,
      } =
        await api.post(
          '/auth/phone/request-otp',
          {
            phone:
              normalizedPhone,

            purpose:
              isSignup
                ? 'signup'
                : 'login',

            email:
              isSignup
                ? email
                    .trim()
                    .toLowerCase()
                : undefined,

            fullName:
              isSignup
                ? fullName.trim()
                : undefined,

            userId:
              isSignup
                ? userId
                : undefined,
          }
        );

      setPhone(
        normalizedPhone
      );

      setDemoCode(
        data.code
      );

      setExpiresAt(
        data.expiresAt
      );

      setCode('');

      setStep('otp');

      toast.success(
        'Demo phone OTP generated'
      );

      /*
       * Start client-side resend countdown.
       */
      startCooldown(60);
    } catch (error) {
      console.error(
        'Phone OTP request failed:',
        error
      );

      const message =
        error.response?.data?.error ||
        error.message ||
        'Could not send a code';

      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    if (
      !phone ||
      resendCooldown > 0 ||
      loading
    ) {
      return;
    }

    setLoading(true);

    try {
      const {
        data,
      } =
        await api.post(
          '/auth/phone/resend-otp',
          {
            phone:
              normalizePhone(phone),

            purpose:
              isSignup
                ? 'signup'
                : 'login',
          }
        );

      setDemoCode(
        data.code
      );

      setExpiresAt(
        data.expiresAt
      );

      setCode('');

      toast.success(
        'A new OTP has been generated'
      );

      startCooldown(60);
    } catch (error) {
      console.error(
        'Phone OTP resend failed:',
        error
      );

      const message =
        error.response?.data?.error ||
        error.message ||
        'Could not resend the OTP';

      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp(event) {
    event.preventDefault();

    if (
      !/^\d{6}$/.test(code)
    ) {
      toast.error(
        'Enter the 6-digit OTP'
      );
      return;
    }

    setLoading(true);

    try {
      const {
        data,
      } =
        await api.post(
          '/auth/phone/verify-otp',
          {
            phone:
              normalizePhone(phone),

            code,

            purpose:
              isSignup
                ? 'signup'
                : 'login',
          }
        );

      /*
       * ------------------------------------------------------
       * PHONE SIGNUP
       * ------------------------------------------------------
       *
       * Phone is verified.
       *
       * Email confirmation is still pending.
       *
       * Go to a PUBLIC verification page because the user
       * does not have an authenticated session yet.
       */
      if (isSignup) {
        toast.success(
          'Phone verified. Now verify your email.'
        );

        navigate(
          `/verify-email?email=${encodeURIComponent(
            data.email || email
          )}`,
          {
            replace: true,
          }
        );

        return;
      }

      /*
       * ------------------------------------------------------
       * PHONE LOGIN
       * ------------------------------------------------------
       *
       * The backend returns a real Supabase magic-login
       * action link.
       *
       * Let Supabase consume that link in the browser.
       */
      if (
        data?.loginLink
      ) {
        window.location.assign(
          data.loginLink
        );

        return;
      }

      /*
       * Email isn't verified.
       */
      if (
        data?.requiresEmailVerification
      ) {
        navigate(
          `/verify-email?email=${encodeURIComponent(
            data.email || ''
          )}`,
          {
            replace: true,
          }
        );

        return;
      }

      throw new Error(
        'Could not establish the phone login session.'
      );
    } catch (error) {
      console.error(
        'Phone OTP verification failed:',
        error
      );

      const message =
        error.response?.data?.error ||
        error.message ||
        'Verification failed';

      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  /*
   * ----------------------------------------------------------
   * DETAILS
   * ----------------------------------------------------------
   */
  if (
    step === 'details'
  ) {
    return (
      <form
        onSubmit={requestOtp}
        className="space-y-4"
      >
        {isSignup && (
          <>
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Full name
              </label>

              <input
                className="input-field"
                value={fullName}
                onChange={(event) =>
                  setFullName(
                    event.target.value
                  )
                }
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Email
              </label>

              <input
                type="email"
                className="input-field"
                value={email}
                onChange={(event) =>
                  setEmail(
                    event.target.value
                  )
                }
                required
              />

              <p className="text-xs text-muted mt-1">
                We will send a real verification email to this address.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Password
              </label>

              <input
                type="password"
                minLength={6}
                className="input-field"
                value={password}
                onChange={(event) =>
                  setPassword(
                    event.target.value
                  )
                }
                required
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">
            Phone number
          </label>

          <input
            type="tel"
            className="input-field"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(event) =>
              setPhone(
                event.target.value
              )
            }
            required
          />

          <p className="text-xs text-muted mt-1">
            Phone verification is simulated for this project.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-primary w-full"
        >
          {loading
            ? 'Sending…'
            : 'Continue'}
        </button>
      </form>
    );
  }

  /*
   * ----------------------------------------------------------
   * OTP
   * ----------------------------------------------------------
   */
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-medium text-ink">
          Verify your phone
        </h2>

        <p className="text-sm text-muted mt-1">
          Enter the 6-digit verification code.
        </p>
      </div>

      {demoCode && (
        <div className="rounded-xl bg-teal/10 border border-teal/20 px-4 py-3 text-sm text-teal">
          Demo mode — your OTP is{' '}
          <span className="font-semibold tracking-wider">
            {demoCode}
          </span>
        </div>
      )}

      {expiresAt && (
        <p className="text-xs text-muted">
          This code expires in 10 minutes.
        </p>
      )}

      <form
        onSubmit={verifyOtp}
        className="space-y-4"
      >
        <input
          className="input-field tracking-widest text-center text-lg"
          maxLength={6}
          inputMode="numeric"
          value={code}
          onChange={(event) =>
            setCode(
              event.target.value.replace(
                /\D/g,
                ''
              )
            )
          }
          placeholder="6-digit code"
          required
        />

        <button
          type="submit"
          disabled={
            loading ||
            code.length !== 6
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
        onClick={resendOtp}
        disabled={
          loading ||
          resendCooldown > 0
        }
        className="text-sm text-navy-deep font-medium w-full text-center disabled:opacity-50"
      >
        {resendCooldown > 0
          ? `Resend OTP in ${resendCooldown}s`
          : 'Resend OTP'}
      </button>

      {isSignup && (
        <p className="text-xs text-muted text-center">
          After phone verification, you must also verify
          your email before accessing your dashboard.
        </p>
      )}
    </div>
  );
}