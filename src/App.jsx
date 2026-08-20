import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Signup from './pages/Signup';
import AuthCallback from './pages/AuthCallback';
import CompleteProfile from './pages/CompleteProfile';
import VerifyEmail from './pages/VerifyEmail';
import VerifyPhone from './pages/VerifyPhone';
import Dashboard from './pages/Dashboard';
import KYC from './pages/KYC';
import Eligibility from './pages/Eligibility';
import LoanTerms from './pages/LoanTerms';
import BankAccount from './pages/BankAccount';
import Declaration from './pages/Declaration';
import Selfie from './pages/Selfie';
import Status from './pages/Status';
import AdminDashboard from './pages/AdminDashboard';
import AdminApplicationDetail from './pages/AdminApplicationDetail';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              fontFamily: '"DM Sans", sans-serif',
              borderRadius: '12px',
            },
          }}
        />
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/complete-profile" element={<ProtectedRoute><CompleteProfile /></ProtectedRoute>} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/verify" element={<ProtectedRoute><VerifyPhone /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

          {/* Customer application flow */}
          <Route path="/apply/kyc" element={<ProtectedRoute><KYC /></ProtectedRoute>} />
          <Route path="/apply/eligibility" element={<ProtectedRoute><Eligibility /></ProtectedRoute>} />
          <Route path="/apply/loan-terms" element={<ProtectedRoute><LoanTerms /></ProtectedRoute>} />
          <Route path="/apply/bank-account" element={<ProtectedRoute><BankAccount /></ProtectedRoute>} />
          <Route path="/apply/declaration" element={<ProtectedRoute><Declaration /></ProtectedRoute>} />
          <Route path="/apply/selfie" element={<ProtectedRoute><Selfie /></ProtectedRoute>} />
          <Route path="/status" element={<ProtectedRoute><Status /></ProtectedRoute>} />

          {/* Admin */}
          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/applications/:id" element={<ProtectedRoute adminOnly><AdminApplicationDetail /></ProtectedRoute>} />

          <Route path="*" element={<Landing />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
