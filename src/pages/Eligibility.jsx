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
  AlertTriangle,
  XCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

import api from '../lib/api';
import Navbar from '../components/Navbar';
import ApplicationStepNav from '../components/ApplicationStepNav';

const inr = (n) =>
  `₹${Number(n || 0).toLocaleString(
    'en-IN',
    {
      maximumFractionDigits: 0,
    }
  )}`;

const DEMO_SCENARIOS = {
  strong: {
    label: 'Strong profile — ₹3L / 800 score',
    monthlyIncome: '100000',
    requestedAmount: '300000',
    existingDebts: '5000',
    creditScore: '800',
    employerName: 'Credence Technologies',
    designation: 'Software Engineer',
  },

  good: {
    label: 'Good profile — ₹2L / 700 score',
    monthlyIncome: '75000',
    requestedAmount: '200000',
    existingDebts: '5000',
    creditScore: '700',
    employerName: 'Credence Technologies',
    designation: 'Software Engineer',
  },

  lowScore: {
    label: 'Low score — 585 (must fail)',
    monthlyIncome: '75000',
    requestedAmount: '200000',
    existingDebts: '5000',
    creditScore: '585',
    employerName: 'Credence Technologies',
    designation: 'Software Engineer',
  },

  highDebt: {
    label: 'High debt — ₹50k existing debt',
    monthlyIncome: '75000',
    requestedAmount: '200000',
    existingDebts: '50000',
    creditScore: '700',
    employerName: 'Credence Technologies',
    designation: 'Software Engineer',
  },

  highLoan: {
    label: 'High loan — ₹5L on ₹30k income',
    monthlyIncome: '30000',
    requestedAmount: '500000',
    existingDebts: '5000',
    creditScore: '700',
    employerName: 'Credence Technologies',
    designation: 'Software Engineer',
  },
};

const RESULT = {
  eligible: {
    title:
      "You're eligible 🎉",

    tone: 'success',

    icon: CheckCircle2,

    label: 'Eligible',
  },

  partially_eligible: {
    title:
      'You may qualify for a lower amount',

    tone: 'warning',

    icon: AlertTriangle,

    label:
      'Partially eligible',
  },

  not_eligible: {
    title:
      "We couldn't approve this application right now",

    tone: 'error',

    icon: XCircle,

    label: 'Not eligible',
  },
};

