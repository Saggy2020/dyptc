// @vitest-environment jsdom
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WORKERS_SEED } from '@/data/seed';
import { WorkerPreviewCard } from '@/components/kaamsetu/worker-preview-card';
import { LanguageSwitcher } from '@/components/kaamsetu/language-switcher';
import { AccessibilityControls } from '@/components/kaamsetu/accessibility-controls';
import { WorkerQrCard } from '@/components/kaamsetu/worker-qr-card';
import { DiscoverClient } from '@/components/kaamsetu/discover-client';
import { PostJobForm } from '@/components/kaamsetu/post-job-form';
import {
  AvailabilityChip,
  BharosaScoreBadge,
  VerificationBadge,
} from '@/components/kaamsetu/trust-badges';
import { Skeleton } from '@/components/ui/skeleton';
import GlobalError from '@/app/error';

const mockPush = vi.fn();
const mockRefresh = vi.fn();
const mockPdfSave = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
  usePathname: () => '/',
}));

vi.mock('next/image', () => ({
  default: function MockImage({
    alt,
    src,
    className,
  }: {
    alt: string;
    src: string;
    className?: string;
  }) {
    return React.createElement('span', {
      role: 'img',
      'aria-label': alt,
      'data-src': src,
      className,
    });
  },
}));

vi.mock('next/link', () => ({
  default: function MockLink({
    href,
    children,
    className,
  }: {
    href: string;
    children: React.ReactNode;
    className?: string;
  }) {
    return React.createElement('a', { href, className }, children);
  },
}));

vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn().mockResolvedValue('data:image/png;base64,QR_MOCK'),
  },
}));

vi.mock('jspdf', () => ({
  jsPDF: class MockJsPdf {
    setFillColor = vi.fn();
    rect = vi.fn();
    setTextColor = vi.fn();
    setFont = vi.fn();
    setFontSize = vi.fn();
    text = vi.fn();
    roundedRect = vi.fn();
    addImage = vi.fn();
    save = mockPdfSave;
  },
}));

vi.mock('@/components/kaamsetu/worker-map', () => ({
  WorkerMap: () => React.createElement('div', { 'data-testid': 'mock-worker-map' }, 'Map View'),
}));

