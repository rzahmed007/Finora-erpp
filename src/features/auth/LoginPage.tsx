import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, Phone } from 'lucide-react';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../hooks/useAuth';

const loginSchema = z.object({
  mobileNumber: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberMe: z.boolean().optional(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      mobileNumber: '',
      password: '',
      rememberMe: true,
    },
  });

  const onSubmit = async (data: LoginFormValues) => {
    setAuthError(null);
    try {
      await login({
        mobileNumber: `+91${data.mobileNumber}`,
        password: data.password,
        rememberMe: data.rememberMe,
      });
      navigate('/modules', { replace: true });
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Unable to sign in. Please try again.'
      );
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
            FINORA
          </h1>
          <p className="mt-1 text-sm text-[#777777] text-center">
            Sign in with your mobile number to manage your finances
          </p>
        </div>

        <Card padding="lg">
          {authError && (
            <div className="mb-4 p-3 rounded-[10px] bg-red-50 border border-red-200 text-xs text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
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
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-[#333333]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#1B4720] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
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

            <label className="flex items-center gap-2 text-xs text-[#555555] cursor-pointer">
              <input
                type="checkbox"
                {...register('rememberMe')}
                className="rounded border-[#D1D5DB] text-[#1B4720] focus:ring-[#1B4720]"
              />
              Keep me signed in
            </label>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#777777]">
            Don&apos;t have an account?{' '}
            <Link
              to="/register"
              className="font-semibold text-[#1B4720] hover:underline"
            >
              Create Account
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
};
