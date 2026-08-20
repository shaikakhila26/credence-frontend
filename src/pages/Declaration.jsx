import {
  useEffect,
  useState,
} from 'react';

import {
  useNavigate,
} from 'react-router-dom';

import toast from 'react-hot-toast';

import api from '../lib/api';

import Navbar from '../components/Navbar';

import ApplicationStepNav from '../components/ApplicationStepNav';

export default function Declaration() {
  const navigate =
    useNavigate();

  const [
    applicationId,
    setApplicationId,
  ] = useState(null);

  const [
    accepted,
    setAccepted,
  ] = useState(false);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    saving,
    setSaving,
  ] = useState(false);

  useEffect(() => {
    api
      .get(
        '/applications/me'
      )
      .then(
        ({
          data,
        }) => {
          const application =
            data.activeApplication ||
            data.application;

          if (!application) {
            navigate(
              '/dashboard',
              {
                replace: true,
              }
            );

            return;
          }

          setApplicationId(
            application.id
          );

          setAccepted(
            Boolean(
              application
                .declaration
                ?.accepted
            )
          );
        }
      )
      .catch(
        (error) => {
          toast.error(
            error.response?.data
              ?.error ||
              'Could not load your application'
          );

          navigate(
            '/dashboard',
            {
              replace: true,
            }
          );
        }
      )
      .finally(() =>
        setLoading(false)
      );
  }, [
    navigate,
  ]);

  async function handleConfirm() {
    if (!accepted) {
      toast.error(
        'Please tick the box to confirm before continuing'
      );

      return;
    }

    setSaving(true);

    try {
      await api.post(
        '/declaration/save',
        {
          applicationId,
          accepted: true,
        }
      );

      toast.success(
        'Declaration confirmed'
      );

      navigate(
        '/apply/selfie'
      );
    } catch (error) {
      toast.error(
        error.response?.data
          ?.error ||
          error.message ||
          'Could not save your declaration'
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory">
        <Navbar />

        <p className="text-center text-muted mt-20">
          Loading your declaration…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <main className="max-w-lg mx-auto px-6 pt-12 pb-24">
        <ApplicationStepNav
          applicationId={
            applicationId
          }
          previousRoute="/apply/bank-account"
          persistBack
        />

        <p className="text-xs text-teal font-semibold uppercase tracking-wide mb-2">
          Declaration
        </p>

        <h1 className="text-2xl mb-1">
          Almost there
        </h1>

        <p className="text-muted text-sm mb-6">
          Please read and confirm before we move to the final step.
        </p>

        <div className="card space-y-4">
          <div className="text-sm text-muted leading-relaxed space-y-3 max-h-64 overflow-y-auto pr-2">
            <p>
              By continuing, you confirm that:
            </p>

            <ul className="list-disc pl-5 space-y-2">
              <li>
                All information you've
                provided in this
                application is true and
                accurate to the best of
                your knowledge.
              </li>

              <li>
                You consent to Credence
                performing eligibility and
                identity verification
                checks.
              </li>

              <li>
                You understand the loan
                amount, tenure, EMI,
                charges and net
                disbursement shown in the
                previous step.
              </li>

              <li>
                You authorize disbursement
                to the bank account you've
                provided if the application
                is approved.
              </li>

              <li>
                You understand that this
                is a simulated technical
                challenge environment.
              </li>
            </ul>
          </div>

          <label className="flex items-start gap-3 pt-4 border-t border-border cursor-pointer">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-navy-deep"
              checked={
                accepted
              }
              onChange={(e) =>
                setAccepted(
                  e.target.checked
                )
              }
            />

            <span className="text-sm text-ink">
              I have read and agree to
              the above declaration.
            </span>
          </label>

          <button
            onClick={
              handleConfirm
            }
            disabled={
              saving ||
              !applicationId ||
              !accepted
            }
            className="btn-primary w-full"
          >
            {saving
              ? 'Confirming…'
              : 'Confirm and continue'}
          </button>
        </div>
      </main>
    </div>
  );
}
