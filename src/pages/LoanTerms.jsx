import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  useLocation,
  useNavigate,
} from 'react-router-dom';

import toast from 'react-hot-toast';

import api from '../lib/api';

import Navbar from '../components/Navbar';

import Expandable from '../components/Expandable';
import ApplicationStepNav from '../components/ApplicationStepNav';

const inr = (n) =>
  `₹${Number(
    n || 0
  ).toLocaleString(
    'en-IN',
    {
      maximumFractionDigits: 0,
    }
  )}`;

const TENURES = [
  6,
  12,
  18,
  24,
  36,
];

export default function LoanTerms() {
  const navigate =
    useNavigate();

  const location =
    useLocation();

  const [
    applicationId,
    setApplicationId,
  ] = useState(null);

  const [
    maxEligibleAmount,
    setMaxEligibleAmount,
  ] = useState(null);

  const [
    amount,
    setAmount,
  ] = useState(
    Number(
      location.state
        ?.prefillAmount ||
        200000
    )
  );

  const [
    tenure,
    setTenure,
  ] = useState(24);

  const [
    breakdown,
    setBreakdown,
  ] = useState(null);

  const [
    calculating,
    setCalculating,
  ] = useState(false);

  const [
    termEligibility,
    setTermEligibility,
  ] = useState(null);

  const [
    saving,
    setSaving,
  ] = useState(false);

  const [
    loadingApplication,
    setLoadingApplication,
  ] = useState(true);

  useEffect(() => {
    let cancelled = false;

    api
      .get('/applications/me')
      .then(
        ({
          data,
        }) => {
          if (
            cancelled
          ) {
            return;
          }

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

          /*
           * Loan terms should only be available
           * after eligibility.
           */
          if (
            !application.eligibility
          ) {
            toast.error(
              'Complete eligibility before selecting loan terms.'
            );

            navigate(
              '/apply/eligibility',
              {
                replace: true,
              }
            );

            return;
          }

          if (
            application
              .eligibility
              .result ===
            'not_eligible'
          ) {
            toast.error(
              'This application is not eligible for loan terms.'
            );

            navigate(
              '/apply/eligibility',
              {
                replace: true,
              }
            );

            return;
          }

          setApplicationId(
            application.id
          );

          const maximum =
            Number(
              application
                .eligibility
                .max_eligible_amount ||
                0
            );

          setMaxEligibleAmount(
            maximum
          );

          const requested =
            Number(
              application
                .requested_amount ||
                0
            );

          const prefill =
            Number(
              location.state
                ?.prefillAmount ||
                0
            );

          const initialAmount =
            prefill ||
            requested ||
            maximum ||
            200000;

          setAmount(
            Math.min(
              initialAmount,
              maximum
            )
          );
        }
      )
      .catch(
        (error) => {
          if (
            cancelled
          ) {
            return;
          }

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
      .finally(() => {
        if (
          !cancelled
        ) {
          setLoadingApplication(
            false
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    navigate,
    location.state,
  ]);

  /*
   * Calculate dynamically whenever amount/tenure changes.
   */
  useEffect(() => {
    if (
      !applicationId ||
      !maxEligibleAmount
    ) {
      return;
    }

    const timeout =
      setTimeout(
        () => {
          setCalculating(
            true
          );

          api
            .post(
              '/loan-terms/calculate',
              {
                loanAmount:
                  amount,

                tenureMonths:
                  tenure,

                applicationId:
                  applicationId,
              }
            )
            .then(
              ({
                data,
              }) => {
                setBreakdown(
                  data.breakdown
                );

                setTermEligibility(
                  data.termEligibility ||
                    null
                );
              }
            )
            .catch(
              () => {
                toast.error(
                  'Could not calculate — try a different amount'
                );
              }
            )
            .finally(
              () =>
                setCalculating(
                  false
                )
            );
        },
        250
      );

    return () =>
      clearTimeout(
        timeout
      );
  }, [
    applicationId,
    amount,
    tenure,
    maxEligibleAmount,
  ]);

  const emiText =
    useMemo(
      () =>
        breakdown
          ? inr(
              breakdown.emi
            )
          : '—',
      [breakdown]
    );

  function handleAmountChange(
    value
  ) {
    const numeric =
      Number(value);

    setAmount(
      Math.min(
        numeric,
        maxEligibleAmount ||
          numeric
      )
    );
  }

  async function handleContinue() {
    if (
      !applicationId
    ) {
      return;
    }

    if (
      maxEligibleAmount &&
      amount >
        maxEligibleAmount
    ) {
      toast.error(
        `Loan amount cannot exceed ${inr(
          maxEligibleAmount
        )}`
      );

      return;
    }

    setSaving(true);

    try {
      await api.post(
        '/loan-terms/confirm',
        {
          applicationId,

          loanAmount:
            amount,

          tenureMonths:
            tenure,
        }
      );

      await api.post(
        `/applications/${applicationId}/advance`
      );

      toast.success(
        'Loan terms saved'
      );

      navigate(
        '/apply/bank-account'
      );
    } catch (error) {
      toast.error(
        error.response?.data
          ?.error ||
          'Could not save your loan terms'
      );
    } finally {
      setSaving(false);
    }
  }

  if (
    loadingApplication
  ) {
    return (
      <div className="min-h-screen bg-ivory">
        <Navbar />

        <p className="text-center text-muted mt-20">
          Loading your loan
          options…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <main className="max-w-lg mx-auto px-6 pt-12 pb-24">
        {applicationId && (
          <ApplicationStepNav
            applicationId={
              applicationId
            }
            previousRoute="/apply/eligibility"
            persistBack
          />
        )}

        <p className="text-xs text-teal font-semibold uppercase tracking-wide mb-2">
          Loan terms
        </p>

        <h1 className="text-2xl mb-1">
          Choose a repayment plan that fits your budget
        </h1>

        <p className="text-muted text-sm mb-6">
          Adjust the amount or
          tenure and watch the
          numbers update instantly.
        </p>

        {maxEligibleAmount && (
          <div className="rounded-xl border border-teal/20 bg-teal/5 px-4 py-3 mb-5">
            <p className="text-xs text-muted">
              Maximum eligible
              amount
            </p>

            <p className="text-lg font-semibold text-teal mt-1">
              {inr(
                maxEligibleAmount
              )}
            </p>

            <p className="text-xs text-muted mt-1">
              Your selected amount
              cannot exceed this
              limit.
            </p>
          </div>
        )}

        <div className="card space-y-6">
          <div>
            <p className="text-sm text-muted mb-1">
              How much do you need?
            </p>

            <p className="font-display text-3xl text-navy mb-3">
              {inr(amount)}
            </p>

            <input
              type="range"
              min="10000"
              max={
                maxEligibleAmount ||
                1000000
              }
              step="5000"
              value={amount}
              onChange={(e) =>
                handleAmountChange(
                  e.target.value
                )
              }
              className="w-full accent-navy-deep"
            />

            <div className="flex justify-between text-xs text-muted mt-2">
              <span>
                ₹10,000
              </span>

              <span>
                Up to{' '}
                {inr(
                  maxEligibleAmount
                )}
              </span>
            </div>
          </div>

          <div>
            <p className="text-sm text-muted mb-2">
              Repayment period
            </p>

            <div className="flex gap-2 flex-wrap">
              {TENURES.map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() =>
                      setTenure(
                        t
                      )
                    }
                    className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
                      tenure ===
                      t
                        ? 'bg-navy-deep text-white border-navy-deep'
                        : 'bg-white text-ink border-border hover:border-navy-slate'
                    }`}
                  >
                    {t} months
                  </button>
                )
              )}
            </div>
          </div>

          {termEligibility && (
            <div
              className={`rounded-xl border px-4 py-3 text-sm ${
                termEligibility.result ===
                'eligible'
                  ? 'border-success/20 bg-success/5 text-success'
                  : termEligibility.result ===
                      'partially_eligible'
                    ? 'border-warning/20 bg-warning/5 text-warning'
                    : 'border-error/20 bg-error/5 text-error'
              }`}
            >
              <p className="font-semibold">
                {termEligibility.result ===
                'eligible'
                  ? 'These terms are affordable'
                  : termEligibility.result ===
                      'partially_eligible'
                    ? 'These terms are restricted'
                    : 'These terms are not affordable'}
              </p>

              <p className="text-xs mt-1">
                Proposed DTI:{' '}
                {termEligibility.totalDti}%
              </p>

              {(termEligibility.reasons ||
                []).map(
                (
                  reason,
                  index
                ) => (
                  <p
                    key={
                      `${reason}-${index}`
                    }
                    className="text-xs mt-1"
                  >
                    • {reason}
                  </p>
                )
              )}
            </div>
          )}

          <div className="border-t border-border pt-4">
            <p className="text-sm text-muted mb-1">
              Your estimated
              repayment
            </p>

            <p className="font-display text-2xl text-teal mb-4">
              {calculating
                ? 'Calculating…'
                : `${emiText} / month`}
            </p>

            {breakdown && (
              <div className="space-y-2 text-sm">
                <Row
                  label="Loan amount"
                  value={inr(
                    breakdown.loanAmount
                  )}
                />

                <Row
                  label="Interest"
                  value={inr(
                    breakdown.totalInterest
                  )}
                />

                <Row
                  label="Processing fee"
                  value={inr(
                    breakdown.processingFee
                  )}
                />

                <Row
                  label="GST"
                  value={inr(
                    breakdown.gst
                  )}
                />

                <Row
                  label="Total charges"
                  value={inr(
                    breakdown.totalCharges
                  )}
                  bold
                />

                <div className="border-t border-border pt-2">
                  <Row
                    label="Total repayment"
                    value={inr(
                      breakdown.totalRepayment
                    )}
                    bold
                  />
                </div>

                <div className="border-t border-border pt-2">
                  <Row
                    label="Net disbursement"
                    value={inr(
                      breakdown.netDisbursement
                    )}
                    bold
                    accent
                  />
                </div>

                <div className="border-t border-border pt-2">
                  <Row
                    label="IRR"
                    value={`${breakdown.irr}%`}
                    bold
                    accent
                  />
                </div>
              </div>
            )}

            {breakdown && (
              <Expandable label="How is this calculated?">
                EMI uses the standard
                reducing-balance
                formula at{' '}
                {
                  breakdown.interestRateAnnual
                }
                % annual interest
                over{' '}
                {
                  breakdown.tenureMonths
                }{' '}
                months. The
                processing fee and GST
                are deducted upfront
                from your
                disbursement. The
                effective annual cost,
                accounting for this
                upfront deduction, is
                reflected in the
                calculated IRR of{' '}
                {
                  breakdown.irr
                }
                %.
              </Expandable>
            )}
          </div>

          <button
            type="button"
            onClick={
              handleContinue
            }
            disabled={
              saving ||
              !breakdown ||
              !applicationId
            }
            className="btn-primary w-full"
          >
            {saving
              ? 'Saving…'
              : 'Continue'}
          </button>
        </div>
      </main>
    </div>
  );
}

function Row({
  label,
  value,
  bold,
  accent,
}) {
  return (
    <div className="flex justify-between">
      <span className="text-muted">
        {label}
      </span>

      <span
        className={`${
          bold
            ? 'font-semibold'
            : ''
        } ${
          accent
            ? 'text-teal'
            : 'text-ink'
        }`}
      >
        {value}
      </span>
    </div>
  );
}