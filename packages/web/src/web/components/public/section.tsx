import type { ReactNode } from "react";
import { motion } from "framer-motion";

export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-brand-600">{children}</p>;
}

export function SectionHeading({ eyebrow, title, description, align = "left" }: { eyebrow?: string; title: string; description?: string; align?: "left" | "center" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5 }}
      className={`mb-10 max-w-2xl ${align === "center" ? "mx-auto text-center" : ""}`}
    >
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="text-3xl font-extrabold leading-tight text-brand-900 sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-mist-500">{description}</p>}
    </motion.div>
  );
}

/** Bandeau de page (en-tête) avec image et voile bleu foncé. */
export function PageBanner({ eyebrow, title, description, image, children }: { eyebrow: string; title: string; description: string; image: string; children?: ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-900">
      <img src={image} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-35" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-900 via-brand-900/85 to-brand-800/60" />
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="max-w-3xl">
          <Eyebrow>
            <span className="text-sun-300">{eyebrow}</span>
          </Eyebrow>
          <h1 className="text-4xl font-extrabold leading-tight text-white sm:text-5xl">{title}</h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-brand-100 sm:text-lg">{description}</p>
          {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
        </motion.div>
      </div>
    </section>
  );
}
