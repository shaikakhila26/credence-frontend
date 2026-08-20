import {
  useEffect,
  useState,
} from 'react';

import {
  useNavigate,
} from 'react-router-dom';

import toast from 'react-hot-toast';

import {
  supabase,
} from '../lib/supabaseClient';

import api from '../lib/api';

import {
  isValidPAN,
  isValidAadhaar,
} from '../lib/validation';

import Navbar from '../components/Navbar';

import InfoCard from '../components/InfoCard';

import ApplicationStepNav from '../components/ApplicationStepNav';

import { useAuth } from '../context/AuthContext';

export default function KYC() {
  const { user } = useAuth();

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
    saving,
    setSaving,
  ] = useState(false);

  const [
    verification,
    setVerification,
  ] = useState(null);

  const [
    form,
    setForm,
  ] = useState({
    fullName: '',
    dob: '',
    gender: '',
    address: '',
    idType: 'PAN',
    idNumber: '',
  });

  const [
    idFile,
    setIdFile,
  ] = useState(null);

  useEffect(() => {
    let cancelled = false;

    api
      .get(
        '/applications/me'
      )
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

          setApplicationId(
            application.id
          );

          /*
           * When the customer comes back from Eligibility,
           * load the existing KYC record so they can edit it.
           */
          if (
            application.kyc
          ) {
            setForm({
              fullName:
                application.kyc
                  .full_name ||
                '',

              dob:
                application.kyc
                  .date_of_birth ||
                '',

              gender:
                application.kyc
                  .gender ||
                '',

              address:
                application.kyc
                  .address ||
                '',

              idType:
                application.kyc
                  .id_type ||
                'PAN',

              idNumber:
                application.kyc
                  .id_number ||
                '',
            });
          }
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
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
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
      'idNumber' ||
      field ===
      'idType'
    ) {
      setVerification(
        null
      );
    }
  }

  async function handleSubmit(
    event
  ) {
    event.preventDefault();

    const normalizedId =
      form.idNumber
        .trim()
        .toUpperCase();

    const locallyValid =
      form.idType ===
      'PAN'
        ? isValidPAN(
            normalizedId
          )
        : isValidAadhaar(
            normalizedId
          );

    if (!locallyValid) {
      toast.error(
        `That doesn't look like a valid ${form.idType} number.`
      );

      return;
    }

    setSaving(true);

    try {
      let idDocumentUrl =
        null;

      if (idFile) {
        if (
          idFile.size >
          8 * 1024 * 1024
        ) {
          throw new Error(
            'Please keep the ID document under 8 MB'
          );
        }

        const safeName =
          idFile.name.replace(
            /[^a-zA-Z0-9._-]/g,
            '_'
          );

        const path =
          `${user.id}/${applicationId}/${Date.now()}-${safeName}`;

        const {
          error:
            uploadError,
        } =
          await supabase.storage
            .from(
              'kyc-documents'
            )
            .upload(
              path,
              idFile,
              {
                contentType:
                  idFile.type,

                upsert:
                  false,
              }
            );

        if (
          uploadError
        ) {
          throw uploadError;
        }

        idDocumentUrl =
          path;
      }

      /*
       * Backend performs the simulated PAN/Aadhaar
       * verification and saves/updates the KYC record.
       */
      const {
        data,
      } =
        await api.post(
          '/kyc/save',
          {
            applicationId,

            fullName:
              form.fullName,

            dob:
              form.dob,

            gender:
              form.gender,

            address:
              form.address,

            idType:
              form.idType,

            idNumber:
              normalizedId,

            idDocumentUrl,
          }
        );

      setVerification(
        data.verification
      );

      toast.success(
        data.verification
          ?.message ||
          'KYC verified and saved'
      );

      navigate(
        '/apply/eligibility'
      );
    } catch (error) {
      const message =
        error.response?.data
          ?.error ||
        error.message ||
        'Could not save KYC details';

      setVerification(
        error.response?.data
          ?.verification ||
          null
      );

      toast.error(
        message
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
          Loading your application…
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
          previousRoute="/dashboard"
          persistBack={false}
        />

        <p className="text-xs text-teal font-semibold uppercase tracking-wide mb-2">
          KYC
        </p>

        <h1 className="text-2xl mb-1">
          A few details to help us understand you
        </h1>

        <p className="text-muted text-sm mb-6">
          Standard KYC — takes about two minutes.
          You can come back and edit these details later.
        </p>

        <InfoCard title="Why we ask for this">
          We need to verify your identity before
          checking your loan eligibility. Government
          systems are not contacted in this demo;
          PAN/Aadhaar verification is simulated.
        </InfoCard>

        {verification && (
          <div
            className={`rounded-xl border px-4 py-3 mt-5 text-sm ${
              verification.verified
                ? 'border-success/20 bg-success/5 text-success'
                : 'border-error/20 bg-error/5 text-error'
            }`}
          >
            {verification.message}
          </div>
        )}

        <form
          onSubmit={
            handleSubmit
          }
          className="card space-y-4 mt-5"
        >
          <Field label="Full name">
            <input
              className="input-field"
              required
              value={
                form.fullName
              }
              onChange={(e) =>
                update(
                  'fullName',
                  e.target.value
                )
              }
            />
          </Field>

          <Field label="Date of birth">
            <input
              type="date"
              className="input-field"
              required
              value={
                form.dob
              }
              onChange={(e) =>
                update(
                  'dob',
                  e.target.value
                )
              }
            />
          </Field>

          <Field label="Gender">
            <select
              className="input-field"
              required
              value={
                form.gender
              }
              onChange={(e) =>
                update(
                  'gender',
                  e.target.value
                )
              }
            >
              <option value="">
                Select
              </option>

              <option>
                Female
              </option>

              <option>
                Male
              </option>

              <option>
                Non-binary
              </option>

              <option>
                Prefer not to say
              </option>
            </select>
          </Field>

          <Field label="Current address">
            <textarea
              className="input-field"
              rows={3}
              required
              value={
                form.address
              }
              onChange={(e) =>
                update(
                  'address',
                  e.target.value
                )
              }
            />
          </Field>

          <Field label="ID type">
            <select
              className="input-field"
              value={
                form.idType
              }
              onChange={(e) =>
                update(
                  'idType',
                  e.target.value
                )
              }
            >
              <option value="PAN">
                PAN
              </option>

              <option value="AADHAAR">
                Aadhaar
              </option>
            </select>
          </Field>

          <Field
            label={`${form.idType} number`}
          >
            <input
              className="input-field uppercase"
              required
              placeholder={
                form.idType ===
                'PAN'
                  ? 'ABCDE1234F'
                  : '12-digit number'
              }
              value={
                form.idNumber
              }
              onChange={(e) =>
                update(
                  'idNumber',
                  e.target.value
                )
              }
            />

            <p className="text-xs text-muted mt-1">
              Demo PAN failure case:
              <span className="font-medium">
                {' '}
                AAAAA0000A
              </span>
            </p>
          </Field>

          <Field label="Upload ID document (optional)">
            <input
              type="file"
              accept="image/*,.pdf"
              className="text-sm text-muted"
              onChange={(e) =>
                setIdFile(
                  e.target.files?.[0] ||
                    null
                )
              }
            />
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
              ? 'Verifying & saving…'
              : 'Verify KYC & continue'}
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
