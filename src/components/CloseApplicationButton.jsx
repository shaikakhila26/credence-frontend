import {
  useState,
} from 'react';

import {
  useNavigate,
} from 'react-router-dom';

import {
  XCircle,
} from 'lucide-react';

import toast from 'react-hot-toast';

import api from '../lib/api';

export default function CloseApplicationButton({
  applicationId,
  onClosed,
  compact = false,
}) {
  const navigate =
    useNavigate();

  const [
    closing,
    setClosing,
  ] = useState(false);

  async function closeApplication() {
    const confirmed =
      window.confirm(
        'Close this application?\n\nYour application will not be deleted. It will remain in your application history, and you can start a new application later.'
      );

    if (!confirmed) {
      return;
    }

    setClosing(true);

    try {
      await api.post(
        `/applications/${applicationId}/close`
      );

      toast.success(
        'Application closed. Redirecting to your dashboard…'
      );

      /*
       * Always return the customer to the dashboard
       * after a successful close.
       *
       * This is the requested final behavior:
       *
       * Close application
       *        ↓
       * Dashboard
       *        ↓
       * Closed application remains in history
       */
      if (onClosed) {
        onClosed();
      } else {
        navigate(
          '/dashboard',
          {
            replace: true,
          }
        );
      }
    } catch (error) {
      toast.error(
        error.response?.data?.error ||
          'Could not close the application'
      );
    } finally {
      setClosing(false);
    }
  }

  return (
    <button
      type="button"
      onClick={
        closeApplication
      }
      disabled={
        closing
      }
      className={
        compact
          ? 'inline-flex items-center gap-1.5 text-xs font-medium text-error hover:underline disabled:opacity-50'
          : 'btn-secondary w-full inline-flex items-center justify-center gap-2 !text-error !border-error/30 hover:bg-error/5'
      }
    >
      <XCircle size={16} />

      {closing
        ? 'Closing…'
        : 'Close application'}
    </button>
  );
}
