import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CheckCircle2, XCircle } from 'lucide-react';
import api from '../lib/api';
import { maskAccountNumber, maskPAN } from '../lib/validation';
import Navbar from '../components/Navbar';

const inr = (n) => (n || n === 0 ? `₹${Number(n).toLocaleString('en-IN')}` : '—');

const RESULT_COPY = {
  eligible: { label: 'Eligible', tone: 'text-success' },
  partially_eligible: { label: 'Partially eligible', tone: 'text-warning' },
  not_eligible: { label: 'Not eligible', tone: 'text-error' },
};

export default function AdminApplicationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [selfieUrl, setSelfieUrl] = useState(null);
  const [idDocUrl, setIdDocUrl] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await api.get(`/admin/applications/${id}`);
    setData(data);

    setSelfieUrl(
      data.selfieSignedUrl ||
        null
    );

    setIdDocUrl(
      data.idDocumentSignedUrl ||
        null
    );
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function approveSelfie() {
    setBusy(true);
    try {
      await api.post(`/admin/selfies/${data.selfie.id}/approve`);
      toast.success('Selfie approved — application marked approved');
      await load();
    } catch {
      toast.error('Could not approve selfie');
    } finally {
      setBusy(false);
    }
  }

  async function markDisbursed() {
    setBusy(true);
    try {
      await api.post(`/admin/applications/${data.application.id}/disburse`);
      toast.success('Application marked as disbursed');
      await load();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Could not mark application as disbursed');
    } finally {
      setBusy(false);
    }
  }

  async function rejectSelfie() {
    const reason = window.prompt('Optional: reason for rejection (this will be shown to the customer)');
    setBusy(true);
    try {
      await api.post(`/admin/selfies/${data.selfie.id}/reject`, { reason: reason || undefined });
      toast.success('Selfie rejected — application marked rejected');
      await load();
    } catch {
      toast.error('Could not reject selfie');
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-ivory">
        <Navbar />
        <p className="text-center text-muted mt-20">Loading application…</p>
      </div>
    );
  }

  const { application, kyc, eligibility, loanTerms, bankAccount, declaration, selfie } = data;

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />
      <main className="max-w-4xl mx-auto px-6 pt-10 pb-24">
        <button onClick={() => navigate('/admin')} className="text-sm text-navy-deep font-medium mb-4">
          ← All applications
        </button>

        <div className="flex items-start justify-between mb-8">
          <div>
            <h1 className="text-2xl mb-1">{application.profiles?.full_name || 'Applicant'}</h1>
            <p className="text-sm text-muted">
              {application.application_code} · {application.profiles?.email} · {application.profiles?.phone}
            </p>
          </div>
          <span className="px-3 py-1.5 rounded-full text-xs font-medium capitalize bg-navy/[0.06] text-navy">
            {application.current_stage.replace('_', ' ')}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-5">
          <Section title="Login & verification">
            <Row label="Email verified" value={data.authVerification?.emailVerified ? 'Yes' : 'No'} />
            <Row label="Phone verified" value={application.profiles?.phone_verified ? 'Yes' : 'No'} />
          </Section>

          <Section title="KYC">
            {kyc ? (
              <>
                <Row label="Full name" value={kyc.full_name} />
                <Row label="Date of birth" value={kyc.date_of_birth} />
                <Row label="Gender" value={kyc.gender} />
                <Row label="Address" value={kyc.address} />
                <Row label={kyc.id_type} value={kyc.id_type === 'PAN' ? maskPAN(kyc.id_number) : maskAccountNumber(kyc.id_number)} />
                {idDocUrl && (
                  <a href={idDocUrl} target="_blank" rel="noreferrer" className="text-sm text-navy-deep font-medium">
                    View uploaded document →
                  </a>
                )}
              </>
            ) : (
              <Empty />
            )}
          </Section>

          <Section title="Eligibility">
            {eligibility ? (
              <>
                <Row
                  label="Result"
                  value={<span className={RESULT_COPY[eligibility.result]?.tone}>{RESULT_COPY[eligibility.result]?.label}</span>}
                />
                <Row label="Monthly income" value={inr(eligibility.monthly_income)} />
                <Row label="Requested amount" value={inr(eligibility.requested_amount)} />
                <Row label="Credit score" value={eligibility.credit_score} />
                <Row label="DTI ratio" value={`${eligibility.debt_to_income_ratio}%`} />
                <Row label="Max eligible" value={inr(eligibility.max_eligible_amount)} />
              </>
            ) : (
              <Empty />
            )}
          </Section>

          <Section title="Loan terms">
            {loanTerms ? (
              <>
                <Row label="Loan amount" value={inr(loanTerms.loan_amount)} />
                <Row label="Tenure" value={`${loanTerms.tenure_months} months`} />
                <Row label="EMI" value={inr(loanTerms.emi)} />
                <Row label="Total interest" value={inr(loanTerms.total_interest)} />
                <Row label="Total charges" value={inr(loanTerms.total_charges)} />
                <Row label="Total repayment" value={inr(loanTerms.total_repayment)} />
                <Row label="Net disbursement" value={inr(loanTerms.net_disbursement)} />
                <Row label="IRR" value={`${loanTerms.irr}%`} />
              </>
            ) : (
              <Empty />
            )}
          </Section>

          <Section title="Bank account">
            {bankAccount ? (
              <>
                <Row label="Holder name" value={bankAccount.account_holder_name} />
                <Row label="Account number" value={maskAccountNumber(bankAccount.account_number)} />
                <Row label="IFSC" value={bankAccount.ifsc_code} />
                <Row label="Bank" value={`${bankAccount.bank_name || '—'}, ${bankAccount.branch || ''}`} />
                <Row label="IFSC verified" value={bankAccount.ifsc_verified ? 'Yes' : 'No'} />
              </>
            ) : (
              <Empty />
            )}
          </Section>

          <Section title="Declaration">
            {declaration ? (
              <>
                <Row label="Accepted" value={declaration.accepted ? 'Yes' : 'No'} />
                <Row label="Accepted at" value={declaration.accepted_at ? new Date(declaration.accepted_at).toLocaleString('en-IN') : '—'} />
              </>
            ) : (
              <Empty />
            )}
          </Section>
        </div>

        <div className="card mt-5">
          <h3 className="text-sm font-semibold text-muted uppercase tracking-wide mb-4">Selfie / photo verification</h3>
          {selfie ? (
            <div className="flex flex-col sm:flex-row gap-5">
              {selfieUrl && (
                <img src={selfieUrl} alt="Applicant selfie" className="w-40 h-40 object-cover rounded-xl border border-border shrink-0" />
              )}
              <div className="flex-1 space-y-3">
                <Row label="Status" value={<span className="capitalize">{selfie.status}</span>} />
                {selfie.rejection_reason && <Row label="Rejection reason" value={selfie.rejection_reason} />}
                {selfie.status === 'pending' && (
                  <div className="flex gap-3 pt-2">
                    <button onClick={approveSelfie} disabled={busy} className="btn-primary flex items-center gap-2">
                      <CheckCircle2 size={16} /> Approve
                    </button>
                    <button onClick={rejectSelfie} disabled={busy} className="btn-secondary flex items-center gap-2 !text-error !border-error/30">
                      <XCircle size={16} /> Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <Empty />
          )}
        </div>

        {application.current_stage === 'approved' && (
          <div className="card mt-5 border-success/20 bg-success/5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-success">Application approved</p>
                <p className="text-sm text-muted mt-1">Everything is ready. Confirm disbursement to complete the demo workflow.</p>
              </div>
              <button onClick={markDisbursed} disabled={busy} className="btn-primary">{busy ? 'Updating…' : 'Confirm disbursement'}</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-wide mb-3">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-muted shrink-0">{label}</span>
      <span className="text-ink text-right">{value ?? '—'}</span>
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-muted">Not submitted yet.</p>;
}