import {
  useEffect,
  useRef,
} from 'react';

import {
  useNavigate,
} from 'react-router-dom';

import {
  supabase,
} from '../lib/supabaseClient';

import {
  useAuth,
} from '../context/AuthContext';


export default function AuthCallback() {
  const {
    refreshProfile,
  } = useAuth();

  const navigate =
    useNavigate();

  const handled =
    useRef(false);


  useEffect(() => {
    let mounted = true;


    async function handleCallback() {

      if (
        handled.current
      ) {
        return;
      }


      /**
       * -------------------------------------------------------
       * 1. Read the real Supabase session
       * -------------------------------------------------------
       *
       * Do not rely only on AuthContext here.
       *
       * OAuth / email confirmation / phone-login session
       * restoration can happen asynchronously.
       */
      const {
        data:
          sessionData,
        error:
          sessionError,
      } =
        await supabase.auth.getSession();


      if (!mounted) {
        return;
      }


      if (
        sessionError
      ) {
        console.error(
          'AuthCallback: failed to read session:',
          sessionError
        );

        navigate(
          '/login',
          {
            replace: true,
          }
        );

        return;
      }


      const session =
        sessionData?.session;


      const user =
        session?.user;


      /**
       * -------------------------------------------------------
       * 2. No authenticated user
       * -------------------------------------------------------
       */
      if (!user) {
        console.warn(
          'AuthCallback: no authenticated session'
        );

        navigate(
          '/login',
          {
            replace: true,
          }
        );

        return;
      }


      /**
       * -------------------------------------------------------
       * 3. Load the CURRENT profile directly
       * -------------------------------------------------------
       *
       * This is especially important after:
       *
       * - Google OAuth
       * - email confirmation
       * - phone OTP login
       * - changing role in Supabase SQL
       */
      const {
        data:
          currentProfile,
        error:
          profileError,
      } =
        await supabase
          .from('profiles')
          .select('*')
          .eq(
            'id',
            user.id
          )
          .maybeSingle();


      if (!mounted) {
        return;
      }


      if (
        profileError
      ) {
        console.error(
          'AuthCallback: profile lookup failed:',
          profileError
        );

        navigate(
          '/login',
          {
            replace: true,
          }
        );

        return;
      }


      if (
        !currentProfile
      ) {
        console.error(
          'AuthCallback: profile not found for user:',
          user.id
        );

        navigate(
          '/complete-profile',
          {
            replace: true,
          }
        );

        return;
      }


      /**
       * -------------------------------------------------------
       * 4. Refresh AuthContext
       * -------------------------------------------------------
       */
      try {
        await refreshProfile();
      } catch (error) {
        /*
         * We already successfully loaded currentProfile
         * directly, so don't block routing just because
         * the context refresh raced with the session update.
         */
        console.warn(
          'AuthCallback: context profile refresh warning:',
          error
        );
      }


      /**
       * Prevent duplicate routing.
       */
      handled.current =
        true;


      /**
       * -------------------------------------------------------
       * 5. ADMIN
       * -------------------------------------------------------
       *
       * Admins bypass customer verification/KYC/application
       * gates completely.
       */
      if (
        currentProfile.role ===
        'admin'
      ) {
        navigate(
          '/admin',
          {
            replace: true,
          }
        );

        return;
      }


      /**
       * -------------------------------------------------------
       * 6. CUSTOMER — EMAIL
       * -------------------------------------------------------
       */
      const emailVerified =
        Boolean(
          user.email_confirmed_at
        );


      if (
        !emailVerified
      ) {
        navigate(
          '/verify-email',
          {
            replace: true,
          }
        );

        return;
      }


      /**
       * -------------------------------------------------------
       * 7. CUSTOMER — PHONE NUMBER
       * -------------------------------------------------------
       */
      if (
        !currentProfile.phone
      ) {
        navigate(
          '/complete-profile',
          {
            replace: true,
          }
        );

        return;
      }


      /**
       * -------------------------------------------------------
       * 8. CUSTOMER — PHONE VERIFICATION
       * -------------------------------------------------------
       */
      if (
        !currentProfile.phone_verified
      ) {
        navigate(
          '/verify',
          {
            replace: true,
          }
        );

        return;
      }


      /**
       * -------------------------------------------------------
       * 9. FULLY VERIFIED CUSTOMER
       * -------------------------------------------------------
       *
       * IMPORTANT:
       *
       * Reaching this point does NOT mean they have
       * started a loan application.
       *
       * They simply enter the customer dashboard.
       */
      navigate(
        '/dashboard',
        {
          replace: true,
        }
      );
    }


    handleCallback();


    return () => {
      mounted = false;
    };

  }, [
    navigate,
    refreshProfile,
  ]);


  return (
    <div className="min-h-screen bg-ivory flex items-center justify-center">

      <div className="text-center">

        <div className="w-8 h-8 border-2 border-navy-deep border-t-transparent rounded-full animate-spin mx-auto mb-4" />

        <p className="text-muted text-sm">
          Signing you in…
        </p>

      </div>

    </div>
  );
}