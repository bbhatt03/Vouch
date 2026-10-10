'use client';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { sendMessageAction } from '@/app/actions/connections';

type Msg = { id: string; sender_id: string; body: string; created_at: string };

export function ChatPanel({ connectionId, userId, initial }: { connectionId: string; userId: string; initial: Msg[] }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const refresh = useCallback(async () => {
    const supabase = createBrowserSupabase();
    const { data } = await supabase
      .from('messages')
      .select('id,sender_id,body,created_at')
      .eq('connection_id', connectionId)
      .order('created_at', { ascending: true });
    if (data) setMessages(data);
  }, [connectionId]);

  useEffect(() => {
    const supabase = createBrowserSupabase();
    const channel = supabase
      .channel(`messages:${connectionId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `connection_id=eq.${connectionId}` },
        (payload) => {
          const m = payload.new as Msg;
          setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, m]));
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [connectionId]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const body = text;
    start(async () => {
      const r = await sendMessageAction(connectionId, body);
      if (!r.ok) {
        setError(r.error.message);
        return;
      }
      setError(null);
      setText('');
      await refresh();
    });
  };

  return (
    <section className="mt-6">
      <ul className="space-y-2" aria-label="Messages">
        {messages.map((m) => (
          <li
            key={m.id}
            data-testid="chat-message"
            className={`max-w-[80%] rounded border px-3 py-2 text-sm ${m.sender_id === userId ? 'ml-auto' : ''}`}
          >
            {m.body}
          </li>
        ))}
      </ul>
      <form onSubmit={send} className="mt-4 flex flex-col gap-2">
        <label htmlFor="chat-message-input" className="text-sm font-medium">
          Message
        </label>
        <textarea
          id="chat-message-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          rows={3}
          className="rounded border p-2"
        />
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={pending || text.trim().length === 0} className="self-end rounded-md bg-foreground px-4 py-2 text-background">
          Send
        </button>
      </form>
    </section>
  );
}
