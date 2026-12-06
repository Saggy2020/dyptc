'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function DpdpDeleteButton({ label }: { label: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    setBusy(true);
    try {
      const res = await fetch('/api/account/delete', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        setStatus(data.message);
        setTimeout(() => {
          router.push('/');
          router.refresh();
        }, 1200);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={busy}
        onClick={handleDelete}
      >
        <Trash2 className="h-4 w-4" />
        {label}
      </Button>
      {status && <p className="text-xs font-semibold text-emerald-700">{status}</p>}
    </div>
  );
}
