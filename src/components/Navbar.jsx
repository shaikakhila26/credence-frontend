import {
  Link,
  useNavigate,
} from 'react-router-dom';

import toast from 'react-hot-toast';

import {
  useAuth,
} from '../context/AuthContext';

export default function Navbar() {
  const {
    user,
    profile,
    isAdmin,
    signOut,
  } = useAuth();

  const navigate =
    useNavigate();

  async function handleSignOut() {
    await signOut();

    toast.success(
      'Signed out'
    );

    navigate('/');
  }

  return (
    <header className="sticky top-0 z-40 bg-ivory/90 backdrop-blur border-b border-border">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
        <Link
          to={
            user
              ? isAdmin
                ? '/admin'
                : '/dashboard'
              : '/'
          }
          className="flex items-center gap-2 shrink-0"
        >
          <span className="font-display font-700 text-xl tracking-tight text-navy">
            CREDENCE
          </span>
        </Link>

        <nav className="flex items-center gap-3">
          {user ? (
            <>
              <span className="hidden md:inline text-sm text-muted">
                {profile?.full_name ||
                  user.email}
              </span>

              <button
                type="button"
                onClick={
                  handleSignOut
                }
                className="btn-secondary py-2 px-4 text-sm"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium text-navy-deep hover:text-navy"
              >
                Log in
              </Link>

              <Link
                to="/signup"
                className="btn-primary py-2 px-4 text-sm"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}