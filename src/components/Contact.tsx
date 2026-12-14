"use client";

import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Check, Loader2, Send, TriangleAlert } from "lucide-react";
import type { Dictionary } from "@/app/[lang]/dictionaries/es";
import { SOCIALS } from "@/lib/site";
import { GithubIcon, LinkedinIcon, TelegramIcon } from "./BrandIcons";
import Magnetic from "./Magnetic";

type State = "idle" | "sending" | "sent" | "error" | "invalid";

function Field({ name, label, type = "text", area }: { name: string; label: string; type?: string; area?: boolean }) {
  const cls =
    "peer w-full border-0 border-b-[1.5px] border-ink/40 bg-transparent pb-2 pt-6 text-lg outline-none transition-colors placeholder-transparent focus:border-cu";
  return (
    <label className="relative block">
      {area ? (
        <textarea name={name} required rows={4} placeholder={label} className={`${cls} resize-none`} maxLength={3000} />
      ) : (
        <input name={name} type={type} required placeholder={label} className={cls} maxLength={200} />
      )}
      <span className="mono-label pointer-events-none absolute left-0 top-0 text-mut transition-all peer-placeholder-shown:top-6 peer-placeholder-shown:text-sm peer-placeholder-shown:normal-case peer-placeholder-shown:tracking-normal peer-focus:top-0 peer-focus:text-xs peer-focus:uppercase peer-focus:tracking-[0.08em] peer-focus:text-cu">
        {label}
      </span>
    </label>
  );
}

export default function Contact({ d, lang }: { d: Dictionary["contact"]; lang: string }) {
  const [state, setState] = useState<State>("idle");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    if (!data.name?.trim() || !/^\S+@\S+\.\S+$/.test(data.email ?? "") || (data.message ?? "").trim().length < 5) {
      setState("invalid");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, lang }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setState("sent");
      form.reset();
    } catch {
      setState("error");
    }
  }

  const socials = [
    { href: SOCIALS.github, label: "GitHub", Icon: GithubIcon },
    { href: SOCIALS.linkedin, label: "LinkedIn", Icon: LinkedinIcon },
    { href: SOCIALS.telegram, label: "Telegram", Icon: TelegramIcon },
  ];

  return (
    <section id="contacto" className="relative z-10 px-[var(--pad)] pb-16 pt-[18vh]">
      <div className="mono-label mb-4 text-cu">{d.kicker}</div>
      <h2 className="group font-serif text-[clamp(4.5rem,17vw,17rem)] leading-[0.82] tracking-[-0.04em]" aria-label={d.title}>
        {d.title.split("").map((ch, i) => (
          <motion.span
            key={i}
            aria-hidden
            className="inline-block transition-colors duration-300 hover:text-cu"
            initial={{ y: "60%", opacity: 0, rotate: 8 }}
            whileInView={{ y: 0, opacity: 1, rotate: 0 }}
            whileHover={{ y: -18, rotate: -6 }}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ type: "spring", stiffness: 220, damping: 14, delay: i * 0.04 }}
          >
            {ch === " " ? " " : ch}
          </motion.span>
        ))}
      </h2>

      <div className="mt-12 grid gap-14 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="max-w-[36ch] text-xl leading-relaxed text-ink/80">{d.sub}</p>
          <div className="mono-label mt-10 text-mut">{d.elsewhere}</div>
          <ul className="mt-4 divide-y-[1.5px] divide-ink border-y-[1.5px] border-ink">
            {socials.map(({ href, label, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="group/s flex items-center justify-between py-4 transition-[padding,color] duration-500 hover:px-3 hover:text-cu"
                >
                  <span className="flex items-center gap-4 font-serif text-3xl">
                    <Icon size={20} />
                    {label}
                  </span>
                  <ArrowUpRight className="transition-transform duration-500 group-hover/s:rotate-45" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={submit} noValidate className="relative border-[1.5px] border-ink bg-sand/90 p-6 backdrop-blur-sm md:p-10">
          <div className="grid gap-8">
            <div className="grid gap-8 md:grid-cols-2">
              <Field name="name" label={d.name} />
              <Field name="email" label={d.email} type="email" />
            </div>
            <Field name="message" label={d.message} area />
            {/* honeypot */}
            <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Magnetic>
              <button type="submit" disabled={state === "sending"} className="btn btn-cu disabled:opacity-60">
                {state === "sending" ? (
                  <>
                    {d.sending} <Loader2 size={15} className="animate-spin" />
                  </>
                ) : (
                  <>
                    {d.send} <Send size={15} />
                  </>
                )}
              </button>
            </Magnetic>
            <AnimatePresence mode="wait">
              {(state === "sent" || state === "error" || state === "invalid") && (
                <motion.p
                  key={state}
                  role="status"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className={`flex items-center gap-2 text-sm ${state === "sent" ? "text-verd" : "text-cu"}`}
                >
                  {state === "sent" ? <Check size={16} /> : <TriangleAlert size={16} />}
                  {state === "sent" ? d.sent : state === "error" ? d.error : d.invalid}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </form>
      </div>
    </section>
  );
}
