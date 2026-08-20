import {
  ArrowLeft,
} from 'lucide-react';

import {
  useNavigate,
} from 'react-router-dom';

import toast from 'react-hot-toast';

import api from '../lib/api';

import CloseApplicationButton from './CloseApplicationButton';

const ROUTE_STAGE = {
  '/apply/kyc':
    'kyc',

  '/apply/eligibility':
    'eligibility',

  '/apply/loan-terms':
    'loan_terms',

  '/apply/bank-account':
    'bank_account',

  '/apply/declaration':
    'declaration',

  '/apply/selfie':
    'selfie',
};

export default function ApplicationStepNav({
  applicationId,
  previousRoute,
  persistBack = false,
  onClosed,
}) {
  const navigate =
    useNavigate();

  async function handleBack() {
    /*
     * If there is no application yet, Back is
     * purely a frontend navigation.
     */
    if (
      !applicationId ||
      !persistBack
    ) {
      navigate(
        previousRoute ||
          '/dashboard'
      );

      return;
    }

    const targetStage =
      ROUTE_STAGE[
        previousRoute
      ];

    try {
      /*
       * Tell the backend exactly which previous stage
       * the customer is returning to.
       *
       * The backend still validates that this is only
       * one step backwards.
       */
      await api.post(
        `/applications/${applicationId}/back`,
        {
          targetStage,
        }
      );

      navigate(
        previousRoute
      );
    } catch (error) {
      const message =
        error.response?.data
          ?.error ||
        'Could not go back to the previous step';

      /*
       * If the application is already persisted at
       * the target stage (stale tab / refresh / old
       * application state), navigating is safe because
       * the customer is already at that logical step.
       */
      if (
        error.response?.status ===
          400 &&
        message ===
          'There is no previous application step.'
      ) {
        navigate(
          previousRoute
        );

        return;
      }

      toast.error(
        message
      );
    }
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
      <button
        type="button"
        onClick={
          handleBack
        }
        className="inline-flex items-center gap-2 text-sm font-medium text-navy-deep hover:underline w-fit"
      >
        <ArrowLeft
          size={16}
        />

        Back
      </button>

      {applicationId && (
        <div className="sm:w-48">
          <CloseApplicationButton
            applicationId={
              applicationId
            }
            onClosed={
              onClosed
            }
            compact
          />
        </div>
      )}
    </div>
  );
}
