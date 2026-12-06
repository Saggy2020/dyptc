'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, MessageCircle, Smartphone } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import type { NotificationSeed } from '@/types/domain';

export function NotificationsClient({
  initialNotifications,
}: {
  initialNotifications: NotificationSeed[];
}) {
  const [notifications, setNotifications] = useState(initialNotifications);
  const [webPushPref, setWebPushPref] = useState(true);
  const [smsPref, setSmsPref] = useState(false);
  const [waPref, setWaPref] = useState(true);

  async function markRead(id?: string, markAll = false) {
    const res = await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, markAll }),
    });
    if (res.ok) {
      const data = await res.json();
      setNotifications(data.notifications);
    }
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-secondary sm:text-3xl">
            Notifications Centre
          </h1>
          <p className="text-sm text-muted-foreground">
            {unreadCount} unread alert(s) across jobs, enquiries, and messages.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={unreadCount === 0}
          onClick={() => markRead(undefined, true)}
        >
          <CheckCheck className="h-4 w-4" />
          Mark All Read
        </Button>
      </div>

      {/* Delivery Channels (Stubbed SMS/WhatsApp + Web Push) */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Alert Channels</CardTitle>
          <CardDescription>
            In Demo Mode, SMS & WhatsApp alerts are simulated stubs; in-app notifications update
            live.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <label
            htmlFor="pref-webpush"
            className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs font-bold"
          >
            <span className="inline-flex items-center gap-1.5">
              <Bell className="h-4 w-4 text-primary" />
              Web Push Alerts
            </span>
            <Switch id="pref-webpush" checked={webPushPref} onCheckedChange={setWebPushPref} />
          </label>
          <label
            htmlFor="pref-sms"
            className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs font-bold"
          >
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="h-4 w-4 text-navy-700" />
              SMS Job Alerts (Stub)
            </span>
            <Switch id="pref-sms" checked={smsPref} onCheckedChange={setSmsPref} />
          </label>
          <label
            htmlFor="pref-whatsapp"
            className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs font-bold"
          >
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle className="h-4 w-4 text-emerald-700" />
              WhatsApp Updates (Stub)
            </span>
            <Switch id="pref-whatsapp" checked={waPref} onCheckedChange={setWaPref} />
          </label>
        </CardContent>
      </Card>

      {/* Notifications List */}
      <div className="space-y-3">
        {notifications.length === 0 ? (
          <Card className="py-10 text-center">
            <CardContent>
              <p className="text-sm font-semibold text-muted-foreground">
                No notifications yet.
              </p>
            </CardContent>
          </Card>
        ) : (
          notifications.map((n) => (
            <Card
              key={n.id}
              className={n.is_read ? 'opacity-80' : 'border-2 border-primary/40 bg-saffron-50/30'}
            >
              <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-5">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={n.is_read ? 'outline' : 'saffron'}>
                      {n.type.replace('_', ' ')}
                    </Badge>
                    {!n.is_read && <span className="h-2 w-2 rounded-full bg-primary" />}
                    <span className="text-xs text-muted-foreground">
                      {new Date(n.created_at).toLocaleString()}
                    </span>
                  </div>
                  <h2 className="font-bold text-secondary">{n.title}</h2>
                  <p className="text-sm text-muted-foreground">{n.body}</p>
                </div>

                <div className="flex items-center gap-2">
                  {n.action_url && (
                    <Button asChild size="sm" variant="secondary">
                      <Link href={n.action_url}>Open</Link>
                    </Button>
                  )}
                  {!n.is_read && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => markRead(n.id)}>
                      Mark read
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
