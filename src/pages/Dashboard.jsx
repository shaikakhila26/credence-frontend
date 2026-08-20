import {
  useEffect,
  useState,
} from 'react';

import {
  useNavigate,
} from 'react-router-dom';

import {
  FileText,
  Calculator,
  ArrowRight,
  Clock3,
  CheckCircle2,
  XCircle,
  WalletCards,
} from 'lucide-react';

import toast from 'react-hot-toast';

import api from '../lib/api';
import Navbar from '../components/Navbar';
import StageTimeline from '../components/StageTimeline';

import {
  STAGE_ROUTES,
} from '../lib/stages';

import {
  useAuth,
} from '../context/AuthContext';

const inr = (n) =>
  `₹${Number(n || 0).toLocaleString(
    'en-IN',
    {
      maximumFractionDigits: 0,
    }
  )}`;

const STATUS = {
  kyc: [
    'KYC pending',
    'warning',
  ],

  eligibility: [
    'Eligibility in progress',
    'warning',
  ],

  loan_terms: [
    'Loan terms pending',
    'warning',
  ],

  bank_account: [
    'Bank account pending',
    'warning',
  ],

  declaration: [
    'Declaration pending',
    'warning',
  ],

  selfie: [
    'Selfie pending',
    'warning',
  ],

  under_review: [
    'Under admin review',
    'review',
  ],

  approved: [
    'Approved',
    'success',
  ],

  rejected: [
    'Rejected',
    'error',
  ],

  disbursed: [
    'Disbursed',
    'success',
  ],

  closed: [
    'Closed',
    'error',
  ],
};

function statusClasses(tone) {
  if (tone === 'success') {
    return 'bg-success/10 text-success';
  }

  if (tone === 'error') {
    return 'bg-error/10 text-error';
  }

  if (tone === 'review') {
    return 'bg-teal/10 text-teal';
  }

  return 'bg-warning/10 text-warning';
}

