import {
  Navigate,
  useLocation,
} from 'react-router-dom';

import { useAuth } from '../context/AuthContext';

/*
 * These pages must remain accessible while the user
 * is completing verification.
 */
const GATE_PATHS = [
  '/complete-profile',
  '/verify-email',
  '/verify',
];

export function ProtectedRoute({
  children,
  adminOnly = false,
}) {
  const {
    user,
    profile,
    isAdmin,
    loading,
  } = useAuth();

  const location = useLocation();

  /*
   * -------------------------------------------------------
   * 1. WAIT FOR SUPABASE SESSION
   * -------------------------------------------------------
   */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory">
        <p className="text-muted font-body">
          Loading your session…
        </p>
      </div>
    );
  }

  /*
   * -------------------------------------------------------
   * 2. NOT LOGGED IN
   * -------------------------------------------------------
   */
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
        }}
      />
    );
  }

  /*
   * -------------------------------------------------------
   * 3. ADMIN ROUTES
   * -------------------------------------------------------
   */
  if (adminOnly) {
    if (!isAdmin) {
      return (
        <Navigate
          to="/dashboard"
          replace
        />
      );
    }

    return children;
  }

  /*
   * -------------------------------------------------------
   * 4. ADMINS MUST NOT ENTER CUSTOMER ROUTES
   * -------------------------------------------------------
   */
  if (isAdmin) {
    return (
      <Navigate
        to="/admin"
        replace
      />
    );
  }

  /*
   * -------------------------------------------------------
   * 5. CUSTOMER VERIFICATION GATE
   * -------------------------------------------------------
   *
   * Gate pages themselves are exempt so that the user
   * can actually complete verification.
   */
  if (!GATE_PATHS.includes(location.pathname)) {

    /*
     * Phone number missing.
     */
    if (!profile?.phone) {
      return (
        <Navigate
          to="/complete-profile"
          replace
        />
      );
    }

    /*
     * Email verification.
     *
     * Phone-only synthetic accounts may not have
     * email_confirmed_at, so only enforce this when
     * an actual email exists.
     */
    const emailVerified =
      !user.email ||
      Boolean(user.email_confirmed_at);

    if (!emailVerified) {
      return (
        <Navigate
          to="/verify-email"
          replace
        />
      );
    }

    /*
     * Phone OTP verification.
     */
    if (!profile?.phone_verified) {
      return (
        <Navigate
          to="/verify"
          replace
        />
      );
    }
  }

  return children;
}