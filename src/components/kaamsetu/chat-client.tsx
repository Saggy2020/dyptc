'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ImagePlus,
  MessageCircle,
  Mic,
  Phone,
  Send,
  Square,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { processAndCompressMedia } from '@/lib/client/media-utils';
import type { ChatMessageSeed } from '@/types/domain';

export interface ChatThreadItem {
  key: string;
  applicationId?: string;
  directRequestId?: string;
  title: string;
  peerName: string;
  peerPhone?: string;
  statusBadge: string;
}

interface ChatClientProps {
  threads: ChatThreadItem[];
  initialThreadKey: string | null;
  initialMessages: ChatMessageSeed[];
  currentUserId: string;
}

export function ChatClient({
  threads,
  initialThreadKey,
  initialMessages,
  currentUserId,
}: ChatClientProps) {
  const [selectedKey, setSelectedKey] = useState<string | null>(
    initialThreadKey ?? threads[0]?.key ?? null
  );
  const [messages, setMessages] = useState<ChatMessageSeed[]>(initialMessages);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const activeThread = threads.find((t) => t.key === selectedKey) ?? null;

  async function selectThread(thread: ChatThreadItem) {
    setSelectedKey(thread.key);
    const param = thread.applicationId
      ? `applicationId=${encodeURIComponent(thread.applicationId)}`
      : `directRequestId=${encodeURIComponent(thread.directRequestId ?? '')}`;
    const res = await fetch(`/api/messages?${param}`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data.messages);
    }
  }

  async function sendPayload(payload: {
    body?: string;
    attachmentUrl?: string;
    attachmentType?: 'image' | 'voice_note';
  }) {
    if (!activeThread) return;
    setSending(true);
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: activeThread.applicationId,
          directRequestId: activeThread.directRequestId,
          ...payload,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setMessages((prev) => [...prev, data.message]);
        setText('');
      }
    } finally {
      setSending(false);
    }
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processed = await processAndCompressMedia(file);
      if (processed.mediaKind === 'image') {
        await sendPayload({
          attachmentUrl: processed.dataUrl,
          attachmentType: 'image',
        });
      }
    } catch {
      setVoiceError('Could not attach image.');
    }
  }

  async function toggleVoiceNote() {
    setVoiceError(null);
    if (recording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          await sendPayload({
            attachmentUrl: String(reader.result),
            attachmentType: 'voice_note',
          });
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setVoiceError('Microphone access blocked — please type or attach a photo.');
    }
  }

  const cleanDigits = activeThread?.peerPhone?.replace(/\D/g, '').slice(-10);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
            Hiring Coordination & Chat
          </h1>
          <p className="text-sm text-muted-foreground">
            Coordinate site timings, share site photos, or send quick voice notes.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard">Back to Dashboard</Link>
        </Button>
      </div>

      {threads.length === 0 ? (
        <Card className="py-12 text-center">
          <CardContent>
            <p className="font-bold text-secondary">No active hiring chats yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Apply to a job or send a Direct Hire Enquiry to start messaging.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-12">
          {/* Thread List */}
          <Card className="md:col-span-4">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Conversations ({threads.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {threads.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => selectThread(t)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${
                    t.key === activeThread?.key
                      ? 'border-primary bg-saffron-50/80'
                      : 'bg-background hover:bg-muted'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-secondary">{t.peerName}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {t.statusBadge}
                    </Badge>
                  </div>
                  <div className="mt-1 truncate text-xs text-muted-foreground">{t.title}</div>
                </button>
              ))}
            </CardContent>
          </Card>

          {/* Active Thread Messages */}
          <Card className="flex flex-col md:col-span-8">
            {activeThread && (
              <>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b pb-3">
                  <div>
                    <CardTitle className="text-lg text-secondary">
                      {activeThread.peerName}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">{activeThread.title}</p>
                  </div>
                  {cleanDigits && (
                    <div className="flex gap-2">
                      <Button asChild size="sm" variant="outline">
                        <a href={`tel:+91${cleanDigits}`}>
                          <Phone className="h-3.5 w-3.5" />
                          Call
                        </a>
                      </Button>
                      <Button asChild size="sm" variant="success">
                        <a
                          href={`https://wa.me/91${cleanDigits}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          WhatsApp
                        </a>
                      </Button>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-4 pt-4">
                  <div className="max-h-[380px] space-y-3 overflow-y-auto pr-1">
                    {messages.length === 0 ? (
                      <p className="py-8 text-center text-xs text-muted-foreground">
                        Start the conversation with a message, site photo, or voice note.
                      </p>
                    ) : (
                      messages.map((m) => {
                        const mine = m.sender_user_id === currentUserId;
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-sm ${
                                mine
                                  ? 'bg-secondary text-secondary-foreground'
                                  : 'border bg-muted/60 text-foreground'
                              }`}
                            >
                              <div className="mb-0.5 text-[10px] font-bold opacity-75">
                                {m.sender_name}
                              </div>
                              {m.body && <p>{m.body}</p>}
                              {m.attachment_type === 'image' && m.attachment_url && (
                                <div className="relative mt-2 h-44 w-56 overflow-hidden rounded-xl border">
                                  <Image
                                    src={m.attachment_url}
                                    alt="Shared site attachment"
                                    fill
                                    unoptimized
                                    className="object-cover"
                                  />
                                </div>
                              )}
                              {m.attachment_type === 'voice_note' && m.attachment_url && (
                                <audio
                                  src={m.attachment_url}
                                  controls
                                  className="mt-2 h-9 max-w-[230px]"
                                >
                                  <track kind="captions" label="Voice message" />
                                </audio>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {voiceError && (
                    <p className="text-xs font-semibold text-amber-800">{voiceError}</p>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (text.trim()) sendPayload({ body: text });
                    }}
                    className="flex flex-wrap items-center gap-2 border-t pt-3"
                  >
                    <label className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border hover:bg-muted">
                      <ImagePlus className="h-5 w-5 text-secondary" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                    </label>

                    <Button
                      type="button"
                      variant={recording ? 'destructive' : 'outline'}
                      size="icon"
                      onClick={toggleVoiceNote}
                      title={recording ? 'Stop recording' : 'Record voice note'}
                      aria-label={recording ? 'Stop recording' : 'Record voice note'}
                    >
                      {recording ? <Square className="h-4 w-4" /> : <Mic className="h-5 w-5" />}
                    </Button>

                    <Input
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder="Type a message in English, Hindi, or Marathi..."
                      className="flex-1"
                    />

                    <Button type="submit" disabled={sending || !text.trim()}>
                      <Send className="h-4 w-4" />
                      Send
                    </Button>
                  </form>
                </CardContent>
              </>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
