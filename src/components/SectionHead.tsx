"use client";

import { motion } from "motion/react";

/** Section header: mono kicker, big serif title rising out of a mask, and a rule that draws across. */
export default function SectionHead({ kicker, title, count, dark }: { kicker: string; title: string; count?: string; dark?: boolean }) {
  return (
    <div className="relative mb-6">
      <div className="flex items-end justify-between gap-6 pb-4">
        <div>
          <motion.div
            className={`mono-label mb-3 ${dark ? "text-cu-2" : "text-cu"}`}
            initial={{ opacity: 0, x: -12 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.6 }}
            transition={{ duration: 0.7 }}
          >
            {kicker}
          </motion.div>
          <motion.h2
            className="mask-y pb-[0.08em] font-serif text-[clamp(3rem,9vw,9rem)] leading-[0.9] tracking-[-0.03em]"
            initial="hidden"
            whileInView="shown"
            viewport={{ once: true, amount: 0.3 }}
          >
            <motion.span
              className="inline-block"
              variants={{ hidden: { y: "105%" }, shown: { y: 0 } }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
            >
              {title}
            </motion.span>
          </motion.h2>
        </div>
        {count && <span className="mono-label pb-3">{count}</span>}
      </div>
      <motion.div
        className={`h-[1.5px] origin-left ${dark ? "bg-sand/60" : "bg-ink"}`}
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 1 }}
        transition={{ duration: 1.4, ease: [0.7, 0, 0.2, 1] }}
      />
    </div>
  );
}
