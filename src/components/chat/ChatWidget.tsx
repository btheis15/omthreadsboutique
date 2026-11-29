"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { site } from "@/lib/site";
import { buildRows, normalizeMsg, type Msg } from "@/lib/chat-format";
import { CARD_WARNING, hasCardNumber } from "@/lib/chat-guard";
import { Bubble, ProductCard, TypingDots } from "./parts";

const K = {
  visitor: "omt_chat_visitor",
  conv: "omt_chat_conv",
  seen: "omt_chat_seen",
  invite: "omt_chat_invite",
  email: "omt_chat_email",
  emailAddr: "omt_chat_emailaddr",
  name: "omt_chat_name",
  cache: "omt_chat_cache",
  last: "omt_chat_last",
};
const ONE_DAY = 24 * 3600 * 1000;
const SEVEN_DAYS = 7 * 24 * 3600 * 1000;
const THIRTY_DAYS = 30 * 24 * 3600 * 1000;
const DEFAULT_GREETING = "Hi! I'm Brian. Questions about a shawl, sizes or shipping? Ask me here.";
const EMAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHRASES_ONLINE = ["Questions?", "Chat here", "Chat with Brian"];
const PHRASES_AWAY = ["Questions?", "Leave a message", "Brian replies by email"];
const AWAY_GREETING = "Brian is away right now. Leave a message and he replies by email.";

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
/** True when there is a saved chat but nothing was sent or received for 24 hours. No saved time (an older visit) counts as fresh. */
function chatIsStale() {
  if (!read(K.conv)) return false;
  const last = Number(read(K.last));
  if (!last) {
    write(K.last, String(Date.now()));
    return false;
  }
  return Date.now() - last > ONE_DAY;
}

/** Forgets the chat on this device (the invite key stays so the invite doesn't pop again) and returns a new visitor id. */
function wipeChat() {
  [K.conv, K.cache, K.seen, K.name, K.email, K.emailAddr, K.last].forEach((k) => write(k, ""));
  const v = uuid();
  write(K.visitor, v);
  return v;
}
const isPhone = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;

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

/** The conversation saved on this device so reopening the chat paints at once. */
function readCache(conv: string): { msgs: Msg[]; seenUpTo: number } | null {
  try {
    const c = JSON.parse(read(K.cache) || "null");
    if (!c || c.conv !== conv || Date.now() - Number(c.at) > THIRTY_DAYS || !Array.isArray(c.msgs)) return null;
    const msgs = (c.msgs as unknown[]).map(normalizeMsg).filter((m): m is Msg => !!m);
    return { msgs, seenUpTo: Number(c.seenUpTo) || 0 };
  } catch {
    return null;
  }
}

const field =
  "w-full rounded-xl border border-line bg-white px-4 py-3 text-[1.0625rem] text-ink placeholder:text-muted focus:border-ink focus:outline-none";