export default function Eligibility() {
  const navigate =
    useNavigate();

  const [
    applicationId,
    setApplicationId,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(false);

  const [
    result,
    setResult,
  ] = useState(null);

  const [
    demoScenario,
    setDemoScenario,
  ] = useState('');

  const [
    form,
    setForm,
  ] = useState({
    monthlyIncome: '',
    requestedAmount: '',
    existingDebts: '0',
    creditScore: '700',
    employerName: '',
    designation: '',
  });

  useEffect(() => {
    api
      .get(
        '/applications/me'
      )
      .then(({ data }) => {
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
          application.eligibility
        ) {
          setForm(
            (current) => ({
              ...current,

              monthlyIncome:
                String(
                  application
                    .eligibility
                    .monthly_income ??
                    ''
                ),

              requestedAmount:
                String(
                  application
                    .eligibility
                    .requested_amount ??
                    ''
                ),

              existingDebts:
                String(
                  application
                    .eligibility
                    .existing_debts ??
                    0
                ),

              creditScore:
                String(
                  application
                    .eligibility
                    .credit_score ??
                    700
                ),

              employerName:
                application
                  .eligibility
                  .employer_name ||
                '',

              designation:
                application
                  .eligibility
                  .designation ||
                '',
            })
          );
        }
      })
      .catch(() => {
        navigate(
          '/dashboard',
          {
            replace: true,
          }
        );
      });
  }, [navigate]);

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
  }

  function applyDemoScenario(
    key
  ) {
    setDemoScenario(
      key
    );

    const scenario =
      DEMO_SCENARIOS[
        key
      ];

    if (!scenario) {
      return;
    }

    setForm({
      monthlyIncome:
        scenario.monthlyIncome,

      requestedAmount:
        scenario.requestedAmount,

      existingDebts:
        scenario.existingDebts,

      creditScore:
        scenario.creditScore,

      employerName:
        scenario.employerName,

      designation:
        scenario.designation,
    });

    setResult(null);
  }

  async function check(
    event
  ) {
    event.preventDefault();

    setLoading(true);

    try {
      const { data } =
        await api.post(
          '/eligibility/check',
          {
            applicationId,

            monthlyIncome:
              Number(
                form.monthlyIncome
              ),

            requestedAmount:
              Number(
                form.requestedAmount
              ),

            existingDebts:
              Number(
                form.existingDebts ||
                  0
              ),

            creditScore:
              Number(
                form.creditScore
              ),

            employerName:
              form.employerName,

            designation:
              form.designation,
          }
        );

      setResult(data);
    } catch (error) {
      toast.error(
        error.response?.data
          ?.error ||
          'Could not check eligibility'
      );
    } finally {
      setLoading(false);
    }
  }

  async function proceed(
    amount
  ) {
    setLoading(true);

    try {
      await api.post(
        `/applications/${applicationId}/advance`
      );

      navigate(
        '/apply/loan-terms',
        {
          state: {
            prefillAmount:
              amount,
          },
        }
      );
    } catch (error) {
      toast.error(
        error.response?.data
          ?.error ||
          'Could not continue'
      );
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return (
      <ResultView
        applicationId={applicationId}
        result={result}
        onProceed={proceed}
        onReset={() =>
          setResult(null)
        }
        loading={loading}
      />
    );
  }

  return (
    <Shell applicationId={applicationId}>
      <p className="text-xs text-teal font-semibold uppercase tracking-wide mb-2">
        Eligibility
      </p>

      <h1 className="text-2xl mb-1">
        Let's see what works for you
      </h1>

      <p className="text-muted text-sm mb-6 leading-6">
        We'll review your income,
        credit score, existing
        obligations and requested
        amount. The result is
        simulated for this
        technical challenge.
      </p>

      <div className="rounded-xl border border-teal/20 bg-teal/5 px-4 py-4 mb-5">
        <p className="text-sm font-semibold text-teal mb-2">
          How we assess eligibility
        </p>

        <ul className="space-y-1.5 text-xs text-muted">
          <li>
            • Credit score and
            credit band
          </li>

          <li>
            • Monthly income and
            income-based borrowing
            capacity
          </li>

          <li>
            • Existing monthly debt
            obligations
          </li>

          <li>
            • Debt-to-income ratio
            (DTI)
          </li>

          <li>
            • Requested loan amount
            compared with your
            calculated limit
          </li>
        </ul>
      </div>

      <div className="card mb-5">
        <p className="text-sm font-semibold text-navy mb-1">
          Demo test scenarios
        </p>

        <p className="text-xs text-muted mb-3">
          Use these presets to test the required
          eligibility cases without manually entering
          every value.
        </p>

        <select
          className="input-field"
          value={
            demoScenario
          }
          onChange={(e) =>
            applyDemoScenario(
              e.target.value
            )
          }
        >
          <option value="">
            Select a demo scenario
          </option>

          {Object.entries(
            DEMO_SCENARIOS
          ).map(
            ([
              key,
              scenario,
            ]) => (
              <option
                key={key}
                value={key}
              >
                {scenario.label}
              </option>
            )
          )}
        </select>
      </div>

      <form
        onSubmit={check}
        className="card space-y-4"
      >
        <Field
          label="Monthly income (₹)"
        >
          <input
            type="number"
            min="1"
            required
            className="input-field"
            value={
              form.monthlyIncome
            }
            onChange={(e) =>
              update(
                'monthlyIncome',
                e.target.value
              )
            }
          />
        </Field>

        <Field
          label="Requested loan amount (₹)"
        >
          <input
            type="number"
            min="1"
            required
            className="input-field"
            value={
              form.requestedAmount
            }
            onChange={(e) =>
              update(
                'requestedAmount',
                e.target.value
              )
            }
          />
        </Field>

        <Field
          label="Simulated CIBIL / Credit score (300–900)"
        >
          <input
            type="number"
            min="300"
            max="900"
            required
            className="input-field"
            value={
              form.creditScore
            }
            onChange={(e) =>
              update(
                'creditScore',
                e.target.value
              )
            }
          />

          <p className="text-xs text-muted mt-1.5">
            Demo mode only. In a real product,
            this value would come from a credit bureau.
          </p>
        </Field>

        <Field
          label="Existing monthly debt obligations (₹)"
        >
          <input
            type="number"
            min="0"
            className="input-field"
            value={
              form.existingDebts
            }
            onChange={(e) =>
              update(
                'existingDebts',
                e.target.value
              )
            }
          />
        </Field>

        <Field
          label="Employer name"
        >
          <input
            className="input-field"
            value={
              form.employerName
            }
            onChange={(e) =>
              update(
                'employerName',
                e.target.value
              )
            }
          />
        </Field>

        <Field
          label="Designation"
        >
          <input
            className="input-field"
            value={
              form.designation
            }
            onChange={(e) =>
              update(
                'designation',
                e.target.value
              )
            }
          />
        </Field>

        <button
          disabled={
            loading ||
            !applicationId
          }
          className="btn-primary w-full"
        >
          {loading
            ? 'Checking…'
            : 'Check eligibility'}
        </button>
      </form>
    </Shell>
  );
}

