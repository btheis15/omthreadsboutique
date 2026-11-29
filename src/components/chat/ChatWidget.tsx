"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/lib/site";

type Msg = { id: number; from: "shopper" | "owner" | "system"; text: string; at?: string };

const K = { visitor: "omt_chat_visitor", conv: "omt_chat_conv", seen: "omt_chat_seen", invite: "omt_chat_invite", email: "omt_chat_email", name: "omt_chat_name" };
const SEVEN_DAYS = 7 * 24 * 3600 * 1000;
const DEFAULT_GREETING = "Hi! I'm Brian. Questions about a shawl, sizes or shipping? Ask me here.";

const read = (k: string) => {
  try {
    return localStorage.getItem(k) ?? "";
  } catch {
    return "";
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};
const uuid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 3) | 8).toString(16);
      });

async function api(path: string, body?: unknown) {
  try {
    const res = await fetch(path, {
      method: body === undefined ? "GET" : "POST",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.status === 503 || data.unavailable) return { ok: false, unavailable: true, data };
    return { ok: res.ok, unavailable: false, data };
  } catch {
    return { ok: false, unavailable: true, data: {} as Record<string, unknown> };
  }
}

const field =
  "w-full rounded-lg border border-line bg-white px-3 py-3 text-base text-ink placeholder:text-muted focus:border-ink focus:outline-none";

export function ChatWidget() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [convId, setConvId] = useState("");
  const [ownerOnline, setOwnerOnline] = useState(false);
  const [greeting, setGreeting] = useState(DEFAULT_GREETING);
  const [closed, setClosed] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [unread, setUnread] = useState(false);
  const [invitePath, setInvitePath] = useState("");
  const invite = invitePath === pathname;
  const [hasEmail, setHasEmail] = useState(false);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [emailDone, setEmailDone] = useState(false);

  const visitorRef = useRef("");
  const convRef = useRef("");
  const lastIdRef = useRef(0);
  const openRef = useRef(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  // Load saved ids once.
  useEffect(() => {
    let v = read(K.visitor);
    if (!v) {
      v = uuid();
      write(K.visitor, v);
    }
    visitorRef.current = v;
    convRef.current = read(K.conv);
    setConvId(convRef.current);
    setHasEmail(read(K.email) === "1");
    setName(read(K.name));
    setReady(true);
  }, []);

  const markSeen = useCallback(() => {
    write(K.seen, String(lastIdRef.current));
    setUnread(false);
  }, []);

  const addMessages = useCallback(
    (incoming: Msg[]) => {
      if (!incoming.length) return;
      setMsgs((cur) => {
        const known = new Set(cur.map((m) => m.id));
        const fresh = incoming.filter((m) => !known.has(m.id));
        return fresh.length ? [...cur, ...fresh].sort((a, b) => a.id - b.id) : cur;
      });
      lastIdRef.current = Math.max(lastIdRef.current, ...incoming.map((m) => m.id));
      if (openRef.current) markSeen();
      else if (incoming.some((m) => m.from !== "shopper" && m.id > Number(read(K.seen) || 0))) setUnread(true);
    },
    [markSeen],
  );

  const poll = useCallback(async () => {
    if (!convRef.current) return;
    const q = new URLSearchParams({ visitorId: visitorRef.current, conversationId: convRef.current, after: String(lastIdRef.current) });
    const r = await api(`/api/chat/poll?${q}`);
    if (r.unavailable) return setUnavailable(true);
    setUnavailable(false);
    if (!r.ok) {
      // The mini no longer knows this conversation: start fresh next time.
      if (typeof r.data.error === "string") {
        convRef.current = "";
        write(K.conv, "");
        setConvId("");
        setMsgs([]);
        lastIdRef.current = 0;
      }
      return;
    }
    addMessages(Array.isArray(r.data.messages) ? (r.data.messages as Msg[]) : []);
    if (typeof r.data.ownerOnline === "boolean") setOwnerOnline(r.data.ownerOnline);
    setClosed(Boolean(r.data.closed));
  }, [addMessages]);

  const loadStatus = useCallback(async () => {
    const r = await api("/api/chat/status");
    if (r.unavailable) return setUnavailable(true);
    setUnavailable(false);
    if (typeof r.data.ownerOnline === "boolean") setOwnerOnline(r.data.ownerOnline);
    if (typeof r.data.greeting === "string" && r.data.greeting) setGreeting(r.data.greeting.slice(0, 300));
  }, []);

  // Polling: 3 s while open, 20 s while closed with a conversation, never without one, never while the tab is hidden.
  useEffect(() => {
    if (!ready || !convId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const tick = async () => {
      if (stopped) return;
      if (!document.hidden) await poll();
      if (!stopped) timer = setTimeout(tick, openRef.current ? 3000 : 20000);
    };
    const onVis = () => {
      if (!document.hidden) {
        clearTimeout(timer);
        tick();
      }
    };
    tick();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [ready, convId, open, poll]);

  // Opening: refresh status, mark everything read, focus.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      markSeen();
      loadStatus();
      inputRef.current?.focus();
    }, 50);
    return () => clearTimeout(t);
  }, [open, loadStatus, markSeen]);

  // Escape closes; Tab stays inside the panel.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btnRef.current?.focus();
      } else if (e.key === "Tab" && panelRef.current) {
        const items = panelRef.current.querySelectorAll<HTMLElement>("button, input, textarea, a[href]");
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  // Gentle invite: product pages only, after 30 s, once per browser per 7 days, never on checkout.
  const onProduct = /^\/(product|go)\//.test(pathname);
  useEffect(() => {
    if (!ready || !onProduct || open || convRef.current) return;
    if (Date.now() - Number(read(K.invite) || 0) < SEVEN_DAYS) return;
    const t = setTimeout(async () => {
      if (openRef.current || document.hidden) return;
      const r = await api("/api/chat/status");
      if (r.unavailable) return;
      if (typeof r.data.greeting === "string" && r.data.greeting) setGreeting(r.data.greeting.slice(0, 300));
      if (typeof r.data.ownerOnline === "boolean") setOwnerOnline(r.data.ownerOnline);
      write(K.invite, String(Date.now()));
      setInvitePath(pathname);
    }, 30_000);
    return () => clearTimeout(t);
  }, [ready, onProduct, pathname, open]);

  const dismissInvite = () => {
    write(K.invite, String(Date.now()));
    setInvitePath("");
  };

  const hasSystem = msgs.some((m) => m.from === "system");
  const showEmailPrompt = hasSystem && !hasEmail && !emailDone;

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs, open, showEmailPrompt]);

  const offlineFirst = !ownerOnline && !convId && !closed;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    const body = text.trim();
    if (!body) return setError("Please type your message.");
    if (offlineFirst) {
      if (!name.trim()) return setError("Please tell us your name.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Please check your email address.");
    }
    setError("");
    setSending(true);
    const startNew = closed || !convRef.current;
    const r = await api("/api/chat/send", {
      visitorId: visitorRef.current,
      ...(!startNew && { conversationId: convRef.current }),
      text: body,
      ...(name.trim() && { name: name.trim() }),
      ...(offlineFirst && email.trim() && { email: email.trim() }),
      page: pathname,
    });
    setSending(false);
    if (r.unavailable) return setUnavailable(true);
    if (!r.ok) return setError(typeof r.data.error === "string" ? r.data.error : "That didn't send. Please try again.");
    setUnavailable(false);
    const id = r.data.conversationId;
    if (id !== undefined && id !== null) {
      convRef.current = String(id);
      write(K.conv, convRef.current);
      setConvId(convRef.current);
    }
    if (startNew) {
      setMsgs([]);
      lastIdRef.current = 0;
      setClosed(false);
    }
    const m = r.data.message as Msg | undefined;
    if (m && typeof m.id === "number") addMessages([m]);
    if (offlineFirst && email.trim()) {
      write(K.email, "1");
      setHasEmail(true);
    }
    if (name.trim()) write(K.name, name.trim());
    setText("");
    inputRef.current?.focus();
  }

  async function saveEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Please check your email address.");
    setError("");
    setSending(true);
    const r = await api("/api/chat/email", { visitorId: visitorRef.current, conversationId: convRef.current, email: email.trim(), ...(name.trim() && { name: name.trim() }) });
    setSending(false);
    if (r.unavailable) return setUnavailable(true);
    if (!r.ok) return setError(typeof r.data.error === "string" ? r.data.error : "That didn't save. Please try again.");
    write(K.email, "1");
    setHasEmail(true);
    setEmailDone(true);
  }

  if (!ready) return null;

  const raise = onProduct ? "max-md:bottom-24" : "max-md:bottom-4";
  const header = ownerOnline ? "Brian · usually replies in minutes" : "Leave a message. Brian replies by email";

  return (
    <>
      {!open && (
        <div className={`fixed right-4 z-40 flex flex-col items-end gap-2 md:right-6 md:bottom-6 ${raise}`}>
          {invite && (
            <div role="status" className="relative max-w-[17rem] rounded-2xl rounded-br-sm border border-line bg-ivory p-4 pr-11 text-base leading-snug text-ink shadow-lg">
              <button type="button" onClick={() => { setInvitePath(""); setOpen(true); }} className="text-left">
                {greeting}
              </button>
              <button
                type="button"
                onClick={dismissInvite}
                aria-label="Dismiss chat invitation"
                className="absolute top-1 right-1 flex h-11 w-11 items-center justify-center rounded-full text-xl text-muted hover:text-ink"
              >
                <span aria-hidden="true">×</span>
              </button>
            </div>
          )}
          <button
            ref={btnRef}
            type="button"
            onClick={() => { setInvitePath(""); setOpen(true); }}
            aria-label={unread ? "Chat with Brian, you have a new reply" : "Chat with Brian"}
            className="relative flex h-14 items-center gap-2 rounded-full bg-ink px-5 text-base font-medium text-ivory shadow-lg transition-colors hover:bg-accent md:h-16"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
            </svg>
            Chat
            {unread && <span aria-hidden="true" className="absolute -top-1 -right-1 h-4 w-4 rounded-full border-2 border-ivory bg-rani" />}
          </button>
        </div>
      )}

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Chat with Om Threads"
          className="fixed inset-0 z-50 flex flex-col bg-ivory text-ink md:inset-auto md:right-6 md:bottom-6 md:h-[34rem] md:max-h-[calc(100dvh-3rem)] md:w-[24rem] md:rounded-2xl md:border md:border-line md:shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 rounded-t-2xl bg-ink px-4 py-3 text-ivory">
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight">Brian from Om Threads</p>
              <p className="flex items-center gap-2 text-base text-ivory/85">
                <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${ownerOnline && !unavailable ? "bg-green-400" : "bg-ivory/40"}`} />
                {unavailable ? "Chat is resting" : header}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                btnRef.current?.focus();
              }}
              aria-label="Close chat"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl hover:bg-ivory/15"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>

          {unavailable ? (
            <div className="flex flex-1 flex-col justify-center gap-4 p-6 text-base">
              <p className="font-display text-2xl">Chat is resting right now</p>
              <p>Brian can&rsquo;t be reached through the website at the moment. Please send an email and he will reply soon.</p>
              <a className="btn btn-primary text-center" href={site.contactMailto}>
                Email {site.contactEmail}
              </a>
              <button type="button" onClick={() => { loadStatus(); poll(); }} className="min-h-12 text-base underline underline-offset-4">
                Try chat again
              </button>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
                {msgs.length === 0 && (
                  <p className="rounded-2xl rounded-bl-sm bg-sand p-3 text-base leading-snug">
                    {ownerOnline ? greeting : "Brian isn't here right now. Leave your question below and he will reply to your email as soon as he can."}
                  </p>
                )}
                {msgs.map((m) =>
                  m.from === "system" ? (
                    <p key={m.id} className="rounded-lg bg-mist p-3 text-center text-base leading-snug">
                      {m.text}
                    </p>
                  ) : (
                    <div key={m.id} className={`flex ${m.from === "shopper" ? "justify-end" : "justify-start"}`}>
                      <p
                        className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl p-3 text-base leading-snug ${
                          m.from === "shopper" ? "rounded-br-sm bg-ink text-ivory" : "rounded-bl-sm bg-sand text-ink"
                        }`}
                      >
                        {m.text}
                      </p>
                    </div>
                  ),
                )}
                {showEmailPrompt && (
                  <form onSubmit={saveEmail} className="space-y-2 rounded-lg border border-line bg-white p-3">
                    <label htmlFor="chat-email-late" className="block text-base font-medium">
                      Your email, so the reply also reaches your inbox
                    </label>
                    <input id="chat-email-late" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} placeholder="you@example.com" />
                    <button type="submit" disabled={sending} className="btn btn-primary w-full">
                      Send my email
                    </button>
                  </form>
                )}
                {emailDone && <p className="text-base text-muted">Thank you. We&rsquo;ll also email you the reply.</p>}
                {closed && <p className="text-center text-base text-muted">This chat has ended. Send a new message to start another.</p>}
                <div ref={endRef} />
              </div>

              <form onSubmit={send} className="space-y-2 border-t border-line bg-ivory p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                {offlineFirst && (
                  <>
                    <label className="sr-only" htmlFor="chat-name">Your name</label>
                    <input id="chat-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Your name" className={field} />
                    <label className="sr-only" htmlFor="chat-email">Your email</label>
                    <input id="chat-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} placeholder="Your email" className={field} />
                  </>
                )}
                <label className="sr-only" htmlFor="chat-text">Your message</label>
                <textarea
                  id="chat-text"
                  ref={inputRef}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !offlineFirst) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                  maxLength={2000}
                  rows={offlineFirst ? 3 : 2}
                  placeholder={offlineFirst ? "Your question" : "Type your message"}
                  className={`${field} resize-none`}
                />
                {error && (
                  <p role="alert" className="text-base font-medium text-accent">
                    {error}
                  </p>
                )}
                <button type="submit" disabled={sending} className="btn btn-primary w-full">
                  {sending ? "Sending…" : offlineFirst ? "Send message" : "Send"}
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
