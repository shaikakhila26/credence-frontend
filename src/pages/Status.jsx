import {
  useEffect,
  useState,
} from 'react';

import {
  Link,
  useSearchParams,
} from 'react-router-dom';

import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  ArrowLeft,
  FileText,
} from 'lucide-react';

import api from '../lib/api';

import Navbar from '../components/Navbar';

import StageTimeline from '../components/StageTimeline';
import CloseApplicationButton from '../components/CloseApplicationButton';

const inr = (n) =>
  `₹${Number(n || 0).toLocaleString(
    'en-IN',
    {
      maximumFractionDigits: 0,
    }
  )}`;

const STATUS_COPY = {
  under_review: {
    title:
      "We'll keep you informed at every step",

    tone: 'text-warning',

    label:
      'Waiting for admin review',
  },

  approved: {
    title:
      'Your loan is approved 🎉',

    tone: 'text-success',

    label: 'Approved',
  },

  rejected: {
    title:
      'This application needs attention',

    tone: 'text-error',

    label: 'Not approved',
  },

  disbursed: {
    title:
      'Application completed',

    tone: 'text-success',

    label: 'Disbursed',
  },

  closed: {
    title:
      'Application closed',

    tone: 'text-muted',

    label:
      'Closed by you',
  },
};

export default function Status() {
  const [
    searchParams,
  ] = useSearchParams();

  const [
    data,
    setData,
  ] = useState(null);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState('');

  useEffect(() => {
    const applicationId =
      searchParams.get(
        'applicationId'
      );

    const request =
      applicationId
        ? api.get(
            `/applications/${applicationId}`
          )
        : api.get(
            '/applications/me'
          );

    request
      .then(
        ({
          data: response,
        }) => {
          setData(
            response
          );
        }
      )
      .catch((err) => {
        setError(
          err.response?.data
            ?.error ||
            'Could not load this application'
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [
    searchParams,
  ]);

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory">
        <Navbar />

        <p className="text-center text-muted mt-20">
          Loading application…
        </p>
      </div>
    );
  }

  const application =
    data?.application ||
    data?.activeApplication;

  if (
    error ||
    !application
  ) {
    return (
      <div className="min-h-screen bg-ivory">
        <Navbar />

        <main className="max-w-lg mx-auto px-6 pt-16">
          <div className="card text-center">
            <FileText
              size={28}
              className="mx-auto text-muted mb-3"
            />

            <p className="text-sm text-muted">
              {error ||
                'Application not found.'}
            </p>

            <Link
              to="/dashboard"
              className="btn-primary inline-block mt-5"
            >
              Back to dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const copy =
    STATUS_COPY[
      application.current_stage
    ] || {
      title:
        'Your application is in progress',

      tone: 'text-teal',

      label:
        application.current_stage?.replaceAll(
          '_',
          ' '
        ),
    };

  const rejectionReason =
    application.selfie
      ?.rejection_reason;

  const hasLoanTerms =
    !!application.loan_terms;

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <main className="max-w-5xl mx-auto px-6 pt-10 pb-24">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm text-navy-deep font-medium mb-6"
        >
          <ArrowLeft
            size={16}
          />

          Back to dashboard
        </Link>

        <div className="mb-8">
          <p className="text-xs text-muted uppercase tracking-wide mb-1">
            Application
          </p>

          <h1 className="text-2xl mb-1">
            {
              application.application_code
            }
          </h1>

          <p className="text-sm text-muted">
            {application.requested_amount
              ? inr(
                  application.requested_amount
                )
              : 'Loan amount not selected yet'}
          </p>
        </div>

        <div className="grid lg:grid-cols-[1.25fr,.75fr] gap-6">
          <div className="space-y-5">
            <div className="card">
              <p
                className={`text-sm font-semibold ${copy.tone} mb-3`}
              >
                {copy.label}
              </p>

              <h2 className="text-xl mb-2">
                {copy.title}
              </h2>

              <p className="text-sm text-muted leading-6">
                {application.current_stage ===
                  'under_review' &&
                  'Your identity check is complete and your application is with our review team. No action is required from you right now.'}

                {application.current_stage ===
                  'approved' &&
                  'Your application has been approved. Disbursement to your registered bank account is the next step.'}

                {application.current_stage ===
                  'rejected' &&
                  'We could not approve this application at this stage. The admin review reason is shown below when one was provided.'}

                {application.current_stage ===
                  'disbursed' &&
                  'Your application has completed the process and has been marked as disbursed.'}

                {application.current_stage ===
                  'closed' &&
                  'You chose to close this application. It remains available in your application history.'}
              </p>
            </div>

            {application.current_stage ===
              'rejected' && (
              <div className="card border-error/20 bg-error/5">
                <div className="flex items-start gap-3">
                  <AlertCircle
                    className="text-error mt-0.5 shrink-0"
                    size={20}
                  />

                  <div>
                    <h2 className="text-base font-semibold text-error">
                      Reason from admin
                    </h2>

                    <p className="text-sm text-ink leading-6 mt-1">
                      {rejectionReason ||
                        'No additional reason was provided by the admin.'}
                    </p>

                    {application.selfie
                      ?.reviewed_at && (
                      <p className="text-xs text-muted mt-2">
                        Reviewed{' '}
                        {new Date(
                          application
                            .selfie
                            .reviewed_at
                        ).toLocaleString(
                          'en-IN'
                        )}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {application.eligibility && (
              <EligibilitySummary
                application={
                  application
                }
              />
            )}

            <StageTimeline
              currentStage={
                application.current_stage
              }
              closedFromStage={
                application.closed_from_stage
              }
            />
          </div>

          <div className="space-y-5">
            {hasLoanTerms && (
              <LoanSummary
                application={
                  application
                }
              />
            )}

            {!hasLoanTerms &&
              application.requested_amount && (
                <div className="card">
                  <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-4">
                    Application summary
                  </h2>

                  <Metric
                    label="Requested amount"
                    value={inr(
                      application.requested_amount
                    )}
                  />

                  <p className="text-xs text-muted mt-4 leading-5">
                    Detailed EMI and repayment figures will appear here after loan terms are selected.
                  </p>
                </div>
              )}

            {application.current_stage ===
              'approved' && (
              <div className="rounded-xl border border-success/20 bg-success/5 px-4 py-4 flex gap-3">
                <CheckCircle2
                  className="text-success shrink-0"
                  size={20}
                />

                <p className="text-sm text-ink">
                  Approved. Keep an eye on this page for the disbursement update.
                </p>
              </div>
            )}

            {application.current_stage ===
              'under_review' && (
              <div className="rounded-xl border border-teal/20 bg-teal/5 px-4 py-4 flex gap-3">
                <Clock3
                  className="text-teal shrink-0"
                  size={20}
                />

                <p className="text-sm text-ink">
                  No action is required from you right now.
                </p>
              </div>
            )}

            {application.current_stage ===
              'under_review' && (
              <div className="card border-error/20">
                <p className="text-sm font-semibold text-ink">
                  Changed your mind?
                </p>

                <p className="text-sm text-muted mt-1 mb-4">
                  You can close this application while it is
                  waiting for admin review. It will remain in
                  your application history.
                </p>

                <CloseApplicationButton
                  applicationId={
                    application.id
                  }
                />
              </div>
            )}

            {application.current_stage ===
              'disbursed' && (
              <div className="rounded-xl border border-success/20 bg-success/5 px-4 py-4">
                <p className="text-sm font-semibold text-success">
                  Application completed
                </p>

                <p className="text-sm text-muted mt-1 leading-5">
                  Your application has reached the final disbursement stage. You can return to your dashboard and view it in application history.
                </p>

                <Link
                  to="/dashboard"
                  className="btn-primary inline-flex mt-4"
                >
                  Return to dashboard
                </Link>
              </div>
            )}

            {application.current_stage ===
              'closed' && (
              <div className="rounded-xl border border-border bg-white px-4 py-4">
                <p className="text-sm font-semibold text-ink">
                  This application is closed
                </p>

                <p className="text-sm text-muted mt-1 leading-5">
                  You can start a new application from your dashboard whenever you are ready.
                </p>

                <Link
                  to="/dashboard"
                  className="btn-primary inline-flex mt-4"
                >
                  Go to dashboard
                </Link>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function LoanSummary({
  application,
}) {
  const terms =
    application.loan_terms;

  return (
    <div className="card">
      <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-4">
        Loan summary
      </h2>

      <div className="space-y-4">
        <Metric
          label="Loan amount"
          value={inr(
            terms.loan_amount
          )}
        />

        <Metric
          label="Tenure"
          value={`${terms.tenure_months} months`}
        />

        <Metric
          label="Interest rate"
          value={`${terms.interest_rate_annual}%`}
        />

        <Metric
          label="Estimated EMI"
          value={inr(
            terms.emi
          )}
        />

        <Metric
          label="Total interest"
          value={inr(
            terms.total_interest
          )}
        />

        <Metric
          label="Processing fee"
          value={inr(
            terms.processing_fee
          )}
        />

        <Metric
          label="GST"
          value={inr(
            terms.gst
          )}
        />

        <Metric
          label="Total charges"
          value={inr(
            terms.total_charges ||
            terms.totalCharges
          )}
        />

        <Metric
          label="Total repayment"
          value={inr(
            terms.total_repayment
          )}
        />

        <Metric
          label="Net disbursement"
          value={inr(
            terms.net_disbursement
          )}
        />

        <Metric
          label="IRR"
          value={`${terms.irr}%`}
        />
      </div>
    </div>
  );
}

function EligibilitySummary({
  application,
}) {
  const eligibility =
    application.eligibility;

  const reasoning =
    application
      .eligibility_reasoning ||
    {};

  return (
    <div className="card">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-sm font-semibold text-muted uppercase tracking-wide">
          Eligibility decision
        </h2>

        <span className="text-sm font-semibold capitalize text-navy">
          {String(
            eligibility.result ||
              ''
          ).replaceAll(
            '_',
            ' '
          )}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
        <Metric
          label="Credit score"
          value={
            eligibility.credit_score
          }
        />

        <Metric
          label="Credit band"
          value={
            reasoning.creditBandLabel ||
            reasoning.creditBand ||
            '—'
          }
        />

        <Metric
          label="Monthly income"
          value={inr(
            eligibility.monthly_income
          )}
        />

        <Metric
          label="DTI"
          value={`${eligibility.debt_to_income_ratio}%`}
        />
      </div>

      <div className="rounded-xl bg-navy/[0.03] border border-border p-4 mb-5">
        <div className="grid grid-cols-2 gap-4">
          <Metric
            label="Requested"
            value={inr(
              eligibility.requested_amount
            )}
          />

          <Metric
            label="Income multiple"
            value={
              reasoning.incomeMultipleUsed
                ? `${reasoning.incomeMultipleUsed}×`
                : '—'
            }
          />

          <Metric
            label="Base eligible"
            value={
              reasoning.baseEligibleAmount
                ? inr(
                    reasoning.baseEligibleAmount
                  )
                : '—'
            }
          />

          <Metric
            label="Maximum eligible"
            value={inr(
              eligibility.max_eligible_amount
            )}
          />
        </div>
      </div>

      {reasoning.summary && (
        <div className="rounded-xl border border-border px-4 py-4">
          <p className="text-sm font-semibold text-navy mb-1">
            How was this decided?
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
      )}
    </div>
  );
}

function Metric({
  label,
  value,
}) {
  return (
    <div>
      <p className="text-xs text-muted mb-1">
        {label}
      </p>

      <p className="text-sm font-medium text-ink">
        {value ?? '—'}
      </p>
    </div>
  );
}