function ResultView({
  applicationId,
  result,
  onProceed,
  onReset,
  loading,
}) {
  const {
    eligibility,
    reasoning,
    creditScore,
  } = result;

  const meta =
    RESULT[
      eligibility.result
    ] ||
    RESULT.not_eligible;

  const Icon =
    meta.icon;

  return (
    <Shell applicationId={applicationId}>
      <div className="mb-6">
        <p
          className={`text-xs font-semibold uppercase tracking-wide mb-2 ${
            meta.tone ===
            'success'
              ? 'text-success'
              : meta.tone ===
                  'warning'
                ? 'text-warning'
                : 'text-error'
          }`}
        >
          Eligibility result
        </p>

        <h1 className="text-2xl mb-1">
          {meta.title}
        </h1>

        <p className="text-muted text-sm">
          Here's a transparent
          breakdown of the
          simulated decision.
        </p>
      </div>

      <div className="card space-y-6">
        <div className="flex items-center gap-3">
          <div
            className={`
              w-11 h-11 rounded-full
              flex items-center justify-center
              ${
                meta.tone ===
                'success'
                  ? 'bg-success/10 text-success'
                  : meta.tone ===
                      'warning'
                    ? 'bg-warning/10 text-warning'
                    : 'bg-error/10 text-error'
              }
            `}
          >
            <Icon size={22} />
          </div>

          <div>
            <p className="text-xs text-muted">
              Decision
            </p>

            <p className="font-semibold text-navy">
              {meta.label}
            </p>
          </div>
        </div>

        {eligibility.result ===
          'eligible' && (
          <div>
            <p className="text-sm text-muted mb-1">
              Requested amount
            </p>

            <p className="font-display text-3xl text-navy">
              {inr(
                eligibility.requested_amount
              )}
            </p>

            <p className="text-xs text-success mt-1">
              Within your
              simulated eligible
              limit.
            </p>
          </div>
        )}

        {eligibility.result ===
          'partially_eligible' && (
          <div className="rounded-xl bg-warning/5 border border-warning/20 p-4">
            <p className="text-sm text-muted mb-1">
              Maximum eligible
              amount
            </p>

            <p className="font-display text-3xl text-teal">
              {inr(
                eligibility.max_eligible_amount
              )}
            </p>

            <p className="text-sm text-muted mt-2">
              Your requested
              amount is higher
              than the calculated
              limit. You can
              continue with the
              lower eligible
              amount.
            </p>
          </div>
        )}

        <div className="border-t border-border pt-5">
          <h2 className="text-base font-semibold text-navy mb-4">
            Eligibility
            breakdown
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
            <Stat
              label="Monthly income"
              value={inr(
                reasoning.monthlyIncome
              )}
            />

            <Stat
              label="Credit score"
              value={
                creditScore
              }
            />

            <Stat
              label="Credit band"
              value={
                reasoning.creditBandLabel ||
                reasoning.creditBand
              }
            />

            <Stat
              label="DTI"
              value={`${reasoning.dtiRatio}%`}
            />
          </div>

          <div className="rounded-xl bg-navy/[0.03] border border-border p-4 mb-5">
            <div className="grid grid-cols-2 gap-4">
              <Stat
                label="Requested amount"
                value={inr(
                  reasoning.requestedAmount
                )}
              />

              <Stat
                label="Income multiple"
                value={`${reasoning.incomeMultipleUsed}×`}
              />

              <Stat
                label="Base eligible amount"
                value={inr(
                  reasoning.baseEligibleAmount
                )}
              />

              <Stat
                label="Maximum eligible"
                value={inr(
                  reasoning.maxEligibleAmount
                )}
              />

              <Stat
                label="Existing debt"
                value={inr(
                  reasoning.existingDebts
                )}
              />

              <Stat
                label="DTI adjustment"
                value={
                  reasoning.dtiPenaltyApplied
                }
              />
            </div>
          </div>

          <div className="space-y-3">
            {(
              reasoning.factors ||
              []
            ).map(
              (factor) => (
                <Factor
                  key={
                    factor.key
                  }
                  factor={
                    factor
                  }
                />
              )
            )}
          </div>
        </div>

        <div className="rounded-xl bg-navy/[0.04] border border-border px-4 py-4">
          <p className="text-sm font-semibold text-navy mb-1">
            Why this decision?
          </p>

          <p className="text-sm text-muted leading-6">
            {
              reasoning.summary
            }
          </p>

          <ul className="mt-3 space-y-2">
            {(
              reasoning.reasons ||
              []
            ).map(
              (
                reason,
                index
              ) => (
                <li
                  key={`${reason}-${index}`}
                  className="text-sm text-ink flex gap-2"
                >
                  <span className="text-teal">
                    •
                  </span>

                  <span>
                    {reason}
                  </span>
                </li>
              )
            )}
          </ul>
        </div>

        <Expandable>
          This is a simulated
          CIBIL-style score
          generated from
          verified KYC details
          for the technical
          challenge. It is not
          a live CIBIL bureau
          result.
        </Expandable>

        {eligibility.result ===
        'not_eligible' ? (
          <div className="space-y-3">
            <button
              onClick={onReset}
              className="btn-secondary w-full"
            >
              Review application
            </button>

            <button
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior:
                    'smooth',
                })
              }
              className="text-sm text-navy-deep font-medium w-full"
            >
              Check eligibility
              requirements
            </button>
          </div>
        ) : (
          <button
            onClick={() =>
              onProceed(
                eligibility.result ===
                  'eligible'
                  ? eligibility.requested_amount
                  : eligibility.max_eligible_amount
              )
            }
            disabled={loading}
            className="btn-primary w-full"
          >
            {loading
              ? 'Continuing…'
              : eligibility.result ===
                  'eligible'
                ? 'Continue'
                : `Continue with ${inr(
                    eligibility.max_eligible_amount
                  )}`}
          </button>
        )}
      </div>
    </Shell>
  );
}

