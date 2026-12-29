import { zodResolver } from '@hookform/resolvers/zod';
import {
  Camera,
  CheckCircle2,
  Lock,
  Mail,
  Pencil,
  Phone,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import type { UserSettings } from '../../types/finance';
import { formatDate } from '../../utils/format';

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
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [dateFormat, setDateFormat] = useState<UserSettings['dateFormat']>(
    settings.dateFormat
  );
  const [prefSaved, setPrefSaved] = useState(false);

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
    });
    setIsEditing(false);
    showFeedback('success', 'Personal information updated successfully.');
    } catch (err) {
      showFeedback(
        'error',
        err instanceof Error ? err.message : 'Failed to update profile.'
      );
    }
  };

  const handleCancelEdit = () => {
    reset({
      profileName: settings.profileName,
      profileEmail: settings.profileEmail,
      mobileNumber: settings.mobileNumber ?? '',
      dateOfBirth: settings.dateOfBirth ?? '',
      gender: settings.gender ?? '',
    });
    setIsEditing(false);
  };

  const handleSavePreferences = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({ dateFormat });
    setPrefSaved(true);
    setTimeout(() => setPrefSaved(false), 2500);
  };

  const initials = settings.profileName
    .split(' ')
    .filter(Boolean)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Page Header */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#111111] tracking-tight">
          My Profile
        </h2>
        <p className="text-sm text-[#777777]">
          Manage your personal information and account preferences.
        </p>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-3 rounded-[10px] border text-sm flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-[#F2F7F3] border-[#1B4720]/20 text-[#1B4720]'
              : 'bg-[#FDF2F2] border-[#D14343]/20 text-[#D14343]'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{feedback.message}</span>
        </div>
      )}

      {/* A. Profile Overview */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="relative w-20 h-20 shrink-0">
              {settings.avatarUrl ? (
                <img
                  src={settings.avatarUrl}
                  alt={settings.profileName}
                  className="w-20 h-20 rounded-[14px] object-cover border border-[#E5E7E5]"
                />
              ) : (
                <div className="w-20 h-20 rounded-[14px] bg-[#1B4720] text-white text-2xl font-bold flex items-center justify-center">
                  {initials || 'HU'}
                </div>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-[8px] bg-white border border-[#E5E7E5] text-[#111111] hover:bg-[#F7F8F7] flex items-center justify-center shadow-sm"
                title="Upload profile picture"
                aria-label="Upload profile picture"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="hidden"
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-[#111111] truncate">
                  {settings.profileName}
                </h3>
                <Badge variant="income">Active</Badge>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#777777]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  {settings.profileEmail || 'No email added'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  {settings.mobileNumber || 'No mobile added'}
                </span>
              </div>
              {settings.avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="mt-2 inline-flex items-center gap-1 text-xs text-[#D14343] hover:underline"
                >
                  <Trash2 className="w-3 h-3" />
                  Remove photo
                </button>
              )}
            </div>
          </div>

          {!isEditing && (
            <Button
              variant="outline"
              onClick={() => setIsEditing(true)}
              className="self-start sm:self-center"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit Profile
            </Button>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* B. Personal Information */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-[#1B4720]" />
              <h3 className="text-base font-semibold text-[#111111]">
                Personal Information
              </h3>
            </div>
            {isEditing && isDirty && (
              <Badge variant="warning">Unsaved changes</Badge>
            )}
          </div>

          <form onSubmit={handleSubmit(onSaveProfile)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  Full Name <span className="text-[#D14343]">*</span>
                </label>
                <input
                  type="text"
                  disabled={!isEditing}
                  {...register('profileName')}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] disabled:bg-[#F7F8F7] disabled:text-[#333333] focus:outline-none focus:border-[#1B4720]"
                />
                {errors.profileName && (
                  <p className="mt-1 text-xs text-[#D14343]">
                    {errors.profileName.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled={!isEditing}
                  placeholder="name@example.com"
                  {...register('profileEmail')}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] disabled:bg-[#F7F8F7] disabled:text-[#333333] focus:outline-none focus:border-[#1B4720]"
                />
                {errors.profileEmail && (
                  <p className="mt-1 text-xs text-[#D14343]">
                    {errors.profileEmail.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  disabled={!isEditing}
                  placeholder="+91 98765 43210"
                  {...register('mobileNumber')}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] disabled:bg-[#F7F8F7] disabled:text-[#333333] focus:outline-none focus:border-[#1B4720]"
                />
                {errors.mobileNumber && (
                  <p className="mt-1 text-xs text-[#D14343]">
                    {errors.mobileNumber.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  Date of Birth <span className="text-[#A0A0A0]">(Optional)</span>
                </label>
                <input
                  type="date"
                  disabled={!isEditing}
                  {...register('dateOfBirth')}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] disabled:bg-[#F7F8F7] disabled:text-[#333333] focus:outline-none focus:border-[#1B4720]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#333333] mb-1.5">
                  Gender <span className="text-[#A0A0A0]">(Optional)</span>
                </label>
                <select
                  disabled={!isEditing}
                  {...register('gender')}
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] disabled:bg-[#F7F8F7] disabled:text-[#333333] focus:outline-none focus:border-[#1B4720]"
                >
                  <option value="">Prefer not to specify</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not_to_say">Prefer not to say</option>
                </select>
              </div>
            </div>

            {isEditing && (
              <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleCancelEdit}
                >
                  Cancel
                </Button>
                <Button type="submit">Save Changes</Button>
              </div>
            )}
          </form>
        </Card>

        {/* C. Account Information */}
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-4 h-4 text-[#1B4720]" />
            <h3 className="text-base font-semibold text-[#111111]">
              Account Information
            </h3>
          </div>

          <div className="space-y-3 text-sm">
            <div className="py-2 border-b border-[#EFEFEF] flex justify-between gap-2">
              <span className="text-[#777777]">Account Type</span>
              <span className="font-medium text-[#111111]">
                Local Workspace
              </span>
            </div>
            <div className="py-2 border-b border-[#EFEFEF] flex justify-between gap-2">
              <span className="text-[#777777]">Active Module</span>
              <Badge variant="income">Home Finance</Badge>
            </div>
            {settings.accountCreatedAt && (
              <div className="py-2 flex justify-between gap-2">
                <span className="text-[#777777]">Created On</span>
                <span className="font-medium text-[#111111]">
                  {formatDate(
                    settings.accountCreatedAt.slice(0, 10),
                    settings.dateFormat
                  )}
                </span>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* D. Preferences & E. Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-base font-semibold text-[#111111] mb-4">
            Preferences
          </h3>
          <form onSubmit={handleSavePreferences} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#333333] mb-1.5">
                Preferred Currency
              </label>
              <input
                type="text"
                value="Indian Rupee (₹)"
                disabled
                className="w-full h-10 px-3 text-sm bg-[#F7F8F7] text-[#777777] border border-[#E5E7E5] rounded-[10px]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#333333] mb-1.5">
                Date Format
              </label>
              <select
                value={dateFormat}
                onChange={(e) =>
                  setDateFormat(e.target.value as UserSettings['dateFormat'])
                }
                className="w-full h-10 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
              >
                <option value="dd MMM yyyy">27 Dec 2026</option>
                <option value="dd/MM/yyyy">27/12/2026</option>
                <option value="yyyy-MM-dd">2026-12-27</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#333333] mb-1.5">
                Theme Preference
              </label>
              <input
                type="text"
                value="Light (Finora Minimal)"
                disabled
                className="w-full h-10 px-3 text-sm bg-[#F7F8F7] text-[#777777] border border-[#E5E7E5] rounded-[10px]"
              />
            </div>

            <Button type="submit">
              {prefSaved ? 'Preferences Saved' : 'Save Preferences'}
            </Button>
          </form>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#1B4720]" />
              <h3 className="text-base font-semibold text-[#111111]">
                Security
              </h3>
            </div>
            <Badge variant="neutral">Local Mode</Badge>
          </div>

          <p className="text-xs text-[#777777] mb-4 leading-relaxed">
            Password management will be enabled once backend authentication
            (JWT) is connected. Your data is currently stored locally in your
            browser.
          </p>

          <div className="space-y-3 opacity-60 pointer-events-none">
            <div>
              <label className="block text-xs font-medium text-[#333333] mb-1">
                Current Password
              </label>
              <input
                type="password"
                disabled
                placeholder="••••••••"
                className="w-full h-10 px-3 text-sm bg-[#F7F8F7] border border-[#E5E7E5] rounded-[10px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#333333] mb-1">
                New Password
              </label>
              <input
                type="password"
                disabled
                placeholder="••••••••"
                className="w-full h-10 px-3 text-sm bg-[#F7F8F7] border border-[#E5E7E5] rounded-[10px]"
              />
            </div>
            <Button type="button" variant="outline" disabled>
              Change Password (Requires Backend)
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