export default function Dashboard() {
  const {
    profile,
    user,
    loading: authLoading,
  } = useAuth();

  const navigate =
    useNavigate();

  const [
    applications,
    setApplications,
  ] = useState([]);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    starting,
    setStarting,
  ] = useState(false);

  /*
   * -------------------------------------------------------
   * LOAD APPLICATIONS
   * -------------------------------------------------------
   *
   * IMPORTANT:
   *
   * Don't call /applications/me while the Supabase
   * session is still being restored.
   */
  async function loadApplications() {
    if (!user?.id) {
      setApplications([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const {
        data,
      } = await api.get(
        '/applications/me'
      );

      setApplications(
        data?.applications ||
        (data?.application
          ? [data.application]
          : [])
      );
    } catch (error) {
      console.error(
        'Failed to load applications:',
        error
      );

      /*
       * Don't show a scary toast for a transient
       * authentication race. The interceptor will
       * already attempt one token refresh.
       */
      if (
        error.response?.status !== 401
      ) {
        toast.error(
          error.response?.data?.error ||
          'Could not load your applications'
        );
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    /*
     * AuthContext hasn't finished restoring
     * the Supabase session yet.
     */
    if (authLoading) {
      return;
    }

    /*
     * ProtectedRoute should prevent this case,
     * but keep the dashboard defensive.
     */
    if (!user) {
      setApplications([]);
      setLoading(false);
      return;
    }

    loadApplications();
  }, [
    authLoading,
    user?.id,
  ]);

  /*
   * -------------------------------------------------------
   * START APPLICATION
   * -------------------------------------------------------
   */
  async function startApplication() {
    if (starting) {
      return;
    }

    setStarting(true);

    try {
      const {
        data,
      } = await api.post(
        '/applications/start'
      );

      const application =
        data?.application;

      if (!application) {
        throw new Error(
          'Application was not created'
        );
      }

      /*
       * Refresh application history immediately.
       */
      await loadApplications();

      /*
       * Send the customer to the first
       * incomplete stage.
       */
      navigate(
        STAGE_ROUTES[
          application.current_stage
        ] || '/apply/kyc'
      );
    } catch (error) {
      console.error(
        'Could not start application:',
        error
      );

      toast.error(
        error.response?.data?.error ||
        error.message ||
        'Could not start your application'
      );
    } finally {
      setStarting(false);
    }
  }

  /*
   * -------------------------------------------------------
   * CONTINUE / VIEW APPLICATION
   * -------------------------------------------------------
   */
  function continueApplication(
    application
  ) {
    const terminalStages = [
      'under_review',
      'approved',
      'rejected',
      'disbursed',
      'closed',
    ];

    if (
      terminalStages.includes(
        application.current_stage
      )
    ) {
      navigate(
        `/status?applicationId=${application.id}`
      );

      return;
    }

    navigate(
      STAGE_ROUTES[
        application.current_stage
      ] || '/apply/kyc'
    );
  }

  /*
   * Active = something that can still be
   * continued.
   */
  const active =
    applications.find(
      (application) =>
        ![
          'approved',
          'rejected',
          'disbursed',
          'closed',
        ].includes(
          application.current_stage
        )
    );

  /*
   * -------------------------------------------------------
   * LOADING
   * -------------------------------------------------------
   */
  if (
    authLoading ||
    loading
  ) {
    return (
      <div className="min-h-screen bg-ivory">
        <Navbar />

        <p className="text-center text-muted mt-20">
          Loading your account…
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory">

      <Navbar />

      <main className="max-w-5xl mx-auto px-6 pt-12 pb-24">

        <h1 className="text-2xl mb-1">
          Your financial journey
        </h1>

        <p className="text-muted text-sm mb-8">
          Welcome
          {profile?.full_name
            ? `, ${
                profile.full_name
                  .split(' ')[0]
              }.`
            : '.'}
        </p>

        {/* ------------------------------------------------
            MY APPLICATIONS HEADER
        ------------------------------------------------ */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">

          <div>
            <h2 className="text-lg font-medium text-navy">
              My applications
            </h2>

            <p className="text-sm text-muted">
              Track every application you've
              started or submitted.
            </p>
          </div>

          <button
            onClick={
              startApplication
            }
            disabled={
              starting ||
              !!active
            }
            className="btn-primary inline-flex items-center justify-center gap-2"
          >
            {starting
              ? 'Starting…'
              : active
                ? 'Application in progress'
                : 'Start a new application'}

            {!active && (
              <ArrowRight size={17} />
            )}
          </button>

        </div>

        {/* ------------------------------------------------
            NO APPLICATIONS
        ------------------------------------------------ */}
        {applications.length === 0 ? (

          <div className="card max-w-2xl">

            <div className="w-12 h-12 rounded-2xl bg-teal/10 flex items-center justify-center text-teal mb-5">
              <FileText size={22} />
            </div>

            <h2 className="text-xl mb-2">
              Ready when you are.
            </h2>

            <p className="text-sm text-muted leading-6 mb-6">
              Your account is fully verified.
              Starting a loan application is
              optional. Nothing is submitted to
              the lending team until you choose
              to begin.
            </p>

            <button
              onClick={
                startApplication
              }
              disabled={starting}
              className="btn-primary inline-flex items-center gap-2"
            >
              {starting
                ? 'Starting…'
                : 'Start a loan application'}

              <ArrowRight size={17} />
            </button>

          </div>

        ) : (

          /* ------------------------------------------------
             APPLICATION HISTORY
          ------------------------------------------------ */
          <div className="space-y-5">

            {applications.map(
              (application) => {

                const [
                  label,
                  tone,
                ] =
                  STATUS[
                    application.current_stage
                  ] ||
                  [
                    'In progress',
                    'warning',
                  ];

                const isFinished = [
                  'approved',
                  'rejected',
                  'disbursed',
                  'closed',
                ].includes(
                  application.current_stage
                );

                const canContinue =
                  !isFinished &&
                  application.current_stage !==
                    'under_review';

                return (
                  <div
                    key={
                      application.id
                    }
                    className="card"
                  >

                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">

                      <div className="min-w-0 flex-1">

                        <div className="flex items-start justify-between gap-3 mb-3">

                          <div>
                            <p className="text-xs text-muted uppercase tracking-wide mb-1">
                              Application
                            </p>

                            <p className="font-display text-lg text-navy">
                              {
                                application.application_code
                              }
                            </p>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${statusClasses(
                              tone
                            )}`}
                          >
                            {label}
                          </span>

                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm mb-5">

                          <Metric
                            label="Requested"
                            value={
                              application.requested_amount
                                ? inr(
                                    application.requested_amount
                                  )
                                : application.loan_terms?.loan_amount
                                  ? inr(
                                      application.loan_terms.loan_amount
                                    )
                                  : '—'
                            }
                          />

                          <Metric
                            label="Tenure"
                            value={
                              application.loan_terms
                                ?.tenure_months
                                ? `${application.loan_terms.tenure_months} months`
                                : '—'
                            }
                          />

                          <Metric
                            label="Started"
                            value={
                              application.started_at
                                ? new Date(
                                    application.started_at
                                  ).toLocaleDateString(
                                    'en-IN'
                                  )
                                : '—'
                            }
                          />

                          <Metric
                            label="Eligibility"
                            value={
                              application.eligibility?.result
                                ? application.eligibility.result.replaceAll(
                                    '_',
                                    ' '
                                  )
                                : 'Pending'
                            }
                          />

                        </div>

                        {/* REJECTION REASON */}
                        {application.current_stage ===
                          'rejected' &&
                          application.selfie
                            ?.rejection_reason && (

                            <div className="rounded-xl border border-error/20 bg-error/5 px-4 py-3 mb-4">

                              <div className="flex items-start gap-2">

                                <XCircle
                                  size={17}
                                  className="text-error mt-0.5 shrink-0"
                                />

                                <div>

                                  <p className="text-sm font-semibold text-error">
                                    Reason from admin
                                  </p>

                                  <p className="text-sm text-ink mt-1">
                                    {
                                      application
                                        .selfie
                                        .rejection_reason
                                    }
                                  </p>

                                </div>

                              </div>

                            </div>
                          )}

                        {/* APPROVED */}
                        {application.current_stage ===
                          'approved' && (

                            <div className="rounded-xl border border-success/20 bg-success/5 px-4 py-3 mb-4 flex items-center gap-2 text-sm text-success">

                              <CheckCircle2
                                size={17}
                              />

                              Your application has
                              been approved.
                              Disbursement is the
                              next step.

                            </div>
                          )}

                        {/* UNDER REVIEW */}
                        {application.current_stage ===
                          'under_review' && (

                            <div className="rounded-xl border border-teal/20 bg-teal/5 px-4 py-3 mb-4 flex items-center gap-2 text-sm text-teal">

                              <Clock3
                                size={17}
                              />

                              Your completed
                              application is waiting
                              for admin review.

                            </div>
                          )}

                        {/* CLOSED */}
                        {application.current_stage ===
                          'closed' && (

                            <div className="rounded-xl border border-error/20 bg-error/5 px-4 py-3 mb-4 flex items-center gap-2 text-sm text-error">

                              <XCircle
                                size={17}
                              />

                              You closed this
                              application.

                            </div>
                          )}

                      </div>

                      {/* ACTIONS */}
                      <div className="lg:w-48 shrink-0 flex flex-col gap-2">

                        <button
                          onClick={() =>
                            continueApplication(
                              application
                            )
                          }
                          className="btn-primary w-full"
                        >
                          {canContinue
                            ? 'Continue application'
                            : 'View application'}
                        </button>

                        <button
                          onClick={() =>
                            navigate(
                              `/status?applicationId=${application.id}`
                            )
                          }
                          className="btn-secondary w-full inline-flex items-center justify-center gap-2"
                        >
                          <WalletCards size={16} />

                          Application details
                        </button>

                      </div>

                    </div>

                    {/* TIMELINE */}
                    {canContinue && (
                      <div className="mt-5 pt-5 border-t border-border">
                        <StageTimeline
                          currentStage={
                            application.current_stage
                          }
                        />
                      </div>
                    )}

                  </div>
                );
              }
            )}

          </div>
        )}

        {/* QUICK ACTIONS */}
        <div className="card mt-6 max-w-sm">

          <h3 className="text-sm font-semibold text-muted uppercase tracking-wide mb-4">
            Quick actions
          </h3>

          <button
            onClick={() =>
              navigate('/apply/loan-terms')
            }
            className="flex items-center gap-3 rounded-xl border border-border bg-white p-4 text-left hover:border-navy-slate transition-colors w-full"
          >
            <span className="text-teal">
              <Calculator size={18} />
            </span>

            <span className="text-sm font-medium text-ink">
              EMI Calculator
            </span>
          </button>

        </div>

      </main>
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

      <p className="font-medium text-ink capitalize">
        {value}
      </p>
    </div>
  );
}