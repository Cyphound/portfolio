"use client";

import { useEffect, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { AlertTriangle, Boxes, ClipboardList, Factory, FileSpreadsheet, Sparkles, Users } from "lucide-react";

const T = {
  es: {
    cw: { mods: ["Comandas", "Producción", "Inventario", "Clientes"], cols: ["Recibida", "Lavado", "Secado", "Lista"], inc: "Incidencia", kpi: ["En proceso", "Listas hoy", "Kg lavados"] },
    nt: { file: "calificaciones.csv", rows: "registros validados", ask: "¿Qué registros faltan para la DJ1948?", ans: "Hay registros sin factor asignado. Te los dejo filtrados en la tabla.", head: ["RUT", "Instrumento", "Factor"] },
    acg: { title: "Contrato de trabajo", role: "Técnico químico", signed: "Firmado", sign: "Firma del gerente" },
  },
  en: {
    cw: { mods: ["Orders", "Production", "Inventory", "Customers"], cols: ["Received", "Washing", "Drying", "Ready"], inc: "Incident", kpi: ["In progress", "Ready today", "Kg washed"] },
    nt: { file: "classifications.csv", rows: "rows validated", ask: "Which rows are missing for the DJ1948?", ans: "Some rows have no factor assigned. I filtered them in the table for you.", head: ["RUT", "Instrument", "Factor"] },
    acg: { title: "Employment contract", role: "Chemical technician", signed: "Signed", sign: "Manager signature" },
  },
};

type L = "es" | "en";

export function MockCobreWash({ lang, active }: { lang: L; active: boolean }) {
  const t = T[lang].cw;
  const seq = [0, 1, 1, 2, 3];
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setStep((s) => (s + 1) % seq.length), 1500);
    return () => clearInterval(id);
  }, [active, seq.length]);
  const col = seq[step];
  const incident = step === 2;
  const icons = [ClipboardList, Factory, Boxes, Users];

  return (
    <div className="grid w-full grid-cols-1 gap-3 rounded-xl bg-ink p-3 text-[11px] text-sand shadow-2xl shadow-ink/30 sm:aspect-[16/10] sm:grid-cols-[24%_1fr]">
      {/* sidebar on wide screens, a compact top bar on phones */}
      <div className="flex items-center justify-between rounded-lg bg-ink-2 px-3 py-2 sm:hidden">
        <span className="flex items-center gap-1.5 font-serif text-base text-cu-2">
          <span className="h-2 w-2 rounded-full bg-cu-2" />
          CobreWash
        </span>
        <span className="flex items-center gap-1.5 rounded bg-cu px-2 py-0.5">
          <ClipboardList size={11} />
          {t.mods[0]}
        </span>
      </div>
      <div className="hidden flex-col gap-1.5 rounded-lg bg-ink-2 p-2 sm:flex">
        <div className="mb-2 flex items-center gap-1.5 font-serif text-sm text-cu-2">
          <span className="h-2 w-2 rounded-full bg-cu-2" />
          CobreWash
        </div>
        {t.mods.map((m, i) => {
          const I = icons[i];
          return (
            <div key={m} className={`flex items-center gap-1.5 rounded px-1.5 py-1 ${i === 0 ? "bg-cu text-sand" : "text-sand/60"}`}>
              <I size={11} />
              <span className="truncate">{m}</span>
            </div>
          );
        })}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="grid grid-cols-3 gap-2">
          {t.kpi.map((k, i) => (
            <div key={k} className="rounded-lg bg-ink-2 p-2">
              <div className="truncate text-sand/50">{k}</div>
              <div className="font-serif text-lg leading-tight text-sand">{[12, 7, 184][i]}</div>
            </div>
          ))}
        </div>
        <LayoutGroup>
          {/* status columns side by side on wide screens, stacked rows on phones */}
          <div className="grid flex-1 grid-cols-1 gap-1.5 sm:grid-cols-4">
            {t.cols.map((c, i) => (
              <div key={c} className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-ink-2 p-1.5 sm:min-h-0 sm:flex-col sm:items-stretch">
                <div className="w-[68px] shrink-0 truncate text-sand/50 sm:w-auto">{c}</div>
                {Array.from({ length: [2, 1, 2, 1][i] }).map((_, k) => (
                  <div key={k} className="h-6 w-12 rounded bg-[#3a2f28] sm:h-5 sm:w-auto" />
                ))}
                {col === i && (
                  <motion.div
                    layoutId="comanda"
                    transition={{ type: "spring", stiffness: 260, damping: 24 }}
                    className={`min-w-[64px] rounded p-1 ${incident ? "bg-[#7a2e1b]" : "bg-cu"}`}
                  >
                    <div className="flex items-center justify-between gap-1 font-mono text-[10px] sm:text-[9px]">
                      #0429
                      {incident && <AlertTriangle size={10} />}
                    </div>
                    <div className="truncate text-[10px] text-sand/80 sm:text-[9px]">{incident ? t.inc : "12 kg"}</div>
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        </LayoutGroup>
      </div>
    </div>
  );
}

export function MockNuamTax({ lang, active }: { lang: L; active: boolean }) {
  const t = T[lang].nt;
  const [typed, setTyped] = useState("");
  useEffect(() => {
    if (!active) return;
    let i = 0;
    let id: ReturnType<typeof setInterval>;
    const start = setTimeout(() => {
      id = setInterval(() => {
        i++;
        setTyped(t.ans.slice(0, i));
        if (i >= t.ans.length) clearInterval(id);
      }, 28);
    }, 1400);
    return () => {
      clearTimeout(start);
      clearInterval(id);
      setTyped("");
    };
  }, [active, t.ans]);

  const rows = [
    ["76.4••.•••-2", "ACC-CL", "0,1842"],
    ["96.1••.•••-K", "BON-PE", "0,0931"],
    ["77.9••.•••-5", "ACC-CO", ""],
    ["78.2••.•••-1", "FIN-CL", "0,2210"],
  ];

  return (
    <div className="grid w-full grid-cols-1 gap-3 rounded-xl border-[1.5px] border-ink bg-sand-2 p-3 text-[11px] shadow-2xl shadow-ink/20 sm:aspect-[16/10] sm:grid-cols-[1.35fr_1fr]">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="rounded-lg bg-sand p-2">
          <div className="flex items-center gap-1.5 font-mono">
            <FileSpreadsheet size={12} className="text-verd" />
            <span className="truncate">{t.file}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded bg-sand-3">
            <div className="h-full bg-verd" style={{ animation: active ? "upload 3.2s var(--ease-expo) infinite" : "none" }} />
          </div>
          <div className="mt-1 text-mut">1.248 {t.rows}</div>
        </div>
        <div className="flex-1 overflow-hidden rounded-lg bg-sand">
          <div className="grid grid-cols-3 border-b border-ink/10 px-2 py-1.5 font-mono text-mut">
            {t.head.map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>
          {rows.map((r, i) => (
            <motion.div
              key={i}
              className={`grid grid-cols-3 px-2 py-1.5 font-mono ${r[2] === "" ? "bg-cu/15" : ""}`}
              initial={{ opacity: 0, x: -10 }}
              animate={active ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: 0.2 + i * 0.12 }}
            >
              <span className="truncate">{r[0]}</span>
              <span>{r[1]}</span>
              <span className={r[2] === "" ? "text-cu" : ""}>{r[2] || "—"}</span>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="flex min-h-[150px] min-w-0 flex-col gap-2 rounded-lg bg-ink p-2 text-sand">
        <div className="flex items-center gap-1.5 text-cu-2">
          <Sparkles size={12} /> Gemini
        </div>
        <div className="ml-auto max-w-[90%] rounded-lg rounded-br-sm bg-ink-2 p-2 text-sand/90">{t.ask}</div>
        <div className="max-w-[95%] rounded-lg rounded-bl-sm bg-verd p-2">
          {typed}
          <span className="ml-0.5 inline-block h-3 w-1 translate-y-0.5 bg-sand" style={{ animation: "caret 1s steps(1) infinite" }} />
        </div>
      </div>
    </div>
  );
}

export function MockACG({ lang, active }: { lang: L; active: boolean }) {
  const t = T[lang].acg;
  const anim = active ? undefined : "none";
  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center gap-6 rounded-xl bg-verd p-4 shadow-2xl shadow-ink/20 sm:aspect-[16/10]">
      <div className="relative h-full max-h-[92%] aspect-[9/18] rounded-[22px] border-4 border-ink bg-sand p-3 text-[9px] text-ink">
        <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-ink/80" />
        <div className="font-serif text-sm leading-tight">{t.title}</div>
        <div className="mb-2 font-mono text-[8px] text-mut">{t.role}</div>
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="mb-1 h-1 rounded bg-ink/15" style={{ width: `${[92, 80, 96, 70, 88, 94, 60, 85, 50][i]}%` }} />
        ))}
        <div className="absolute inset-x-3 bottom-4">
          <svg viewBox="0 0 160 50" className="h-10 w-full">
            <path
              d="M6 34 C 18 6, 30 44, 40 24 S 58 8, 64 30 S 82 44, 92 20 C 98 8, 108 40, 120 26 S 140 18, 154 30"
              fill="none"
              stroke="#1b1512"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="420"
              style={{ animation: anim ?? "sign 3.6s ease-in-out infinite" }}
            />
          </svg>
          <div className="border-t border-ink/40 pt-1 font-mono text-[7px] text-mut">{t.sign}</div>
        </div>
        <div
          className="absolute right-2 top-1/2 rounded border-2 border-cu px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-widest text-cu"
          style={{ animation: anim ?? "stamp 3.6s ease-out infinite" }}
        >
          {t.signed}
        </div>
      </div>
      <div className="hidden h-full max-h-[70%] flex-col justify-center gap-2 font-mono text-[10px] text-sand sm:flex">
        {["Flutter", "Dart", "Flask", "PDF"].map((s, i) => (
          <motion.span
            key={s}
            className="rounded-full border border-sand/40 px-3 py-1"
            initial={{ opacity: 0, x: 16 }}
            animate={active ? { opacity: 1, x: 0 } : {}}
            transition={{ delay: 0.2 + i * 0.1 }}
          >
            {s}
          </motion.span>
        ))}
      </div>
    </div>
  );
}
