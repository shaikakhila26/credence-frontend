import {
  useEffect,
  useMemo,
  useState,
} from 'react';

import {
  Link,
} from 'react-router-dom';

import toast from 'react-hot-toast';

import api from '../lib/api';

import Navbar from '../components/Navbar';

const inr = (n) =>
  n === null ||
  n === undefined ||
  n === ''
    ? '—'
    : `₹${Number(
        n
      ).toLocaleString(
        'en-IN',
        {
          maximumFractionDigits: 0,
        }
      )}`;

const STAGE_BADGE = {
  account:
    'bg-border text-muted',

  verification:
    'bg-border text-muted',

  kyc:
    'bg-warning/10 text-warning',

  eligibility:
    'bg-warning/10 text-warning',

  loan_terms:
    'bg-warning/10 text-warning',

  bank_account:
    'bg-warning/10 text-warning',

  declaration:
    'bg-warning/10 text-warning',

  selfie:
    'bg-warning/10 text-warning',

  under_review:
    'bg-teal/10 text-teal',

  approved:
    'bg-success/10 text-success',

  rejected:
    'bg-error/10 text-error',

  disbursed:
    'bg-success/10 text-success',

  closed:
    'bg-border text-muted',
};

const FILTERS = [
  'all',
  'kyc',
  'eligibility',
  'loan_terms',
  'bank_account',
  'declaration',
  'selfie',
  'under_review',
  'approved',
  'rejected',
  'disbursed',
  'closed',
];

export default function AdminDashboard() {
  const [
    applications,
    setApplications,
  ] = useState(null);

  const [
    error,
    setError,
  ] = useState(null);

  const [
    filter,
    setFilter,
  ] = useState('all');

  const [
    refreshing,
    setRefreshing,
  ] = useState(false);

  async function loadApplications() {
    try {
      setError(null);

      setRefreshing(true);

      const {
        data,
      } = await api.get(
        '/admin/applications'
      );

      setApplications(
        data.applications ||
          []
      );
    } catch (err) {
      console.error(
        'Admin applications:',
        err
      );

      const message =
        err.response?.data
          ?.error ||
        'Could not load applications';

      setError(message);

      toast.error(
        message
      );
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  const filtered =
    useMemo(
      () =>
        (
          applications ||
          []
        ).filter(
          (application) =>
            filter ===
              'all' ||
            application.current_stage ===
              filter
        ),
      [
        applications,
        filter,
      ]
    );

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <main className="max-w-6xl mx-auto px-6 pt-12 pb-24">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
          <div>
            <p className="text-xs text-teal font-semibold uppercase tracking-wide mb-2">
              Admin
            </p>

            <h1 className="text-2xl mb-1">
              Applications
            </h1>

            <p className="text-muted text-sm">
              Every started loan
              application, in one
              place.
            </p>
          </div>

          <button
            type="button"
            onClick={
              loadApplications
            }
            disabled={
              refreshing
            }
            className="btn-secondary"
          >
            {refreshing
              ? 'Refreshing…'
              : 'Refresh'}
          </button>
        </div>

        <div className="flex gap-2 mb-4 flex-wrap">
          {FILTERS.map(
            (stage) => (
              <button
                type="button"
                key={stage}
                onClick={() =>
                  setFilter(
                    stage
                  )
                }
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  filter === stage
                    ? 'bg-navy-deep text-white border-navy-deep'
                    : 'bg-white text-ink border-border hover:border-navy-slate'
                }`}
              >
                {stage ===
                'all'
                  ? 'All'
                  : stage.replaceAll(
                      '_',
                      ' '
                    )}
              </button>
            )
          )}
        </div>

        <div className="card overflow-x-auto">
          {error ? (
            <div className="py-8 text-center">
              <p className="text-error text-sm mb-3">
                {error}
              </p>

              <button
                type="button"
                onClick={
                  loadApplications
                }
                className="btn-secondary"
              >
                Try again
              </button>
            </div>
          ) : !applications ? (
            <p className="text-muted text-sm py-8 text-center">
              Loading applications…
            </p>
          ) : filtered.length ===
            0 ? (
            <p className="text-muted text-sm py-8 text-center">
              No applications
              match this filter.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted border-b border-border">
                  <th className="pb-3 font-medium">
                    Applicant
                  </th>

                  <th className="pb-3 font-medium">
                    Loan amount
                  </th>

                  <th className="pb-3 font-medium">
                    Tenure
                  </th>

                  <th className="pb-3 font-medium">
                    Stage
                  </th>

                  <th className="pb-3 font-medium">
                    Started
                  </th>

                  <th className="pb-3 font-medium">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody>
                {filtered.map(
                  (
                    application
                  ) => {
                    const loanTerms =
                      application.loan_terms;

                    const selfie =
                      application.selfie;

                    return (
                      <tr
                        key={
                          application.id
                        }
                        className="border-b border-border last:border-0"
                      >
                        <td className="py-3">
                          <p className="font-medium text-ink">
                            {application
                              .profiles
                              ?.full_name ||
                              '—'}
                          </p>

                          <p className="text-xs text-muted">
                            {application
                              .profiles
                              ?.email ||
                              '—'}
                          </p>

                          {application
                            .profiles
                            ?.phone && (
                            <p className="text-xs text-muted">
                              {
                                application
                                  .profiles
                                  .phone
                              }
                            </p>
                          )}
                        </td>

                        <td className="py-3">
                          {inr(
                            loanTerms?.loan_amount ||
                              application.requested_amount
                          )}
                        </td>

                        <td className="py-3">
                          {loanTerms
                            ?.tenure_months
                            ? `${loanTerms.tenure_months} mo`
                            : '—'}
                        </td>

                        <td className="py-3">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                                STAGE_BADGE[
                                  application
                                    .current_stage
                                ] ||
                                'bg-border text-muted'
                              }`}
                            >
                              {application.current_stage.replaceAll(
                                '_',
                                ' '
                              )}
                            </span>

                            {selfie
                              ?.rejection_reason && (
                              <span className="text-xs text-error">
                                Rejection
                                reason
                                available
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3 text-muted">
                          {application.created_at
                            ? new Date(
                                application.created_at
                              ).toLocaleDateString(
                                'en-IN'
                              )
                            : '—'}
                        </td>

                        <td className="py-3 text-right">
                          <Link
                            to={`/admin/applications/${application.id}`}
                            className="text-navy-deep font-medium"
                          >
                            View →
                          </Link>
                        </td>
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          )}
        </div>

        {applications && (
          <p className="text-xs text-muted mt-3">
            Showing{' '}
            {filtered.length}{' '}
            of{' '}
            {applications.length}{' '}
            applications.
          </p>
        )}
      </main>
    </div>
  );
}