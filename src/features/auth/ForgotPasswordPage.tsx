import { ArrowLeft, CheckCircle2, KeyRound, Lock, Phone } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../hooks/useAuth';

type RecoveryStep = 'phone' | 'otp' | 'password' | 'done';

export const ForgotPasswordPage: React.FC = () => {
  const { sendPasswordResetOtp, verifyPasswordResetOtp, updatePassword } =
    useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<RecoveryStep>('phone');
  const [mobileNumber, setMobileNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = mobileNumber.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      setError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await sendPasswordResetOtp(`+91${cleaned}`);
      setStep('otp');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to send OTP.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) return;
    setError(null);
    setIsSubmitting(true);
    try {
      await verifyPasswordResetOtp(
        `+91${mobileNumber.replace(/\D/g, '')}`,
        otp.trim()
      );
      setStep('password');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Invalid or expired OTP.'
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
      setStep('done');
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
    <div className="min-h-screen bg-white flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <div className="w-11 h-11 rounded-[12px] bg-[#252323] text-white font-bold text-lg flex items-center justify-center shadow-sm">
            F
          </div>
          <h1 className="mt-3 text-2xl font-bold text-[#252323] tracking-tight">
            Reset Password
          </h1>
          <p className="mt-1 text-sm text-[#666666] text-center">
            {step === 'phone' && 'Enter your registered mobile number to receive an OTP'}
            {step === 'otp' && `Enter the OTP sent to +91${mobileNumber}`}
            {step === 'password' && 'Set your new account password'}
            {step === 'done' && 'Your password has been updated'}
          </p>
        </div>

        <Card padding="lg">
          {error && (
            <div className="mb-4 p-3 rounded-[10px] bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {step === 'done' && (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-[12px] bg-[#F5F5F5] text-[#252323] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#252323]">
                  Password Updated
                </h2>
                <p className="mt-1 text-xs text-[#666666]">
                  Redirecting to sign in...
                </p>
              </div>
            </div>
          )}

          {step === 'phone' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#252323] mb-1.5">
                  Registered Mobile Number
                </label>
                <div className="relative flex items-center">
                  <Phone className="w-4 h-4 text-[#666666] absolute left-3" />
                  <span className="absolute left-9 text-sm font-medium text-[#556173] select-none">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="9876543210"
                    className="w-full h-10 pl-[4.25rem] pr-3 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-[#252323]/20 focus:border-[#252323]"
                  />
                </div>
              </div>
              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? 'Sending OTP...' : 'Send OTP'}
              </Button>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#666666] hover:text-[#252323]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </Link>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#252323] mb-1.5">
                  OTP Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full h-10 pl-9 pr-3 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-[#252323]/20 focus:border-[#252323]"
                  />
                </div>
              </div>
              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? 'Verifying...' : 'Verify OTP'}
              </Button>
            </form>
          )}

          {step === 'password' && (
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#252323] mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full h-10 pl-9 pr-3 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-[#252323]/20 focus:border-[#252323]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#252323] mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
                    className="w-full h-10 pl-9 pr-3 text-sm rounded-[10px] border border-[#EAEAEA] bg-white focus:outline-none focus:ring-2 focus:ring-[#252323]/20 focus:border-[#252323]"
                  />
                </div>
              </div>
              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
};
