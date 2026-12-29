import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useAuth } from '../../hooks/useAuth';

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters'),
    email: z.string().trim().email('Please enter a valid email address'),
    mobileNumber: z.string().trim().optional(),
    password: z
      .string()
      .min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: 'You must accept the Terms & Conditions',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      mobileNumber: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);

  const onSubmit = async (data: RegisterFormValues) => {
    setAuthError(null);
    setConfirmationMessage(null);
    try {
      const result = await registerUser({
        fullName: data.fullName,
        email: data.email,
        mobileNumber: data.mobileNumber,
        password: data.password,
      });
      if (result.requiresEmailConfirmation) {
        setConfirmationMessage(
          'Account created! Please check your email inbox and click the confirmation link before signing in.'
        );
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

  return (
    <div className="min-h-screen bg-[#F7F8F7] flex flex-col justify-center items-center p-4 py-8">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <div className="w-11 h-11 rounded-[12px] bg-[#1B4720] text-white font-bold text-lg flex items-center justify-center shadow-sm">
            F
          </div>
          <h1 className="mt-3 text-2xl font-bold text-[#111111] tracking-tight">
            Create your FINORA account
          </h1>
          <p className="mt-1 text-sm text-[#777777]">
            Start managing Home & Personal finances independently
          </p>
        </div>

        <Card padding="lg">
          {authError && (
            <div className="mb-4 px-3.5 py-2.5 rounded-[10px] bg-[#FDF2F2] border border-[#D14343]/20 text-xs text-[#D14343]">
              {authError}
            </div>
          )}

          {confirmationMessage && (
            <div className="mb-4 p-3 rounded-[10px] bg-[#F2F7F3] border border-[#1B4720]/20 text-xs text-[#1B4720]">
              {confirmationMessage}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#333333] mb-1.5">
                Full Name <span className="text-[#D14343]">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Ahmed Raza"
                  {...register('fullName')}
                  className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-xs text-[#D14343]">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#333333] mb-1.5">
                Email Address <span className="text-[#D14343]">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  placeholder="you@example.com"
                  {...register('email')}
                  className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-xs text-[#D14343]">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#333333] mb-1.5">
                Mobile Number <span className="text-[#A0A0A0]">(Optional)</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  {...register('mobileNumber')}
                  className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#333333] mb-1.5">
                Password <span className="text-[#D14343]">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Minimum 6 characters"
                  {...register('password')}
                  className="w-full h-10 pl-9 pr-10 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#111111]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#D14343]">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#333333] mb-1.5">
                Confirm Password <span className="text-[#D14343]">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Re-enter password"
                  {...register('confirmPassword')}
                  className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
                />
              </div>
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-[#D14343]">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <div>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  {...register('acceptTerms')}
                  className="mt-0.5 w-4 h-4 rounded border-[#E5E7E5] text-[#1B4720] focus:ring-[#1B4720]"
                />
                <span className="text-xs text-[#333333]">
                  I agree to the FINORA Terms & Conditions and local-first
                  prototype storage policy.
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="mt-1 text-xs text-[#D14343]">
                  {errors.acceptTerms.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={isSubmitting}
            >
              Create Account
            </Button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#EFEFEF] text-center">
            <p className="text-xs text-[#777777]">
              Already have an account?{' '}
              <Link
                to="/login"
                className="font-semibold text-[#1B4720] hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};
