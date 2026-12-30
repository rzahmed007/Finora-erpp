import { zodResolver } from '@hookform/resolvers/zod';
import {
  CheckCircle2,
  LogOut,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../hooks/useAuth';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import type { UserSettings } from '../../types/finance';

const profileSchema = z.object({
  profileName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(80, 'Full name is too long'),
  profileEmail: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      'Please enter a valid email address'
    ),
  mobileNumber: z
    .string()
    .trim()
    .refine(
      (val) => val === '' || /^[0-9+\-\s]{7,15}$/.test(val),
      'Please enter a valid mobile number'
    ),
  dateOfBirth: z.string().optional(),
  gender: z
    .enum(['', 'male', 'female', 'other', 'prefer_not_to_say'])
    .optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export const ProfilePage: React.FC = () => {
  const { settings, updateSettings, uploadAvatar } = useHomeFinance();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeTab, setActiveTab] = useState<'profile' | 'security'>('profile');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [dateFormat, setDateFormat] = useState<UserSettings['dateFormat']>(
    settings.dateFormat
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      profileName: settings.profileName,
      profileEmail: settings.profileEmail,
      mobileNumber: settings.mobileNumber ?? '',
      dateOfBirth: settings.dateOfBirth ?? '',
      gender: settings.gender ?? '',
    },
  });

  useEffect(() => {
    reset({
      profileName: settings.profileName,
      profileEmail: settings.profileEmail,
      mobileNumber: settings.mobileNumber ?? '',
      dateOfBirth: settings.dateOfBirth ?? '',
      gender: settings.gender ?? '',
    });
    setDateFormat(settings.dateFormat);
  }, [settings, reset]);

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showFeedback('error', 'Please select a valid image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showFeedback('error', 'Image size must be under 2 MB.');
      return;
    }
    try {
      await uploadAvatar(file);
      showFeedback('success', 'Profile picture updated.');
    } catch (err) {
      showFeedback(
        'error',
        err instanceof Error ? err.message : 'Failed to upload profile picture.'
      );
    }
    e.target.value = '';
  };

  const handleRemoveAvatar = async () => {
    try {
      await updateSettings({ avatarUrl: '' });
      showFeedback('success', 'Profile picture removed.');
    } catch (err) {
      showFeedback(
        'error',
        err instanceof Error ? err.message : 'Failed to remove profile picture.'
      );
    }
  };

  const onSaveProfile = async (data: ProfileFormValues) => {
    try {
      await updateSettings({
        profileName: data.profileName,
        profileEmail: data.profileEmail,
        mobileNumber: data.mobileNumber,
        dateOfBirth: data.dateOfBirth ?? '',
        gender: data.gender ?? '',
        dateFormat,
      });
      showFeedback('success', 'Account details saved.');
    } catch (err) {
      showFeedback(
        'error',
        err instanceof Error ? err.message : 'Failed to update profile.'
      );
    }
  };

  const initials = settings.profileName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const hasChanges = isDirty || dateFormat !== settings.dateFormat;

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      {/* Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#252323] tracking-tight">
          Account
        </h2>
        <p className="text-sm text-[#666666] mt-0.5">
          Edit your personal and workspace details
        </p>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-2.5 rounded-lg border text-sm flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#F5F5F5] border-[#252323]/20 text-[#252323]'
              : 'bg-[#FDF2F2] border-[#C93B3B]/20 text-[#C93B3B]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Avatar Row */}
      <div className="flex items-center gap-5">
        {settings.avatarUrl ? (
          <img
            src={settings.avatarUrl}
            alt={settings.profileName}
            className="w-16 h-16 rounded-full object-cover border border-[#EBEBEB] shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-[#252323] text-white text-lg font-semibold flex items-center justify-center shrink-0">
            {initials || 'HU'}
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#252323] bg-[#F5F5F5] hover:bg-[#EBEBEB] rounded-lg transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload image
            </button>
            {settings.avatarUrl && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#666666] hover:text-[#C93B3B] bg-[#F5F5F5] hover:bg-[#FDF2F2] rounded-lg transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              className="hidden"
            />
          </div>
          <p className="text-xs text-[#888888]">
            We support PNGs, JPEGs and GIFs under 2MB
          </p>
        </div>
      </div>

      {/* Underline Tabs */}
      <div className="border-b border-[#EBEBEB] flex items-center gap-6">
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`pb-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'profile'
              ? 'border-[#252323] text-[#252323]'
              : 'border-transparent text-[#888888] hover:text-[#252323]'
          }`}
        >
          Profile
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`pb-2.5 text-sm font-medium border-b-2 transition-colors ${
            activeTab === 'security'
              ? 'border-[#252323] text-[#252323]'
              : 'border-transparent text-[#888888] hover:text-[#252323]'
          }`}
        >
          Security
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'profile' ? (
        <form onSubmit={handleSubmit(onSaveProfile)} className="divide-y divide-[#EBEBEB]">
          {/* Name */}
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-5">
              <label className="block text-sm font-medium text-[#252323]">
                Name
              </label>
              <p className="text-xs text-[#888888] mt-0.5">
                Your full display name
              </p>
            </div>
            <div className="sm:col-span-7">
              <input
                type="text"
                {...register('profileName')}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
              />
              {errors.profileName && (
                <p className="mt-1 text-xs text-[#C93B3B]">
                  {errors.profileName.message}
                </p>
              )}
            </div>
          </div>

          {/* Email */}
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-5">
              <label className="block text-sm font-medium text-[#252323]">
                Email address
              </label>
              <p className="text-xs text-[#888888] mt-0.5">
                Used to sign into the account
              </p>
            </div>
            <div className="sm:col-span-7">
              <input
                type="email"
                placeholder="name@example.com"
                {...register('profileEmail')}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
              />
              {errors.profileEmail && (
                <p className="mt-1 text-xs text-[#C93B3B]">
                  {errors.profileEmail.message}
                </p>
              )}
            </div>
          </div>

          {/* Mobile */}
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-5">
              <label className="block text-sm font-medium text-[#252323]">
                Mobile number
              </label>
              <p className="text-xs text-[#888888] mt-0.5">
                Primary contact number
              </p>
            </div>
            <div className="sm:col-span-7">
              <input
                type="tel"
                placeholder="+91 98765 43210"
                {...register('mobileNumber')}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
              />
              {errors.mobileNumber && (
                <p className="mt-1 text-xs text-[#C93B3B]">
                  {errors.mobileNumber.message}
                </p>
              )}
            </div>
          </div>

          {/* Date of Birth & Gender */}
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-5">
              <label className="block text-sm font-medium text-[#252323]">
                Personal details
              </label>
              <p className="text-xs text-[#888888] mt-0.5">
                Date of birth and gender (optional)
              </p>
            </div>
            <div className="sm:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="date"
                {...register('dateOfBirth')}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
              />
              <select
                {...register('gender')}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
              >
                <option value="">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          {/* Date Format */}
          <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
            <div className="sm:col-span-5">
              <label className="block text-sm font-medium text-[#252323]">
                Date format
              </label>
              <p className="text-xs text-[#888888] mt-0.5">
                Default date display format
              </p>
            </div>
            <div className="sm:col-span-7">
              <select
                value={dateFormat}
                onChange={(e) =>
                  setDateFormat(e.target.value as UserSettings['dateFormat'])
                }
                className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
              >
                <option value="DD MMM YYYY">30 Dec 2026 (DD MMM YYYY)</option>
                <option value="DD/MM/YYYY">30/12/2026 (DD/MM/YYYY)</option>
                <option value="YYYY-MM-DD">2026-12-30 (YYYY-MM-DD)</option>
              </select>
            </div>
          </div>

          {/* Save Row */}
          {hasChanges && (
            <div className="pt-5 flex items-center justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  reset();
                  setDateFormat(settings.dateFormat);
                }}
              >
                Cancel
              </Button>
              <Button type="submit">Save changes</Button>
            </div>
          )}
        </form>
      ) : (
        <div className="divide-y divide-[#EBEBEB]">
          {/* Password */}
          <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#252323]">Password</p>
              <p className="text-xs text-[#888888] mt-0.5">
                Prompt to reset your account password
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/forgot-password')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#252323] bg-[#F5F5F5] hover:bg-[#EBEBEB] rounded-lg transition-colors self-start sm:self-center"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset password
            </button>
          </div>

          {/* Log out */}
          <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-[#252323]">Log out</p>
              <p className="text-xs text-[#888888] mt-0.5">
                Log out of your active session on this device
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login', { replace: true });
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#252323] bg-[#F5F5F5] hover:bg-[#EBEBEB] rounded-lg transition-colors self-start sm:self-center"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
