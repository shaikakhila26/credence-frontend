import {
  useEffect,
  useState,
} from 'react';

import {
  useNavigate,
} from 'react-router-dom';

import toast from 'react-hot-toast';

import {
  CheckCircle2,
  XCircle,
} from 'lucide-react';

import api from '../lib/api';

import {
  isValidIFSC,
} from '../lib/validation';

import Navbar from '../components/Navbar';

import InfoCard from '../components/InfoCard';

import ApplicationStepNav from '../components/ApplicationStepNav';

export default function BankAccount() {
  const navigate =
    useNavigate();

  const [
    applicationId,
    setApplicationId,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    form,
    setForm,
  ] = useState({
    accountHolderName:
      '',

    accountNumber:
      '',

    ifscCode:
      '',
  });

  const [
    ifscResult,
    setIfscResult,
  ] = useState(null);

  const [
    checkingIfsc,
    setCheckingIfsc,
  ] = useState(false);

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

          if (
            application.bank_account
          ) {
            const bank =
              application.bank_account;

            setForm({
              accountHolderName:
                bank.account_holder_name ||
                '',

              accountNumber:
                bank.account_number ||
                '',

              ifscCode:
                bank.ifsc_code ||
                '',
            });

            if (
              bank.ifsc_verified
            ) {
              setIfscResult({
                valid: true,

                bank:
                  bank.bank_name,

                branch:
                  bank.branch,

                source:
                  'saved',
              });
            }
          }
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

  function update(
    field,
    value
  ) {
    setForm(
      (current) => ({
        ...current,
        [field]:
          value,
      })
    );

    if (
      field ===
      'ifscCode'
    ) {
      setIfscResult(
        null
      );
    }
  }

  async function checkIfsc() {
    const code =
      form.ifscCode
        .trim()
        .toUpperCase();

    if (
      !isValidIFSC(code)
    ) {
      toast.error(
        'IFSC format looks off — should be like HDFC0001234'
      );

      return;
    }

    setCheckingIfsc(
      true
    );

    try {
      const {
        data,
      } =
        await api.get(
          `/bank/ifsc/${code}`
        );

      setIfscResult(
        data
      );
    } catch (error) {
      setIfscResult({
        valid: false,
      });

      toast.error(
        error.response?.data
          ?.error ||
          'Could not find that IFSC code'
      );
    } finally {
      setCheckingIfsc(
        false
      );
    }
  }

  async function handleSubmit(
    event
  ) {
    event.preventDefault();

    if (
      !ifscResult?.valid
    ) {
      toast.error(
        'Please verify your IFSC code first'
      );

      return;
    }

    setSaving(true);

    try {
      await api.post(
        '/bank/accounts',
        {
          applicationId,

          accountHolderName:
            form.accountHolderName,

          accountNumber:
            form.accountNumber,

          ifscCode:
            form.ifscCode,
        }
      );

      await api.post(
        `/applications/${applicationId}/advance`
      );

      toast.success(
        'Bank account saved'
      );

      navigate(
        '/apply/declaration'
      );
    } catch (error) {
      toast.error(
        error.response?.data
          ?.error ||
          'Could not save your bank account'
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
          Loading your bank details…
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
          previousRoute="/apply/loan-terms"
          persistBack
        />

        <p className="text-xs text-teal font-semibold uppercase tracking-wide mb-2">
          Bank account
        </p>

        <h1 className="text-2xl mb-1">
          Where should we send your funds?
        </h1>

        <p className="text-muted text-sm mb-6">
          This account will be used only for loan disbursement.
        </p>

        <InfoCard title="Why we ask for this">
          Your bank account is used solely to
          disburse your loan amount. IFSC verification
          uses an external lookup when available and a
          clearly labelled simulated demo bank when
          the external integration is unavailable.
        </InfoCard>

        <div className="rounded-xl border border-teal/20 bg-teal/5 px-4 py-3 mt-5 text-xs text-muted">
          Offline demo IFSC:
          <span className="font-semibold text-teal">
            {' '}
            DEMO000001
          </span>
          {' '}or{' '}
          <span className="font-semibold text-teal">
            DEMO000002
          </span>
        </div>

        <form
          onSubmit={
            handleSubmit
          }
          className="card space-y-4 mt-5"
        >
          <Field label="Account holder name">
            <input
              className="input-field"
              required
              value={
                form.accountHolderName
              }
              onChange={(e) =>
                update(
                  'accountHolderName',
                  e.target.value
                )
              }
            />
          </Field>

          <Field label="Account number">
            <input
              className="input-field"
              required
              inputMode="numeric"
              value={
                form.accountNumber
              }
              onChange={(e) =>
                update(
                  'accountNumber',
                  e.target.value
                )
              }
            />
          </Field>

          <Field label="IFSC code">
            <div className="flex gap-2">
              <input
                className="input-field flex-1 uppercase"
                required
                value={
                  form.ifscCode
                }
                onChange={(e) =>
                  update(
                    'ifscCode',
                    e.target.value
                  )
                }
              />

              <button
                type="button"
                onClick={
                  checkIfsc
                }
                disabled={
                  checkingIfsc
                }
                className="btn-secondary shrink-0"
              >
                {checkingIfsc
                  ? 'Checking…'
                  : 'Verify'}
              </button>
            </div>

            {ifscResult && (
              <div
                className={`flex items-start gap-2 mt-2 text-sm ${
                  ifscResult.valid
                    ? 'text-success'
                    : 'text-error'
                }`}
              >
                {ifscResult.valid ? (
                  <CheckCircle2
                    size={16}
                    className="mt-0.5 shrink-0"
                  />
                ) : (
                  <XCircle
                    size={16}
                    className="mt-0.5 shrink-0"
                  />
                )}

                <span>
                  {ifscResult.valid
                    ? `${ifscResult.bank}, ${ifscResult.branch}${
                        ifscResult.source ===
                        'simulated'
                          ? ' (demo)'
                          : ''
                      }`
                    : 'IFSC code not found — please double check it'}
                </span>
              </div>
            )}
          </Field>

          <button
            type="submit"
            disabled={
              saving ||
              !applicationId
            }
            className="btn-primary w-full"
          >
            {saving
              ? 'Saving…'
              : 'Continue'}
          </button>
        </form>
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
