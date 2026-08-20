import Navbar from '../components/Navbar';

// Placeholder — replaced in Phase 4 with the real KYC / Eligibility / Loan
// Terms / Bank / Declaration / Selfie screens, one decision per screen.
export default function ComingSoon({ title }) {
  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />
      <main className="max-w-md mx-auto px-6 pt-16 pb-24 text-center">
        <h1 className="text-2xl mb-2">{title}</h1>
        <p className="text-muted text-sm">This screen is being built in the next phase.</p>
      </main>
    </div>
  );
}
