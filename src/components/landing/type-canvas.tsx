"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ArrowRight } from "@phosphor-icons/react/dist/ssr/ArrowRight";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr/CheckCircle";
import { CircleDashed } from "@phosphor-icons/react/dist/ssr/CircleDashed";
import { Clock } from "@phosphor-icons/react/dist/ssr/Clock";
import { LockSimple } from "@phosphor-icons/react/dist/ssr/LockSimple";
import { SealCheck } from "@phosphor-icons/react/dist/ssr/SealCheck";
import { XCircle } from "@phosphor-icons/react/dist/ssr/XCircle";
import { BrandMark } from "@/components/site/site-chrome";
import { AppLogo } from "./app-logos";
import { LABEL_TEXT, type LandingContent } from "./content";
import s from "./landing.module.css";

type Item = LandingContent["catches"][number];
const CYCLE = 5600;
const plural = (item: Item) => LABEL_TEXT[item.label] + (item.label === "fan" ? "s and spam" : "s");
const CHECK = { ok: CheckCircle, miss: CircleDashed, bad: XCircle } as const;
const smooth = (): ScrollBehavior => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/**
 * Section 2: a small inbox app on a warm canvas. The list is sorted by value, the conversation shows the message as it
 * arrived, what DealDock read from it, and the drafted reply. The kind chips underneath cycle on their own until picked.
 * Phones get one conversation per card in a swipe row instead (no list, no auto-advance); the chips follow the swipe.
 */
export function TypeCanvas({ items }: { items: LandingContent["catches"] }) {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const chips = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const [phone, setPhone] = useState(false);

  useEffect(() => {
    const mq = matchMedia("(max-width: 820px)");
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // phones: the card mostly in view is the selected kind
  useEffect(() => {
    const el = track.current;
    if (!phone || !el) return;
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) setIndex(Number((e.target as HTMLElement).dataset.i));
    }, { root: el, threshold: 0.6 });
    for (const panel of el.children) io.observe(panel);
    return () => io.disconnect();
  }, [phone]);

  // phones: keep the selected chip in view in its own scroll row (scrollTo, so the page itself never moves)
  useEffect(() => {
    const row = chips.current, chip = row?.children[index] as HTMLElement | undefined;
    if (!phone || !row || !chip) return;
    row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2, behavior: smooth() });
  }, [phone, index]);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([entry]) => { if (!touched.current) setAuto(entry.isIntersecting); }, { threshold: 0.45 });
    if (root.current) io.observe(root.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || phone) return;
    const t = setTimeout(() => setIndex(i => (i + 1) % items.length), CYCLE);
    return () => clearTimeout(t);
  }, [auto, phone, index, items.length]);

  const pick = (i: number) => {
    touched.current = true; setAuto(false); setIndex(i);
    const el = track.current, panel = el?.children[i] as HTMLElement | undefined;
    if (phone && el && panel) el.scrollTo({ left: panel.offsetLeft - parseFloat(getComputedStyle(el).paddingLeft), behavior: smooth() });
  };

  return (
    <div className={s.canvas} ref={root}>
      <div className={s.ib}>
        <div className={s.ibList}>
          <p className={s.ibListHead}><BrandMark className={s.triageMark} /><b>Inbox</b><span>Sorted by value</span></p>
          <div className={s.ibRows}>
            {items.map((r, i) => (
              <button key={r.label} type="button" className={s.ibRow} data-label={r.label} aria-current={i === index || undefined} onClick={() => pick(i)}>
                <span className={s.ibAv} style={{ background: r.av }}>{r.ini}<AppLogo app={r.app} className={s.ibApp} /></span>
                <span className={s.ibRowMain}><b><i />{r.row ?? r.name}</b><span>{r.snippet}</span></span>
                <span className={s.ibRowVal} data-tone={r.label === "scam" ? "bad" : r.label === "fan" ? "mute" : undefined}>{r.value}<small>{r.short}</small></span>
              </button>
            ))}
          </div>
        </div>

        <div className={s.ibDetail} ref={track} {...(phone && { tabIndex: 0, role: "region", "aria-label": "Example conversations, one per kind" })}>
          {items.map((it, i) => (
          <div key={it.label} className={s.ibPanel} role="tabpanel" id={`triage-${it.label}`} aria-labelledby={`chip-${it.label}`} data-label={it.label} data-i={i} data-active={i === index || undefined}>
          <div className={s.ibHead}>
            <span className={s.ibAv} style={{ background: it.av }}>{it.ini}</span>
            <span><b>{it.name}{it.verified && <SealCheck size={15} weight="fill" className={s.ibTick} aria-label="Verified" />}</b><small><AppLogo app={it.app} className={s.ibSubApp} />{it.sub}</small></span>
            <span className={s.ibKind}><i />{LABEL_TEXT[it.label]}</span>
          </div>
          <div className={s.ibBody}>
            <p className={s.ibStamp}>{it.when}</p>
            <div className={s.ibMsg} data-app={it.app}><span className={s.ibAv} style={{ background: it.av }}>{it.ini}</span><p>{it.subject && <b>{it.subject}</b>}{it.text}</p></div>

            {/* Docky sends what he read as a private card, like the phone story */}
            <div className={s.ibDocky}>
              {/* eslint-disable-next-line @next/next/no-img-element -- small static mascot */}
              <span className={s.ibDockyAv}><img src="/docky/docky-xs.webp" alt="" width={64} height={74} /></span>
              <div className={s.ibDockyBody}>
              <p className={s.ibDockyWho}><b>Docky</b><small><LockSimple size={11} weight="bold" aria-hidden="true" />Only you can see this</small></p>
            <div className={s.ibRead} data-tone={it.label === "scam" ? "bad" : it.label === "fan" ? "quiet" : undefined}>
              <div className={s.ibWorth}>
                <small>{it.worthLabel}</small>
                <b>{it.worth}</b>
                <span><Clock size={14} weight="bold" aria-hidden="true" />{it.window}</span>
              </div>
              <ul className={s.ibChecks} aria-label="What DealDock read from the message">
                {it.checks.map(([text, state, note]) => {
                  const Icon = CHECK[state];
                  return <li key={text} data-state={state}><Icon size={17} weight={state === "miss" ? "bold" : "fill"} aria-hidden="true" /><span>{text}</span>{note && <em>{note}</em>}</li>;
                })}
              </ul>
            </div>
              </div>
            </div>

            {it.draft
              ? <div className={s.ibReply}>
                  <p className={s.ibReplyHead}><b>Your reply</b>{it.voice && <em className={s.ibVoice}>{it.voice}</em>}<span>Not sent</span></p>
                  <p className={s.ibReplyText}>{it.draft}</p>
                  <div className={s.ibReplyFoot}>
                    <span>Edit</span><span>Shorter</span><span>Warmer</span>
                    <span className={s.ibSlide}><i><ArrowRight size={15} weight="bold" /></i>Slide to send</span>
                  </div>
                </div>
              : <p className={s.ibQuiet}>{it.quiet}</p>}
          </div>
          </div>
          ))}
        </div>
      </div>

      <div className={s.chipRow} ref={chips} role="tablist" aria-label="Kinds of message">
        {items.map((r, i) => (
          <button key={r.label} id={`chip-${r.label}`} type="button" role="tab" aria-selected={i === index} aria-controls={`triage-${r.label}`}
            className={s.typeChip} data-label={r.label} data-run={auto && !phone && i === index ? "" : undefined} onClick={() => pick(i)}
            style={{ "--cycle": `${CYCLE}ms` } as CSSProperties}>
            <i />{plural(r)}
          </button>
        ))}
      </div>
    </div>
  );
}
