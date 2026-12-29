import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-[#F7F8F7] flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6">
          <div className="w-11 h-11 rounded-[12px] bg-[#1B4720] text-white font-bold text-lg flex items-center justify-center shadow-sm">
            F
          </div>
          <h1 className="mt-3 text-2xl font-bold text-[#111111] tracking-tight">
            Reset Password
          </h1>
          <p className="mt-1 text-sm text-[#777777] text-center">
            Frontend demonstration • Backend email delivery not connected
          </p>
        </div>

        <Card padding="lg">
          {submitted ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-[12px] bg-[#F2F7F3] text-[#1B4720] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[#111111]">
                  Demo Request Recorded
                </h2>
                <p className="mt-1 text-xs text-[#777777] leading-relaxed">
                  No real email was sent because FINORA is currently running in
                  local frontend-only mode. Once the Node.js + Express backend
                  is connected, password reset links will be sent to{' '}
                  <strong className="text-[#111111]">{email}</strong>.
                </p>
              </div>
              <Link to="/login" className="block">
                <Button variant="outline" className="w-full">
                  Back to Sign In
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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
                    className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg">
                Continue
              </Button>

              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-medium text-[#777777] hover:text-[#111111] pt-1"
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