export function ChatWidget() {
  const pathname = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  // Where the product page's buy buttons are (see the button placement below).
  const [stickyBuyHeight, setStickyBuyHeight] = useState(0);
  const [buyInView, setBuyInView] = useState(false);
  useEffect(() => {
    // A bar can appear after the page loads (checkout's Back / Next waits for the shipping quote), so keep looking for it.
    let bar: HTMLElement | null = null;
    let barWatchers: { disconnect(): void }[] = [];
    const buy = document.getElementById("buy-buttons");
    const measure = () => setStickyBuyHeight(bar && bar.isConnected && bar.dataset.stickyBuy === "shown" ? bar.offsetHeight : 0);
    const bind = () => {
      const next = document.querySelector<HTMLElement>("[data-sticky-buy]");
      if (next === bar) return;
      barWatchers.forEach((w) => w.disconnect());
      barWatchers = [];
      bar = next;
      if (bar) {
        const mo = new MutationObserver(measure);
        mo.observe(bar, { attributes: true, attributeFilter: ["data-sticky-buy"] });
        const ro = new ResizeObserver(measure);
        ro.observe(bar);
        barWatchers.push(mo, ro);
      }
      measure();
    };
    bind();
    const first = requestAnimationFrame(() => {
      measure();
      if (!buy) setBuyInView(false);
    });
    const pageWatch = new MutationObserver(bind);
    pageWatch.observe(document.body, { childList: true, subtree: true });
    const watchers: { disconnect(): void }[] = [pageWatch, { disconnect: () => barWatchers.forEach((w) => w.disconnect()) }];
    if (buy) {
      const io = new IntersectionObserver(([e]) => setBuyInView(e.isIntersecting), { threshold: 0 });
      io.observe(buy);
      watchers.push(io);
    }
    return () => {
      cancelAnimationFrame(first);
      watchers.forEach((w) => w.disconnect());
    };
  }, [pathname]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [convId, setConvId] = useState("");
  const [ownerOnline, setOwnerOnline] = useState(false);
  const [greeting, setGreeting] = useState(DEFAULT_GREETING);
  // Hours and away note come from /api/chat/status (an older server sends neither). statusKnown: we have heard from the server.
  const [statusKnown, setStatusKnown] = useState(false);
  const [awayNote, setAwayNote] = useState("");
  const [hours, setHours] = useState("");
  const [closed, setClosed] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const [seenMark, setSeenMark] = useState(0);
  const [invitePath, setInvitePath] = useState("");
  const invite = invitePath === pathname;
  const [hasEmail, setHasEmail] = useState(false);
  const [askName, setAskName] = useState(true);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const cardInText = useMemo(() => hasCardNumber(text), [text]);
  const [emailDone, setEmailDone] = useState(false);
  const [ownerTyping, setOwnerTyping] = useState(false);
  const [typingTick, setTypingTick] = useState(0);
  const [seenUpTo, setSeenUpTo] = useState(0);
  const [newBelow, setNewBelow] = useState(0);
  const [confirmEnd, setConfirmEnd] = useState(false);

  const visitorRef = useRef("");
  const convRef = useRef("");
  const lastIdRef = useRef(0);
  const openRef = useRef(false);
  const pinnedRef = useRef(true);
  const forceBottomRef = useRef(false);
  const pushedRef = useRef(false);
  const lastTypingRef = useRef(0);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  // Load saved ids, the saved name and email, and the saved conversation once.
  useEffect(() => {
    if (chatIsStale()) wipeChat();
    let v = read(K.visitor);
    if (!v) {
      v = uuid();
      write(K.visitor, v);
    }
    visitorRef.current = v;
    convRef.current = read(K.conv);
    setConvId(convRef.current);
    const savedEmail = read(K.emailAddr);
    setHasEmail(read(K.email) === "1" || !!savedEmail);
    setEmail(savedEmail);
    const savedName = read(K.name);
    setName(savedName);
    setAskName(!savedName.trim());
    setSeenMark(Number(read(K.seen) || 0));
    if (convRef.current) {
      const c = readCache(convRef.current);
      if (c && c.msgs.length) {
        setMsgs(c.msgs);
        setSeenUpTo(c.seenUpTo);
        lastIdRef.current = Math.max(...c.msgs.map((m) => m.id));
      }
    }
    setReady(true);
  }, []);

  // Save the conversation (last 80 messages) for an instant paint next time.
  useEffect(() => {
    if (!ready || !convId) return;
    write(K.cache, JSON.stringify({ conv: convId, at: Date.now(), seenUpTo, msgs: msgs.slice(-80) }));
  }, [ready, convId, msgs, seenUpTo]);

  // Starts over as if the shopper never chatted: used when the chat goes 24 hours quiet and when the shopper ends it.
  const resetSession = useCallback(() => {
    visitorRef.current = wipeChat();
    convRef.current = "";
    lastIdRef.current = 0;
    setConvId("");
    setMsgs([]);
    setSeenMark(0);
    setSeenUpTo(0);
    setHasEmail(false);
    setEmail("");
    setName("");
    setAskName(true);
    setClosed(false);
    setEmailDone(false);
    setOwnerTyping(false);
    setNewBelow(0);
    setText("");
    setError("");
    setConfirmEnd(false);
  }, []);

  function endChat() {
    // Tell the shop (best effort: an older server or a failure changes nothing for the shopper), then start fresh here.
    if (convRef.current) void api("/api/chat/end", { visitorId: visitorRef.current, conversationId: convRef.current });
    resetSession();
  }

  const markSeen = useCallback(() => {
    write(K.seen, String(lastIdRef.current));
    setSeenMark(lastIdRef.current);
  }, []);

  const addMessages = useCallback(
    (incoming: Msg[]) => {
      if (!incoming.length) return;
      const knownIds = new Set<number>();
      setMsgs((cur) => {
        cur.forEach((m) => knownIds.add(m.id));
        const fresh = incoming.filter((m) => !knownIds.has(m.id));
        return fresh.length ? [...cur, ...fresh].sort((a, b) => a.id - b.id) : cur;
      });
      lastIdRef.current = Math.max(lastIdRef.current, ...incoming.map((m) => m.id));
      if (incoming.some((m) => m.from !== "shopper")) setOwnerTyping(false);
      if (openRef.current) {
        markSeen();
        const theirs = incoming.filter((m) => m.from !== "shopper").length;
        if (theirs && !pinnedRef.current) setNewBelow((n) => n + theirs);
      }
    },
    [markSeen],
  );

  const applyStatus = useCallback((d: Record<string, unknown>) => {
    if (typeof d.ownerOnline === "boolean") {
      setOwnerOnline(d.ownerOnline);
      setStatusKnown(true);
    }
    if (typeof d.awayNote === "string") setAwayNote(d.awayNote.trim().slice(0, 120));
    else if ("ownerOnline" in d) setAwayNote("");
    if (typeof d.hours === "string") setHours(d.hours.trim().slice(0, 200));
    else if ("ownerOnline" in d) setHours("");
  }, []);

  const poll = useCallback(async () => {
    if (!convRef.current) return;
    const q = new URLSearchParams({ visitorId: visitorRef.current, conversationId: convRef.current, after: String(lastIdRef.current), page: window.location.pathname.slice(0, 200) });
    const r = await api(`/api/chat/poll?${q}`);
    if (r.unavailable) return setUnavailable(true);
    setUnavailable(false);
    if (!r.ok) {
      // The mini no longer knows this conversation: start fresh next time.
      if (typeof r.data.error === "string") {
        convRef.current = "";
        write(K.conv, "");
        write(K.cache, "");
        setConvId("");
        setMsgs([]);
        setSeenUpTo(0);
        lastIdRef.current = 0;
      }
      return;
    }
    const list = Array.isArray(r.data.messages) ? (r.data.messages as unknown[]).map(normalizeMsg).filter((m): m is Msg => !!m) : [];
    if (list.some((m) => m.id > lastIdRef.current)) write(K.last, String(Date.now()));
    addMessages(list);
    applyStatus(r.data);
    setClosed(Boolean(r.data.closed));
    const seen = Number(r.data.seenUpTo);
    if (Number.isFinite(seen) && seen > 0) setSeenUpTo((cur) => Math.max(cur, seen));
    const typing = r.data.ownerTyping === true && !list.some((m) => m.from === "owner");
    setOwnerTyping(typing);
    if (typing) setTypingTick((n) => n + 1);
  }, [addMessages, applyStatus]);

  // If polling stops (tab hidden, offline), the typing dots don't hang around forever.
  useEffect(() => {
    if (!ownerTyping) return;
    const t = setTimeout(() => setOwnerTyping(false), 8000);
    return () => clearTimeout(t);
  }, [ownerTyping, typingTick]);

  const loadStatus = useCallback(async () => {
    const r = await api("/api/chat/status");
    if (r.unavailable) return setUnavailable(true);
    setUnavailable(false);
    applyStatus(r.data);
    if (typeof r.data.greeting === "string" && r.data.greeting) setGreeting(r.data.greeting.slice(0, 300));
  }, [applyStatus]);

  // The button follows Brian's hours: ask once on load and then once a minute while the tab is visible.
  useEffect(() => {
    if (!ready) return;
    let stopped = false;
    const check = async () => {
      if (document.hidden) return;
      const r = await api("/api/chat/status");
      if (stopped) return;
      if (r.unavailable) return setUnavailable(true);
      setUnavailable(false);
      applyStatus(r.data);
      if (typeof r.data.greeting === "string" && r.data.greeting) setGreeting(r.data.greeting.slice(0, 300));
    };
    void check();
    const t = window.setInterval(check, 60_000);
    return () => {
      stopped = true;
      window.clearInterval(t);
    };
  }, [ready, applyStatus]);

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

  const closePanel = useCallback(() => {
    setOpen(false);
    if (pushedRef.current) {
      pushedRef.current = false;
      history.back();
    }
    btnRef.current?.focus();
  }, []);

  const openPanel = () => {
    if (chatIsStale()) resetSession();
    setConfirmEnd(false);
    setInvitePath("");
    forceBottomRef.current = true;
    pinnedRef.current = true;
    setNewBelow(0);
    setOpen(true);
  };

  // Opening: refresh status, mark everything read, focus (not on phones: the keyboard would hide the chat).
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      markSeen();
      loadStatus();
      if (window.matchMedia("(pointer: fine)").matches) (nameRef.current ?? inputRef.current)?.focus();
    }, 50);
    return () => clearTimeout(t);
  }, [open, loadStatus, markSeen]);

  // While open: Escape closes, Tab stays inside the panel.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closePanel();
      } else if (e.key === "Tab" && panelRef.current) {
        const items = [...panelRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), input, textarea:not([disabled]), a[href]")];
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
  }, [open, closePanel]);

  // Phones: the panel is a full-height sheet. The page behind doesn't scroll, the Back button closes the sheet,
  // and the sheet follows the visual viewport so the composer stays above the keyboard.
  useEffect(() => {
    if (!open || !isPhone()) return;
    const body = document.body;
    const prev = { position: body.style.position, top: body.style.top, left: body.style.left, right: body.style.right, overflow: body.style.overflow };
    const y = window.scrollY;
    body.style.position = "fixed";
    body.style.top = `-${y}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.overflow = "hidden";

    history.pushState({ ...(history.state ?? {}), omtChat: 1 }, "");
    pushedRef.current = true;
    const onPop = () => {
      if (pushedRef.current) {
        pushedRef.current = false;
        setOpen(false);
      }
    };
    window.addEventListener("popstate", onPop);

    const el = panelRef.current;
    const vv = window.visualViewport;
    const sync = () => {
      if (!el || !vv) return;
      el.style.height = `${vv.height}px`;
      el.style.top = `${vv.offsetTop}px`;
      if (pinnedRef.current && scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    };
    sync();
    vv?.addEventListener("resize", sync);
    vv?.addEventListener("scroll", sync);

    return () => {
      window.removeEventListener("popstate", onPop);
      vv?.removeEventListener("resize", sync);
      vv?.removeEventListener("scroll", sync);
      el?.style.removeProperty("height");
      el?.style.removeProperty("top");
      body.style.position = prev.position;
      body.style.top = prev.top;
      body.style.left = prev.left;
      body.style.right = prev.right;
      body.style.overflow = prev.overflow;
      window.scrollTo({ top: y, behavior: "instant" });
    };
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
      applyStatus(r.data);
      write(K.invite, String(Date.now()));
      setInvitePath(pathname);
    }, 30_000);
    return () => clearTimeout(t);
  }, [ready, onProduct, pathname, open, applyStatus]);

  const dismissInvite = () => {
    write(K.invite, String(Date.now()));
    setInvitePath("");
  };

  const hasSystem = msgs.some((m) => m.from === "system");
  const showEmailPrompt = hasSystem && !hasEmail && !emailDone;
  // First message: ask for a name (required) and an email (optional while Brian is here, required when leaving a message).
  const needEmail = !ownerOnline && (!convId || closed) && !hasEmail;
  const showIntro = askName || needEmail;

  const rows = useMemo(() => buildRows(msgs), [msgs]);
  const unreadCount = useMemo(() => msgs.filter((m) => m.from !== "shopper" && m.id > seenMark).length, [msgs, seenMark]);
  const lastShopperId = useMemo(() => msgs.reduce((a, m) => (m.from === "shopper" ? Math.max(a, m.id) : a), 0), [msgs]);

  const scrollToBottom = useCallback((smooth = false) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "instant" });
  }, []);

  // Pinned to the bottom: new messages and the typing dots keep the latest in view, unless the shopper scrolled up.
  useLayoutEffect(() => {
    if (!open) return;
    if (pinnedRef.current || forceBottomRef.current) {
      scrollToBottom();
      forceBottomRef.current = false;
    }
  }, [open, msgs, ownerTyping, showIntro, showEmailPrompt, unavailable, scrollToBottom]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
    pinnedRef.current = atBottom;
    if (atBottom) setNewBelow(0);
  };

  // The message box grows with what's typed, up to about five lines.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 136)}px`;
  }, [text, open, unavailable]);

  function onType(v: string) {
    setText(v);
    setError("");
    if (v.trim() && convRef.current && Date.now() - lastTypingRef.current > 3000) {
      lastTypingRef.current = Date.now();
      void api("/api/chat/typing", { visitorId: visitorRef.current, conversationId: convRef.current });
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (sending) return;
    const body = text.trim();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (askName && !cleanName) return setError("Please tell us your name.");
    if ((needEmail && !EMAIL_OK.test(cleanEmail)) || (cleanEmail && !EMAIL_OK.test(cleanEmail))) return setError("Please check your email address.");
    if (!body) return setError("Please type your message.");
    if (hasCardNumber(body)) return setError(CARD_WARNING);
    setError("");
    setSending(true);
    const startNew = closed || !convRef.current;
    const r = await api("/api/chat/send", {
      visitorId: visitorRef.current,
      ...(!startNew && { conversationId: convRef.current }),
      text: body,
      ...(cleanName && { name: cleanName }),
      ...(cleanEmail && (startNew || needEmail) && { email: cleanEmail }),
      page: pathname,
      ...(honeypotRef.current?.value && { website: honeypotRef.current.value }),
    });
    setSending(false);
    if (r.unavailable) return setUnavailable(true);
    if (!r.ok) return setError(typeof r.data.error === "string" ? r.data.error : "That didn't send. Please try again.");
    setUnavailable(false);
    write(K.last, String(Date.now()));
    const id = r.data.conversationId;
    if (id !== undefined && id !== null) {
      convRef.current = String(id);
      write(K.conv, convRef.current);
      setConvId(convRef.current);
    }
    if (startNew) {
      setMsgs([]);
      setSeenUpTo(0);
      lastIdRef.current = 0;
      setClosed(false);
    }
    const m = normalizeMsg(r.data.message);
    pinnedRef.current = true;
    forceBottomRef.current = true;
    if (m) addMessages([m]);
    if (cleanEmail) {
      write(K.email, "1");
      write(K.emailAddr, cleanEmail);
      setHasEmail(true);
    }
    if (cleanName) {
      write(K.name, cleanName);
      setAskName(false);
    }
    setText("");
    inputRef.current?.focus();
  }

  async function saveEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_OK.test(email.trim())) return setError("Please check your email address.");
    setError("");
    setSending(true);
    const r = await api("/api/chat/email", { visitorId: visitorRef.current, conversationId: convRef.current, email: email.trim(), ...(name.trim() && { name: name.trim() }) });
    setSending(false);
    if (r.unavailable) return setUnavailable(true);
    if (!r.ok) return setError(typeof r.data.error === "string" ? r.data.error : "That didn't save. Please try again.");
    write(K.email, "1");
    write(K.emailAddr, email.trim());
    setHasEmail(true);
    setEmailDone(true);
  }

  if (!ready) return null;

  // Phones: never cover the buy buttons. Above the sticky buy bar by its real height (price, sale label and the
  // iPhone's bottom edge change it), and out of the way while the page's own Add to cart button is on screen.
  const lift = stickyBuyHeight ? stickyBuyHeight + 12 : 16;
  const tuckAway = buyInView;
  const away = !ownerOnline || unavailable;
  const header = ownerOnline ? "Brian · usually replies in minutes" : awayNote ? `Away now · ${awayNote}` : "Away now";
  const phrases = unreadCount > 0 ? ["New message"] : !statusKnown && !unavailable ? ["Questions?"] : away ? PHRASES_AWAY : PHRASES_ONLINE;
  const nameLocked = askName && !name.trim();

  return (
    <>
      {!open && (
        <div
          style={{ ["--chat-lift" as string]: `${lift}px` }}
          data-chat-launcher
          className={`fixed right-4 z-40 flex flex-col items-end gap-2 transition-[bottom,opacity] duration-300 max-md:bottom-[var(--chat-lift)] md:right-6 md:bottom-6 ${tuckAway ? "max-md:pointer-events-none max-md:opacity-0" : ""}`}
        >
          {invite && (
            <div role="status" className="relative max-w-[17rem] rounded-2xl rounded-br-sm border border-line bg-ivory p-4 pr-11 text-base leading-snug text-ink shadow-lg">
              <button type="button" onClick={openPanel} className="text-left">
                {ownerOnline || !statusKnown ? greeting : AWAY_GREETING}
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
            onClick={openPanel}
            aria-label={unreadCount ? `Chat with Brian, ${unreadCount} new ${unreadCount === 1 ? "message" : "messages"}` : away && statusKnown ? "Leave a message for Brian" : "Chat with Brian"}
            className="relative flex h-14 items-center gap-2 rounded-full bg-ink px-5 text-base font-medium text-ivory shadow-lg ring-1 ring-ivory/40 transition-colors hover:bg-accent md:h-16"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z" />
            </svg>
            <CyclingLabel phrases={phrases} />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute -top-2 -right-1 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-ivory bg-rani px-1 text-sm leading-none font-semibold text-white"
              >
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>
        </div>
      )}

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Chat with Om Threads"
          className="fixed inset-x-0 top-0 z-50 flex h-dvh flex-col overflow-hidden overscroll-contain bg-ivory text-ink md:inset-auto md:right-6 md:bottom-6 md:h-[36rem] md:max-h-[calc(100dvh-3rem)] md:w-[25rem] md:rounded-2xl md:border md:border-line md:shadow-2xl"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 bg-ink px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 text-ivory md:rounded-t-2xl md:pt-3">
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-zari font-display text-xl text-ink">
                B
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-base leading-tight sm:text-lg">Brian from Om Threads</p>
                <p className="flex items-start gap-2 text-sm leading-tight text-ivory/85 sm:text-base">
                  <span aria-hidden="true" className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${ownerOnline && !unavailable ? "bg-green-400" : "bg-ivory/40"}`} />
                  <span className="leading-snug">{unavailable ? "Chat is resting" : header}</span>
                </p>
                {!unavailable && !ownerOnline && statusKnown && <p className="pt-0.5 text-base leading-snug text-ivory/85">Leave a message and Brian replies by email</p>}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {convId && !confirmEnd && (
                <button type="button" onClick={() => setConfirmEnd(true)} className="flex h-11 items-center whitespace-nowrap rounded-full px-2 text-sm underline underline-offset-4 hover:bg-ivory/15 sm:px-3 sm:text-base">
                  End chat
                </button>
              )}
              <button type="button" onClick={closePanel} aria-label="Close chat" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-3xl hover:bg-ivory/15">
                <span aria-hidden="true">×</span>
              </button>
            </div>
          </div>

          {convId && confirmEnd && (
            <div role="alertdialog" aria-label="End this chat?" className="shrink-0 space-y-3 border-b border-line bg-sand px-4 py-3">
              <p className="text-base leading-snug">End this chat? Your messages here will be cleared and the next chat starts fresh.</p>
              <div className="flex gap-2">
                <button type="button" onClick={endChat} className="btn btn-primary min-h-11 flex-1">
                  End chat
                </button>
                <button type="button" onClick={() => setConfirmEnd(false)} className="min-h-11 flex-1 rounded-full border border-ink px-4 text-base font-medium">
                  Keep chatting
                </button>
              </div>
            </div>
          )}

          {unavailable ? (
            <div className="flex min-h-0 flex-1 flex-col justify-center gap-4 overflow-y-auto p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[1.0625rem]">
              <p className="font-display text-2xl">Chat is resting right now</p>
              <p>Brian can&rsquo;t be reached through the website at the moment. Please send an email and he will reply soon.</p>
              <a className="btn btn-primary text-center" href={site.contactMailto}>
                Email {site.contactEmail}
              </a>
              <button
                type="button"
                onClick={() => {
                  loadStatus();
                  poll();
                }}
                className="min-h-12 text-base underline underline-offset-4"
              >
                Try chat again
              </button>
            </div>
          ) : (
            <>
              <div className="relative min-h-0 flex-1">
                <div ref={scrollRef} onScroll={onScroll} className="h-full space-y-1 overflow-y-auto overscroll-contain p-4 [-webkit-overflow-scrolling:touch]" aria-live="polite">
                  {msgs.length === 0 && (
                    <div className="space-y-2 pb-2">
                      <p className="max-w-[85%] rounded-[1.25rem] rounded-bl-md bg-sand px-4 py-2.5 text-[1.0625rem] leading-snug">
                        {ownerOnline ? greeting : "Write your question below. Brian will answer by email as soon as he is back."}
                      </p>
                      {!ownerOnline && hours && (
                        <p className="px-1 text-sm leading-snug text-muted">
                          <span className="font-medium">Brian&rsquo;s hours:</span> {hours}
                        </p>
                      )}
                      {askName && <p className="max-w-[85%] rounded-[1.25rem] rounded-bl-md bg-sand px-4 py-2.5 text-[1.0625rem] leading-snug">First, what&rsquo;s your name?</p>}
                    </div>
                  )}
                  {rows.map((row) => {
                    if (row.kind === "day")
                      return (
                        <p key={row.key} className="pt-3 pb-1 text-center text-sm font-medium text-muted">
                          {row.label}
                        </p>
                      );
                    if (row.kind === "system")
                      return (
                        <p key={row.key} className="my-2 rounded-xl bg-mist px-4 py-3 text-center text-[1.0625rem] leading-snug">
                          {row.msg.text}
                        </p>
                      );
                    const mine = row.from === "shopper";
                    const last = row.msgs[row.msgs.length - 1];
                    const seen = mine && last.id === lastShopperId && seenUpTo >= last.id;
                    return (
                      <div key={row.key} className={`flex flex-col gap-1 pt-2 ${mine ? "items-end" : "items-start"}`}>
                        {row.msgs.map((m, i) => {
                          const isLast = i === row.msgs.length - 1;
                          if (m.kind === "product" && m.product)
                            return (
                              <div key={m.id} className={`flex w-full flex-col gap-1 ${mine ? "items-end" : "items-start"}`}>
                                {m.text && <Bubble text={m.text} mine={mine} tail={false} />}
                                <ProductCard product={m.product} onOpen={() => { pushedRef.current = false; setOpen(false); }} />
                              </div>
                            );
                          return <Bubble key={m.id} text={m.text} mine={mine} tail={isLast} />;
                        })}
                        <p className="px-1 text-sm text-muted">
                          {row.time}
                          {seen && <span className="font-medium"> · Seen</span>}
                        </p>
                      </div>
                    );
                  })}
                  {ownerTyping && (
                    <div className="pt-2">
                      <TypingDots />
                    </div>
                  )}
                  {showIntro && (
                    <div className="mt-3 space-y-3 rounded-2xl border border-line bg-white p-4">
                      {askName && (
                        <div className="space-y-1.5">
                          <label htmlFor="chat-name" className="block text-base font-medium">
                            Your name <span className="font-normal text-accent-dark">(required)</span>
                          </label>
                          <input ref={nameRef} id="chat-name" autoComplete="name" enterKeyHint="next" value={name} onChange={(e) => { setName(e.target.value); setError(""); }} maxLength={80} className={field} />
                        </div>
                      )}
                      <div className="space-y-1.5">
                        <label htmlFor="chat-email" className="block text-base font-medium">
                          {ownerOnline ? "Email (optional) — so Brian can reply if you leave" : <>Your email <span className="font-normal text-accent-dark">(required)</span> — so Brian can reply to you</>}
                        </label>
                        <input
                          id="chat-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          enterKeyHint="next"
                          value={email}
                          onChange={(e) => { setEmail(e.target.value); setError(""); }}
                          maxLength={120}
                          placeholder="you@example.com"
                          className={field}
                        />
                      </div>
                      <PrivacyLine />
                    </div>
                  )}
                  {showEmailPrompt && (
                    <form onSubmit={saveEmail} className="mt-3 space-y-2 rounded-2xl border border-line bg-white p-4">
                      <label htmlFor="chat-email-late" className="block text-base font-medium">
                        Your email, so the reply also reaches your inbox
                      </label>
                      <input id="chat-email-late" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} className={field} placeholder="you@example.com" />
                      <button type="submit" disabled={sending} className="btn btn-primary w-full">
                        Send my email
                      </button>
                      <PrivacyLine />
                    </form>
                  )}
                  {emailDone && <p className="pt-2 text-base text-muted">Thank you. We&rsquo;ll also email you the reply.</p>}
                  {closed && <p className="pt-3 text-center text-base text-muted">This chat has ended. Send a new message to start another.</p>}
                </div>
                {newBelow > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      pinnedRef.current = true;
                      setNewBelow(0);
                      scrollToBottom(true);
                    }}
                    className="absolute bottom-3 left-1/2 flex min-h-11 -translate-x-1/2 items-center gap-1.5 rounded-full bg-ink px-5 text-base font-medium text-ivory shadow-lg"
                  >
                    New message <span aria-hidden="true">↓</span>
                  </button>
                )}
              </div>

              <form onSubmit={send} className="shrink-0 border-t border-line bg-ivory px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                {cardInText ? (
                  <p role="alert" className="pb-2 text-base font-medium text-accent">
                    {CARD_WARNING}
                  </p>
                ) : null}
                {error && !(cardInText && error === CARD_WARNING) && (
                  <p role="alert" className="pb-2 text-base font-medium text-accent">
                    {error}
                  </p>
                )}
                <div className="flex items-end gap-2">
                  {/* Honeypot for bots: off-screen, skipped by keyboards and screen readers, never filled by a person. */}
                  <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
                    <label>
                      Website
                      <input ref={honeypotRef} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
                    </label>
                  </div>
                  <label className="sr-only" htmlFor="chat-text">
                    Your message
                  </label>
                  <textarea
                    id="chat-text"
                    ref={inputRef}
                    value={text}
                    onChange={(e) => onType(e.target.value)}
                    onKeyDown={(e) => {
                      // Computers: Enter sends. Phones: Enter is a new line and the Send button sends.
                      if (e.key === "Enter" && !e.shiftKey && window.matchMedia("(pointer: fine)").matches) {
                        e.preventDefault();
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                    maxLength={2000}
                    rows={1}
                    disabled={nameLocked}
                    placeholder={nameLocked ? "Enter your name first" : "Type your message"}
                    className={`${field} min-h-12 resize-none disabled:bg-sand disabled:placeholder:text-ink/60`}
                  />
                  <button type="submit" disabled={sending || nameLocked || cardInText} className="btn btn-primary h-12 shrink-0 px-5">
                    {sending ? "Sending…" : "Send"}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}

/** Said once under the name/email step: what happens to the chat. */
function PrivacyLine() {
  return (
    <p className="text-sm leading-snug text-muted">
      We save this chat so Brian can reply.{" "}
      <Link href="/policies/privacy" className="underline underline-offset-2 hover:text-ink">
        Privacy Policy
      </Link>
    </p>
  );
}

/**
 * The chat button's words, changing slowly ("Questions?" → "Chat here" → "Chat with Brian"). Every phrase sits in the
 * same grid cell, so the button keeps the width of the longest one and never jumps. Reduced motion: the first stays.
 */
function CyclingLabel({ phrases }: { phrases: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (phrases.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % phrases.length), 3500);
    return () => window.clearInterval(t);
  }, [phrases.length]);
  const shown = i % phrases.length;
  return (
    <span className="grid">
      {phrases.map((p, n) => (
        <span key={p} aria-hidden={n !== shown} className={`col-start-1 row-start-1 whitespace-nowrap transition-opacity duration-700 ${n === shown ? "opacity-100" : "opacity-0"}`}>
          {p}
        </span>
      ))}
    </span>
  );
}
