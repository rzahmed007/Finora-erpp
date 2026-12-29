import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, KeyRound, Lock, Phone, User } from 'lucide-react';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../hooks/useAuth';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters'),
    mobileNumber: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(6, 'Please confirm your password'),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: 'You must accept the terms to continue',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerUser, verifyPhoneOtp } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingPhone, setPendingPhone] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      mobileNumber: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    setAuthError(null);
    const fullPhone = `+91${data.mobileNumber}`;
    try {
      const result = await registerUser({
        fullName: data.fullName,
        mobileNumber: fullPhone,
        password: data.password,
      });
      if (result.requiresPhoneConfirmation) {
        setPendingPhone(fullPhone);
        return;
      }
      navigate('/modules', { replace: true });
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Registration failed. Please try again.'
      );
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPhone || !otpCode.trim()) return;
    setAuthError(null);
    setVerifyingOtp(true);
    try {
      await verifyPhoneOtp(pendingPhone, otpCode.trim());
      navigate('/modules', { replace: true });
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'OTP verification failed.'
      );
    } finally {
      setVerifyingOtp(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8F7] flex flex-col justify-center items-center p-4 py-8">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <div className="w-11 h-11 rounded-[12px] bg-[#1B4720] text-white font-bold text-lg flex items-center justify-center shadow-sm">
            F
          </div>
          <h1 className="mt-3 text-2xl font-bold text-[#111111] tracking-tight">
            {pendingPhone ? 'Verify Mobile Number' : 'Create FINORA Account'}
          </h1>
          <p className="mt-1 text-sm text-[#777777] text-center">
            {pendingPhone
              ? `Enter the 6-digit OTP sent to ${pendingPhone}`
              : 'Register with your mobile number to get started'}
          </p>
        </div>

        <Card padding="lg">
          {authError && (
            <div className="mb-4 p-3 rounded-[10px] bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          {pendingPhone ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  OTP Code
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full h-10 pl-9 pr-3 text-sm rounded-[10px] border border-[#E5E7EB] bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4720]/20 focus:border-[#1B4720]"
                  />
                </div>
              </div>
              <Button
                type="submit"
                disabled={verifyingOtp}
                className="w-full"
              >
                {verifyingOtp ? 'Verifying...' : 'Verify & Continue'}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Ahmed Raza"
                    {...register('fullName')}
                    className="w-full h-10 pl-9 pr-3 text-sm rounded-[10px] border border-[#E5E7EB] bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4720]/20 focus:border-[#1B4720]"
                  />
                </div>
                {errors.fullName && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.fullName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  Mobile Number
                </label>
                <div className="relative flex items-center">
                  <Phone className="w-4 h-4 text-[#777777] absolute left-3" />
                  <span className="absolute left-9 text-sm font-medium text-[#556173] select-none">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="9876543210"
                    {...register('mobileNumber')}
                    className="w-full h-10 pl-[4.25rem] pr-3 text-sm rounded-[10px] border border-[#E5E7EB] bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4720]/20 focus:border-[#1B4720]"
                  />
                </div>
                {errors.mobileNumber && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.mobileNumber.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 6 characters"
                    {...register('password')}
                    className="w-full h-10 pl-9 pr-10 text-sm rounded-[10px] border border-[#E5E7EB] bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4720]/20 focus:border-[#1B4720]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#111111]"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Repeat your password"
                    {...register('confirmPassword')}
                    className="w-full h-10 pl-9 pr-3 text-sm rounded-[10px] border border-[#E5E7EB] bg-white focus:outline-none focus:ring-2 focus:ring-[#1B4720]/20 focus:border-[#1B4720]"
                  />
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <div>
                <label className="flex items-start gap-2 text-xs text-[#555555] cursor-pointer">
                  <input
                    type="checkbox"
                    {...register('acceptTerms')}
                    className="mt-0.5 rounded border-[#D1D5DB] text-[#1B4720] focus:ring-[#1B4720]"
                  />
                  <span>
                    I agree to FINORA&apos;s Terms of Service and Privacy Policy
                  </span>
                </label>
                {errors.acceptTerms && (
                  <p className="mt-1 text-xs text-red-600">
                    {errors.acceptTerms.message}
                  </p>
                )}
              </div>

              <Button type="submit" disabled={isSubmitting} className="w-full">
                {isSubmitting ? 'Creating account...' : 'Create Account'}
              </Button>
            </form>
          )}

          <p className="mt-5 text-center text-xs text-[#777777]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-[#1B4720] hover:underline"
            >
              Sign In
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
};