function Factor({
  factor,
}) {
  const good =
    factor.status ===
    'good';

  const bad =
    factor.status ===
    'bad';

  return (
    <div className="rounded-xl border border-border px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink">
            {factor.label}
          </p>

          <p className="text-xs text-muted mt-1 leading-5">
            {factor.message}
          </p>
        </div>

        <span
          className={`text-xs font-semibold shrink-0 ${
            good
              ? 'text-success'
              : bad
                ? 'text-error'
                : 'text-warning'
          }`}
        >
          {good
            ? 'Good'
            : bad
              ? 'Needs attention'
              : 'Review'}
        </span>
      </div>
    </div>
  );
}

function Expandable({
  children,
}) {
  const [
    open,
    setOpen,
  ] = useState(false);

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <button
        type="button"
        onClick={() =>
          setOpen(
            (value) =>
              !value
          )
        }
        className="w-full px-4 py-3 flex items-center justify-between text-left"
      >
        <span className="text-sm font-semibold text-navy">
          How was this decided?
        </span>

        {open ? (
          <ChevronUp
            size={17}
          />
        ) : (
          <ChevronDown
            size={17}
          />
        )}
      </button>

      {open && (
        <div className="px-4 pb-4 text-sm text-muted leading-6 border-t border-border pt-3">
          {children}
        </div>
      )}
    </div>
  );
}

function Shell({
  children,
  applicationId,
}) {
  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <main className="max-w-2xl mx-auto px-6 pt-12 pb-24">
        {applicationId && (
          <ApplicationStepNav
            applicationId={
              applicationId
            }
            previousRoute="/apply/kyc"
            persistBack
          />
        )}

        {children}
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

function Stat({
  label,
  value,
}) {
  return (
    <div>
      <p className="text-xs text-muted mb-1">
        {label}
      </p>

      <p className="text-sm font-medium text-ink capitalize">
        {value ?? '—'}
      </p>
    </div>
  );
}