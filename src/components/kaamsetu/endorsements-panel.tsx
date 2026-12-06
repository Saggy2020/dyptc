'use client';

import { useState } from 'react';
import { Award, Share2, ThumbsUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { EndorsementSeed } from '@/types/domain';

interface EndorsementsPanelProps {
  workerProfileId: string;
  workerName: string;
  workerIdCode: string;
  initialEndorsements: EndorsementSeed[];
  canEndorseAsPeer: boolean;
}

export function EndorsementsPanel({
  workerProfileId,
  workerName,
  workerIdCode,
  initialEndorsements,
  canEndorseAsPeer,
}: EndorsementsPanelProps) {
  const [endorsements, setEndorsements] = useState(initialEndorsements);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleEndorse(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/endorsements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toWorkerProfileId: workerProfileId,
          skillNote: note,
          relationship: 'site_teammate',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error ?? 'Could not add endorsement');
        return;
      }
      setEndorsements([data.endorsement, ...endorsements]);
      setNote('');
      setMsg('Peer vouch recorded!');
    } finally {
      setBusy(false);
    }
  }

  function handleInvitePeerWhatsApp() {
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    const text = `Join KAAM-SETU to create your free Digital Worker ID & Work Portfolio like ${workerName} (${workerIdCode})! ${url}/auth?role=worker`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 pb-3">
        <CardTitle className="flex items-center gap-2 text-base text-secondary">
          <ThumbsUp className="h-4 w-4 text-primary" />
          Peer Worker Endorsements ({endorsements.length})
        </CardTitle>
        <Button type="button" size="sm" variant="outline" onClick={handleInvitePeerWhatsApp}>
          <Share2 className="h-3.5 w-3.5" />
          Invite Co-Worker
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {endorsements.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No peer endorsements yet. Co-workers on shared sites can vouch for each other&apos;s
            skills.
          </p>
        ) : (
          endorsements.map((end) => (
            <div key={end.id} className="rounded-xl border bg-muted/30 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-secondary">
                  {end.from_worker_name} ({end.from_worker_occupation})
                </span>
                <Badge variant="outline">
                  <Award className="h-3 w-3 text-saffron-600" />
                  Peer Vouch
                </Badge>
              </div>
              <p className="mt-1 text-foreground">{end.skill_note}</p>
            </div>
          ))
        )}

        {canEndorseAsPeer && (
          <form onSubmit={handleEndorse} className="flex gap-2 border-t pt-3">
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={`Vouch for ${workerName}'s craftsmanship...`}
            />
            <Button type="submit" size="sm" disabled={busy}>
              Vouch
            </Button>
          </form>
        )}
        {msg && <p className="text-xs font-semibold text-saffron-700">{msg}</p>}
      </CardContent>
    </Card>
  );
}
