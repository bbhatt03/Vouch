'use client';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { sendMessageAction } from '@/app/actions/connections';
import { Icon } from './ui/Icon';

type Msg = { id: string; sender_id: string; body: string; created_at: string };

export function ChatPanel({ connectionId, userId, initial }: { connectionId: string; userId: string; initial: Msg[] }) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const listRef = useRef<HTMLUListElement>(null);

  // Keep the newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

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
    <section className="card flex flex-col overflow-hidden">
      <ul ref={listRef} className="flex max-h-[60vh] min-h-[16rem] flex-col gap-1.5 overflow-y-auto p-4 sm:p-5" aria-label="Messages">
        {messages.length === 0 && (
          <li className="m-auto flex flex-col items-center gap-2 py-8 text-center text-subhead text-label-2">
            <Icon name="bubble" size={28} className="text-label-3" />
            Say hello — this chat is just between the two of you.
          </li>
        )}
        <AnimatePresence initial={false}>
          {messages.map((m) => {
            const mine = m.sender_id === userId;
            return (
              <motion.li
                key={m.id}
                layout="position"
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                data-testid="chat-message"
                className={`max-w-[80%] rounded-[1.25rem] px-3.5 py-2 text-callout break-words whitespace-pre-wrap ${
                  mine ? 'origin-bottom-right self-end rounded-br-md bg-accent-fill text-white' : 'origin-bottom-left self-start rounded-bl-md bg-fill text-label'
                }`}
              >
                {m.body}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
      <form onSubmit={send} className="flex flex-col gap-2 border-t border-separator bg-surface-2 p-3">
        <label htmlFor="chat-message-input" className="sr-only">
          Message
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="chat-message-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            rows={2}
            placeholder="Write a message"
            className="input min-h-0 flex-1 resize-none rounded-[1.25rem] py-2"
          />
          <button type="submit" disabled={pending || text.trim().length === 0} className="btn btn-primary btn-sm">
            <Icon name="send" size={16} />
            Send
          </button>
        </div>
        {error && (
          <p role="alert" className="px-1 text-footnote text-error">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