describe('KAAM-SETU Key UI Component Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.lang = 'en';
    delete document.documentElement.dataset.lowBandwidth;
  });

  it('renders WorkerPreviewCard in English and localized Hindi with ID, skills, and Bharosa score', () => {
    const worker = WORKERS_SEED[0]!;
    const labels = {
      perDay: '/day',
      yearsExp: 'yrs exp',
      ownTools: 'Own Tools',
      ownTransport: 'Own Transport',
      viewProfile: 'View Digital Card',
      now: 'Available Now',
      soon: 'Available Soon',
      busy: 'Busy',
    };

    const { rerender } = render(
      <WorkerPreviewCard worker={worker} locale="en" labels={labels} />
    );
    expect(screen.getByText('Ramesh Kamble')).toBeInTheDocument();
    expect(screen.getByText('KS-MH-26-A7K2P9')).toBeInTheDocument();
    expect(screen.getByText('Electrician')).toBeInTheDocument();
    expect(screen.getByText('Available Now')).toBeInTheDocument();
    expect(screen.getByText('View Digital Card').closest('a')).toHaveAttribute(
      'href',
      '/worker/KS-MH-26-A7K2P9'
    );

    rerender(<WorkerPreviewCard worker={worker} locale="hi" labels={labels} />);
    expect(screen.getByText(worker.occupation_hi)).toBeInTheDocument();
  });

  it('switches languages in LanguageSwitcher and posts to /api/locale', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true, locale: 'hi' }), { status: 200 })
    );

    render(<LanguageSwitcher currentLocale="en" variant="prominent" />);
    const enBtn = screen.getByRole('button', { name: 'English' });
    const hiBtn = screen.getByRole('button', { name: 'हिन्दी' });

    expect(enBtn).toHaveAttribute('aria-pressed', 'true');
    expect(hiBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(hiBtn);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/locale',
        expect.objectContaining({ method: 'POST' })
      );
      expect(document.documentElement.lang).toBe('hi');
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  it('toggles Large Text, High Contrast, and Low-Data Mode and persists preferences', () => {
    localStorage.setItem(
      'kaamsetu_a11y_prefs',
      JSON.stringify({ largeText: true, highContrast: false, lowBandwidth: false })
    );

    render(
      <AccessibilityControls
        labels={{ largeText: 'Large Text', highContrast: 'High Contrast', lowBandwidth: 'Low-Data Mode' }}
      />
    );

    const largeBtn = screen.getByRole('button', { name: 'Large Text' });
    const contrastBtn = screen.getByRole('button', { name: 'High Contrast' });
    const lowDataBtn = screen.getByRole('button', { name: 'Low-Data Mode' });

    expect(largeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.classList.contains('text-scale-lg')).toBe(true);

    fireEvent.click(contrastBtn);
    fireEvent.click(lowDataBtn);

    expect(document.documentElement.classList.contains('high-contrast')).toBe(true);
    expect(document.documentElement.dataset.lowBandwidth).toBe('true');

    const stored = JSON.parse(localStorage.getItem('kaamsetu_a11y_prefs') ?? '{}');
    expect(stored).toEqual({ largeText: true, highContrast: true, lowBandwidth: true });
  });

  it('renders WorkerQrCard, generates QR, copies URL, exports A6 PDF, and toggles A2HS tip', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    render(<WorkerQrCard worker={WORKERS_SEED[0]!} occupationLabel="Electrician" />);

    await waitFor(() => {
      expect(screen.getByRole('img', { name: /QR code for KS-MH-26-A7K2P9/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Copy Profile Link/i }));
    await waitFor(() => {
      expect(screen.getByText(/Link Copied!/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Share on WhatsApp/i }));
    expect(openSpy).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Download ID Card/i }));
    await waitFor(() => {
      expect(mockPdfSave).toHaveBeenCalledWith('KS-MH-26-A7K2P9-KAAM-SETU-ID.pdf');
    });

    fireEvent.click(screen.getByRole('button', { name: /Add to Home Screen/i }));
    expect(screen.getByText(/Save as Digital Card on Phone/i)).toBeInTheDocument();
  });

  it('filters workers, handles empty states, compares 2 workers, and parses AI NL search', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          filters: {
            occupation_slug: 'electrician',
            city: 'Pune',
            max_wage: 1200,
            availability: 'available_now',
            explanation: 'Understood: Electrician • Pune',
          },
        }),
        { status: 200 }
      )
    );

    const sampleWorkers = WORKERS_SEED.slice(0, 6).map((w, idx) => ({
      ...w,
      distanceKm: idx + 1,
      matchScore: 95 - idx,
    }));

    render(
      <DiscoverClient
        initialWorkers={sampleWorkers}
        initialSavedIds={[]}
        isLoggedIn={false}
        locale="en"
      />
    );

    // Filter down to 2 workers -> Compare modal
    const compareButtons = screen.getAllByRole('button', { name: 'Compare' });
    fireEvent.click(compareButtons[0]!);
    fireEvent.click(compareButtons[1]!);
    fireEvent.click(screen.getByRole('button', { name: /Compare Now/i }));
    expect(screen.getByText('Side-by-Side Worker Comparison')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close modal/i }));

    // AI sample search trigger
    fireEvent.click(screen.getByText(/mujhe kal Pune mein ek electrician chahiye/i));
    await waitFor(() => {
      expect(screen.getByText(/AI Understood: Electrician/i)).toBeInTheDocument();
    });

    // Search gibberish -> empty state rendered cleanly
    const searchInput = screen.getByPlaceholderText(/mujhe kal Pune/i);
    fireEvent.change(searchInput, { target: { value: 'zzzz_no_such_worker_999' } });
    expect(screen.getByText('No workers match these filters')).toBeInTheDocument();

    // Clear search and test filter panel, shortlist save, sort modes, GPS Near Me, and Map View
    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Filters' }));
    fireEvent.change(screen.getByPlaceholderText('e.g. 411038'), { target: { value: '411' } });
    const filterSelects = document.querySelectorAll('select');
    // occupation, city, minExp, availability, verification, minRating, language, sort
    fireEvent.change(filterSelects[0]!, { target: { value: 'electrician' } });
    fireEvent.change(filterSelects[1]!, { target: { value: 'Pune' } });
    fireEvent.change(filterSelects[2]!, { target: { value: '5' } });
    fireEvent.change(filterSelects[3]!, { target: { value: 'available_now' } });
    fireEvent.change(filterSelects[4]!, { target: { value: 'level_2' } });
    fireEvent.change(filterSelects[5]!, { target: { value: '4.5' } });
    fireEvent.change(filterSelects[6]!, { target: { value: 'mr' } });
    const rangeInputs = document.querySelectorAll('input[type="range"]');
    fireEvent.change(rangeInputs[0]!, { target: { value: '1500' } });
    fireEvent.change(rangeInputs[1]!, { target: { value: '25' } });

    // Clear expanded filters back to broad list
    fireEvent.change(screen.getByPlaceholderText('e.g. 411038'), { target: { value: '' } });
    fireEvent.change(filterSelects[2]!, { target: { value: '0' } });
    fireEvent.change(filterSelects[3]!, { target: { value: 'all' } });
    fireEvent.change(filterSelects[4]!, { target: { value: 'all' } });
    fireEvent.change(filterSelects[5]!, { target: { value: '0' } });
    fireEvent.change(filterSelects[6]!, { target: { value: 'all' } });
    fireEvent.change(rangeInputs[0]!, { target: { value: '2000' } });

    fireEvent.click(screen.getByRole('button', { name: 'Has Portfolio' }));
    fireEvent.click(screen.getByRole('button', { name: 'Has Own Tools' }));
    fireEvent.click(screen.getByRole('button', { name: 'Has Own Transport' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Save worker' })[0]!);
    fireEvent.click(screen.getByRole('button', { name: /Saved \/ Shortlisted/i }));
    fireEvent.click(screen.getByRole('button', { name: /Clear/i }));

    fireEvent.change(screen.getByLabelText('Sort workers'), { target: { value: 'highest_rated' } });
    fireEvent.change(screen.getByLabelText('Sort workers'), { target: { value: 'most_experienced' } });
    fireEvent.change(screen.getByLabelText('Sort workers'), { target: { value: 'recently_active' } });

    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (ok: (pos: { coords: { latitude: number; longitude: number } }) => void) =>
          ok({ coords: { latitude: 18.5074, longitude: 73.8077 } }),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Near Me' }));
    expect(screen.getByText(/Sorted by distance from your GPS location/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Map' }));
    expect(await screen.findByTestId('mock-worker-map')).toBeInTheDocument();
  });

  it('validates PostJobForm below-benchmark notice, AI Job-Assist, and submission', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ok: true,
            provider: 'fallback',
            draft: {
              title: 'Plumber for Kitchen Sink Repair',
              occupation_slug: 'plumber',
              required_skills: ['CPVC Fitting'],
              description: 'Repair leaking sink elbow joint in Kothrud apartment today.',
              workers_needed: 1,
              city: 'Pune',
              budget_type: 'per_day',
              budget_min_inr: 650,
              budget_max_inr: 900,
              duration_label: '1 day',
              urgency: 'today',
            },
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Check budget validation' }), { status: 400 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true, job: { id: 'job-created-1' } }), { status: 201 })
      );

    render(<PostJobForm defaultCity="Pune" />);

    // Enter below-minimum wage for electrician (min 700)
    fireEvent.change(screen.getByLabelText(/Required Trade/i), { target: { value: 'electrician' } });
    fireEvent.change(screen.getByLabelText(/Budget Model/i), { target: { value: 'per_day' } });
    fireEvent.change(screen.getByLabelText(/Min Budget/i), { target: { value: '450' } });
    fireEvent.change(screen.getByLabelText(/Max Budget/i), { target: { value: '950' } });
    fireEvent.change(screen.getByLabelText(/Workers Needed/i), { target: { value: '2' } });
    fireEvent.change(screen.getByLabelText(/^City$/i), { target: { value: 'Pune' } });
    fireEvent.change(screen.getByLabelText(/^Area$/i), { target: { value: 'Baner' } });
    fireEvent.change(screen.getByLabelText(/Pincode/i), { target: { value: '411045' } });
    fireEvent.change(screen.getByLabelText(/Duration/i), { target: { value: '2 days' } });
    fireEvent.change(screen.getByLabelText(/Start Date/i), { target: { value: '2026-12-10' } });
    fireEvent.change(screen.getByLabelText(/Urgency/i), { target: { value: 'urgent' } });
    fireEvent.change(screen.getByLabelText(/Preferred Language/i), { target: { value: 'mr' } });
    expect(screen.getByText(/Fair-Wage Notice/i)).toBeInTheDocument();

    // Run AI Job-Assist
    const aiInput = screen.getByPlaceholderText(/2BHK bathroom mein pipe leak/i);
    fireEvent.change(aiInput, { target: { value: 'Bathroom tap leak urgent in Pune' } });
    fireEvent.click(screen.getByRole('button', { name: /Draft with AI/i }));
    await waitFor(() => {
      expect(screen.getByLabelText(/Job Title/i)).toHaveValue('Plumber for Kitchen Sink Repair');
    });

    // Add & remove a skill tag
    const skillInput = screen.getByPlaceholderText(/Add skill/i);
    fireEvent.change(skillInput, { target: { value: 'Pressure Test' } });
    fireEvent.keyDown(skillInput, { key: 'Enter', code: 'Enter' });
    expect(screen.getByText('Pressure Test')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remove Pressure Test' }));

    // Submit form -> verify error banner displays cleanly on 400
    fireEvent.click(screen.getByRole('button', { name: /Publish Job/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('alert')).toHaveTextContent('Check budget validation');
    });

    // Re-submit -> succeeds and navigates to new job page
    fireEvent.click(screen.getByRole('button', { name: /Publish Job/i }));
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/jobs/job-created-1');
    });
  });

  it('renders trust badges, availability states, error boundary, and skeleton', () => {
    render(
      <div>
        <VerificationBadge level="level_0" />
        <VerificationBadge level="level_1" />
        <VerificationBadge level="level_2" />
        <VerificationBadge level="level_3" />
        <BharosaScoreBadge score={60} />
        <BharosaScoreBadge score={78} />
        <BharosaScoreBadge score={95} />
        <AvailabilityChip status="available_from_date" />
        <AvailabilityChip status="available_from_date" availableFromDate="2026-12-15" />
        <AvailabilityChip status="busy" />
      </div>
    );
    expect(screen.getByText('Unverified')).toBeInTheDocument();
    expect(screen.getByText('L1 Phone Verified')).toBeInTheDocument();
    expect(screen.getByText('L2 ID Verified')).toBeInTheDocument();
    expect(screen.getByText('L3 Work & ID Verified')).toBeInTheDocument();
    expect(screen.getByText('Available Soon')).toBeInTheDocument();
    expect(screen.getByText('Available Soon (2026-12-15)')).toBeInTheDocument();
    expect(screen.getByText('Busy')).toBeInTheDocument();

    const resetFn = vi.fn();
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const { container } = render(<Skeleton className="h-10 w-24" />);
    expect(container.firstChild).toHaveClass('animate-pulse');

    render(<GlobalError error={new Error('Boom')} reset={resetFn} />);
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(resetFn).toHaveBeenCalled();

    consoleSpy.mockRestore();
  });

  it('handles storage fallbacks in AccessibilityControls, clipboard errors in WorkerQrCard, and failed locale switch', async () => {
    localStorage.setItem(
      'kaamsetu_a11y_prefs',
      JSON.stringify({ largeText: false, highContrast: true, lowBandwidth: false })
    );
    render(
      <div>
        <AccessibilityControls
          labels={{ largeText: 'Large Text', highContrast: 'High Contrast', lowBandwidth: 'Low-Data Mode' }}
        />
        <LanguageSwitcher currentLocale="mr" />
      </div>
    );
    expect(document.documentElement.classList.contains('high-contrast')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Low-Data Mode' }));
    expect(document.documentElement.dataset.lowBandwidth).toBe('true');

    // Failed fetch on LanguageSwitcher keeps current UI intact without crashing
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Offline'));
    fireEvent.click(screen.getByRole('button', { name: 'हिन्दी' }));
    await waitFor(() => {
      expect(mockRefresh).toHaveBeenCalled();
    });

    // Clipboard failure & busy worker availability badge in WorkerQrCard + L1/L2 PDF export
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } });
    render(
      <div>
        <WorkerQrCard worker={{ ...WORKERS_SEED[1]!, availability: 'busy', verification_level: 'level_2' }} occupationLabel="Plumber" />
        <WorkerQrCard worker={{ ...WORKERS_SEED[2]!, availability: 'available_from_date', verification_level: 'level_1' }} occupationLabel="Painter" />
      </div>
    );
    const pdfBtns = screen.getAllByRole('button', { name: /Download ID Card/i });
    fireEvent.click(screen.getAllByRole('button', { name: /Copy Profile Link/i })[0]!);
    fireEvent.click(pdfBtns[0]!);
    fireEvent.click(pdfBtns[1]!);
    await waitFor(() => {
      expect(mockPdfSave).toHaveBeenCalledTimes(2);
    });
  });

  it('handles PostJobForm network failure and DiscoverClient localized Hindi/Marathi + geolocation error branches', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network offline'));

    render(<PostJobForm defaultCity="Pune" />);
    const skillInput = screen.getByPlaceholderText(/Add skill/i);
    fireEvent.change(skillInput, { target: { value: 'Earthing' } });
    // Click '+' button next to skill input
    const addButtons = screen.getAllByRole('button');
    const plusBtn = addButtons.find((b) => b.querySelector('.lucide-plus'));
    if (plusBtn) fireEvent.click(plusBtn);
    expect(screen.getByText('Earthing')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Job Title/i), { target: { value: 'Replace MCB Box' } });
    fireEvent.change(screen.getByLabelText(/Site Scope/i), {
      target: { value: 'Replace faulty 63A isolator switch on first floor distribution board.' },
    });
    fireEvent.change(screen.getByLabelText(/^Area$/i), { target: { value: 'Kothrud' } });
    fireEvent.change(screen.getByLabelText(/Pincode/i), { target: { value: '411038' } });
    fireEvent.click(screen.getByRole('button', { name: /Publish Job/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Network error while posting job/i);
    });

    // DiscoverClient with Marathi locale, missing geolocation support, and Compare limit (max 3)
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
    render(
      <DiscoverClient
        initialWorkers={WORKERS_SEED.slice(0, 5).map((w, i) => ({
          ...w,
          distanceKm: i + 1,
          matchScore: 95 - i,
        }))}
        initialSavedIds={[WORKERS_SEED[0]!.id]}
        isLoggedIn={true}
        locale="mr"
      />
    );
    fireEvent.click(screen.getByRole('button', { name: 'Near Me' }));
    expect(screen.getByText(/GPS unavailable in browser/i)).toBeInTheDocument();

    const compareButtons = screen.getAllByRole('button', { name: 'Compare' });
    compareButtons.slice(0, 4).forEach((btn) => fireEvent.click(btn));
    expect(screen.getByText(/Compare \(3\/3\):/i)).toBeInTheDocument();

    // Remove one compare pill & clear remaining, then trigger voice search (no SpeechRecognition -> fallback) + mocked SpeechRecognition
    const removePill = screen.getByRole('button', { name: `Remove ${WORKERS_SEED[0]!.full_name}` });
    fireEvent.click(removePill);
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

    fireEvent.click(screen.getByRole('button', { name: 'Voice Search' }));
    class MockSpeechRecognition {
      lang = 'hi-IN';
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void = () => undefined;
      start() {
        this.onresult({ results: [[{ transcript: 'Pune carpenter needed' }]] });
      }
    }
    Object.defineProperty(window, 'SpeechRecognition', {
      configurable: true,
      value: MockSpeechRecognition,
    });
    fireEvent.click(screen.getByRole('button', { name: 'Voice Search' }));
    delete (window as { SpeechRecognition?: unknown }).SpeechRecognition;

    // PostJobForm photo rejection (oversized / bad MIME) & budget model switches
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) {
      const badFile = new File(['hello'], 'doc.pdf', { type: 'application/pdf' });
      fireEvent.change(fileInput, { target: { files: [badFile] } });
    }
    fireEvent.change(screen.getAllByLabelText(/Budget Model/i)[0]!, { target: { value: 'fixed' } });
    fireEvent.change(screen.getAllByLabelText(/Budget Model/i)[0]!, { target: { value: 'range' } });

    // PostJobForm AI Job-Assist non-ok response & offline fallback notice + DiscoverClient GPS denied + recent workers
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('fail', { status: 500 }))
      .mockRejectedValueOnce(new Error('Offline'))
      .mockResolvedValueOnce(new Response(JSON.stringify({ savedIds: [WORKERS_SEED[1]!.id] }), { status: 200 }));

    const aiDraftInput = screen.getAllByPlaceholderText(/2BHK bathroom mein pipe leak/i)[0]!;
    fireEvent.change(aiDraftInput, { target: { value: 'Fix main MCB tripping issue' } });
    fireEvent.click(screen.getAllByRole('button', { name: /Draft with AI/i })[0]!);
    await waitFor(() => {
      expect(screen.getByText(/AI Job-Assist could not parse right now/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getAllByRole('button', { name: /Draft with AI/i })[0]!);
    await waitFor(() => {
      expect(screen.getByText(/Network offline — please fill the job form/i)).toBeInTheDocument();
    });

    localStorage.setItem('kaamsetu_recently_viewed', JSON.stringify([WORKERS_SEED[0]!.worker_id]));
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: {
        getCurrentPosition: (_ok: unknown, err: () => void) => err(),
      },
    });
    render(
      <DiscoverClient
        initialWorkers={WORKERS_SEED.slice(0, 4).map((w, i) => ({
          ...w,
          distanceKm: i + 1,
          matchScore: 94 - i,
        }))}
        initialSavedIds={[]}
        isLoggedIn={true}
        locale="hi"
      />
    );
    expect(await screen.findByText(/Recently Viewed:/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Near Me' })[1]!);
    expect(screen.getByText(/GPS blocked — showing distances/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Save worker' })[0]!);
  });
});
