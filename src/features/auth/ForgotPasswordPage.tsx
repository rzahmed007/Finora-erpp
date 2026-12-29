import { ArrowLeft, CheckCircle2, Lock, Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../hooks/useAuth';

export const ForgotPasswordPage: React.FC = () => {
  const { resetPasswordForEmail, updatePassword } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isResetMode =
    searchParams.get('mode') === 'reset' ||
    window.location.hash.includes('type=recovery');

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [passwordUpdated, setPasswordUpdated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await resetPasswordForEmail(email.trim());
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to send password reset email.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setIsSubmitting(true);
    try {
      await updatePassword(newPassword);
      setPasswordUpdated(true);
      setTimeout(() => navigate('/login', { replace: true }), 1500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update password.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F7] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <div className="w-11 h-11 rounded-[12px] bg-[#1B4720] text-white font-bold text-lg flex items-center justify-center shadow-sm">
            F
          </div>
          <h1 className="mt-3 text-2xl font-bold text-[#111111] tracking-tight">
            {isResetMode ? 'Set New Password' : 'Reset Password'}
          </h1>
          <p className="mt-1 text-sm text-[#777777] text-center">
            {isResetMode
              ? 'Enter your new password below'
              : 'We will send a password reset link to your email'}
          </p>
        </div>

        <Card padding="lg">
          {error && (
            <div className="mb-4 p-3 rounded-[10px] bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {isResetMode ? (
            passwordUpdated ? (
              <div className="text-center space-y-4">
                <div className="w-12 h-12 rounded-[12px] bg-[#F2F7F3] text-[#1B4720] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-[#111111]">
                    Password Updated
                  </h2>
                  <p className="mt-1 text-xs text-[#777777]">
                    Your password has been updated. Redirecting to sign in...
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleUpdatePassword} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#333333] mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full h-10 pl-9 pr-3 text-sm rounded-[10px] border border-[#E5E7EB] bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4720]/20 focus:border-[#1B4720]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#333333] mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full h-10 pl-9 pr-3 text-sm rounded-[10px] border border-[#E5E7EB] bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4720]/20 focus:border-[#1B4720]"
                    />
                  </div>
                </div>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full"
                >
                  {isSubmitting ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            )
          ) : submitted ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-[12px] bg-[#F2F7F3] text-[#1B4720] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#111111]">
                  Reset Link Sent
                </h2>
                <p className="mt-1 text-xs text-[#777777] leading-relaxed">
                  If an account exists for{' '}
                  <strong className="text-[#111111]">{email}</strong>, a
                  password reset link has been sent to your inbox.
                </p>
              </div>
              <Link to="/login" className="block">
                <Button variant="outline" className="w-full">
                  Back to Sign In
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 pl-9 pr-3 text-sm rounded-[10px] border border-[#E5E7EB] bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4720]/20 focus:border-[#1B4720]"
                  />
                </div>
              </div>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full"
              >
                {isSubmitting ? 'Sending...' : 'Send Reset Link'}
              </Button>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777777] hover:text-[#111111]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </Link>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
