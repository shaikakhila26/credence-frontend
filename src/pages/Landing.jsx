import { Link } from 'react-router-dom';
import { ShieldCheck, Clock, Sparkles } from 'lucide-react';
import Navbar from '../components/Navbar';

export default function Landing() {
  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />

      <main className="max-w-5xl mx-auto px-6 pt-20 pb-24">
        <div className="max-w-2xl">
          <p className="text-teal font-medium text-sm mb-3">CREDENCE</p>
          <h1 className="text-4xl sm:text-5xl font-display font-700 text-navy leading-tight mb-5">
            More than credit.
          </h1>
          <p className="text-lg text-muted mb-8 leading-relaxed">
            Support when life asks for a little more. Apply for a personal loan in a
            few clear steps — see exactly what you'll pay before you commit to anything.
          </p>
          <div className="flex gap-3">
            <Link to="/signup" className="btn-primary">
              Start your application
            </Link>
            <Link to="/login" className="btn-secondary">
              Log in
            </Link>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mt-20">
          <div className="card">
            <Clock className="text-teal mb-3" size={22} />
            <h3 className="text-base font-semibold text-navy mb-1">A few minutes a step</h3>
            <p className="text-sm text-muted">One decision per screen, so it never feels overwhelming.</p>
          </div>
          <div className="card">
            <Sparkles className="text-rose mb-3" size={22} />
            <h3 className="text-base font-semibold text-navy mb-1">Full transparency</h3>
            <p className="text-sm text-muted">See your EMI, charges, and net disbursement before you continue.</p>
          </div>
          <div className="card">
            <ShieldCheck className="text-navy-deep mb-3" size={22} />
            <h3 className="text-base font-semibold text-navy mb-1">Your data, protected</h3>
            <p className="text-sm text-muted">Sensitive details are masked and never shown in full unnecessarily.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
