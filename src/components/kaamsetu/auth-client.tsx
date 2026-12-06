'use client';

import { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  Building2,
  CheckCircle2,
  HardHat,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

type SelectableRole = 'worker' | 'customer' | 'contractor';

export function AuthClient({ demoMode }: { demoMode: boolean }) {
  const t = useTranslations('auth');
  const searchParams = useSearchParams();
  const initialRoleParam = searchParams.get('role');
  const defaultRole: SelectableRole =
    initialRoleParam === 'customer' || initialRoleParam === 'contractor'
      ? initialRoleParam
      : 'worker';

  const [role, setRole] = useState<SelectableRole>(defaultRole);
  const [channel, setChannel] = useState<'phone' | 'email'>('phone');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Pune');
  const [dpdpConsent, setDpdpConsent] = useState(true);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(demoMode ? '123456' : '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          phone: channel === 'phone' ? phone : undefined,
          email: channel === 'email' ? email : undefined,
          dpdpConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Failed to send OTP');
        return;
      }
      setOtpSent(true);
      if (data.demoOtpHint) {
        setOtp(data.demoOtpHint);
      }
    } catch {
      setError('Network error while sending OTP.');
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel,
          phone: channel === 'phone' ? phone : undefined,
          email: channel === 'email' ? email : undefined,
          otp,
          role,
          fullName: fullName.trim(),
          city,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'OTP verification failed');
        return;
      }
      window.location.assign('/onboarding');
    } catch {
      setError('Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoSwitch(persona: 'worker' | 'customer' | 'contractor' | 'admin') {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/demo-switch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona }),
      });
      if (!res.ok) {
        setError('Unable to launch demo persona.');
        return;
      }
      window.location.assign('/onboarding');
    } finally {
      setLoading(false);
    }
  }

  const roles: Array<{
    id: SelectableRole;
    title: string;
    desc: string;
    Icon: typeof HardHat;
  }> = [
    { id: 'worker', title: t('roleWorker'), desc: t('roleWorkerDesc'), Icon: HardHat },
    { id: 'customer', title: t('roleCustomer'), desc: t('roleCustomerDesc'), Icon: User },
    {
      id: 'contractor',
      title: t('roleContractor'),
      desc: t('roleContractorDesc'),
      Icon: Building2,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 text-center">
        <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">{t('title')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t('subtitle')}</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* OTP / Email Auth Form */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>{t('selectRole')}</CardTitle>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {roles.map((r) => {
                const Icon = r.Icon;
                const active = role === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    disabled={otpSent}
                    onClick={() => setRole(r.id)}
                    className={cn(
                      'flex min-h-[82px] flex-col items-start rounded-xl border-2 p-3 text-left transition-all',
                      active
                        ? 'border-primary bg-saffron-50/80 text-secondary'
                        : 'border-border bg-card hover:bg-muted/50'
                    )}
                  >
                    <Icon
                      className={cn('h-5 w-5', active ? 'text-primary' : 'text-muted-foreground')}
                    />
                    <div className="mt-2 text-xs font-extrabold">{r.title}</div>
                    <div className="text-[11px] text-muted-foreground">{r.desc}</div>
                  </button>
                );
              })}
            </div>
          </CardHeader>

          <CardContent>
            {!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <Tabs
                  value={channel}
                  onValueChange={(v) => setChannel(v as 'phone' | 'email')}
                >
                  <TabsList className="w-full">
                    <TabsTrigger value="phone" className="gap-1.5">
                      <Phone className="h-4 w-4" />
                      {t('phoneTab')}
                    </TabsTrigger>
                    <TabsTrigger value="email" className="gap-1.5">
                      <Mail className="h-4 w-4" />
                      {t('emailTab')}
                    </TabsTrigger>
                  </TabsList>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="fullName">{t('fullNameLabel')}</Label>
                      <Input
                        id="fullName"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={t('fullNamePlaceholder')}
                        required
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="city">{t('cityLabel')}</Label>
                      <Input
                        id="city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Pune"
                        required
                      />
                    </div>
                  </div>

                  <TabsContent value="phone">
                    <div className="space-y-1.5">
                      <Label htmlFor="phone">{t('phoneLabel')}</Label>
                      <Input
                        id="phone"
                        type="tel"
                        inputMode="numeric"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={t('phonePlaceholder')}
                        required={channel === 'phone'}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="email">
                    <div className="space-y-1.5">
                      <Label htmlFor="email">{t('emailLabel')}</Label>
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={t('emailPlaceholder')}
                        required={channel === 'email'}
                      />
                    </div>
                  </TabsContent>
                </Tabs>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border bg-muted/40 p-3 text-xs leading-relaxed text-foreground">
                  <input
                    type="checkbox"
                    checked={dpdpConsent}
                    onChange={(e) => setDpdpConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-saffron-600"
                  />
                  <span>{t('dpdpConsent')}</span>
                </label>

                {error && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {error}
                  </p>
                )}

                <Button type="submit" size="lg" className="w-full" disabled={loading}>
                  {t('sendOtp')}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
                  {demoMode ? t('otpHint') : 'Enter the OTP sent to your phone or email.'}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="otp">{t('otpLabel')}</Label>
                  <Input
                    id="otp"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="123456"
                    className="text-center font-mono text-2xl tracking-[0.4em]"
                    required
                  />
                </div>

                {error && (
                  <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {error}
                  </p>
                )}

                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOtpSent(false)}
                    className="flex-1"
                  >
                    {t('changeNumber')}
                  </Button>
                  <Button type="submit" className="flex-[2]" disabled={loading}>
                    <CheckCircle2 className="h-4 w-4" />
                    {t('verifyOtp')}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        {/* 1-Click Demo Switcher */}
        <Card className="border-2 border-saffron-200 bg-saffron-50/40 lg:col-span-5">
          <CardHeader>
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-saffron-100 px-3 py-1 text-xs font-bold text-saffron-700">
              <Sparkles className="h-3.5 w-3.5" />
              Hackathon Fast Access
            </div>
            <CardTitle className="mt-2 text-secondary">{t('demoPersonasTitle')}</CardTitle>
            <CardDescription>{t('demoPersonasDesc')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <Button
              type="button"
              variant="default"
              className="w-full justify-between"
              disabled={loading}
              onClick={() => handleDemoSwitch('worker')}
            >
              <span>Worker: Ramesh Kamble (Electrician)</span>
              <span className="font-mono text-[11px] opacity-90">KS-MH-26-A7K2P9</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              className="w-full justify-between"
              disabled={loading}
              onClick={() => handleDemoSwitch('customer')}
            >
              <span>Customer: Ananya Deshmukh</span>
              <span className="text-[11px] opacity-80">Pune</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-between bg-card"
              disabled={loading}
              onClick={() => handleDemoSwitch('contractor')}
            >
              <span>Contractor: Mehta BuildCon</span>
              <span className="text-[11px] text-muted-foreground">Business</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-between bg-card"
              disabled={loading}
              onClick={() => handleDemoSwitch('admin')}
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                Admin / Verifier: Kartik
              </span>
              <span className="text-[11px] text-muted-foreground">Moderation</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
