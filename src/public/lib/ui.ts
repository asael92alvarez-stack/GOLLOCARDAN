const buttonBase =
  'inline-flex items-center justify-center gap-2 rounded-plate px-5 py-3 text-[13px] font-extrabold uppercase tracking-[0.08em] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60';

export const btnPrimary = `${buttonBase} bg-amber text-ink hover:brightness-95`;
export const btnInk = `${buttonBase} bg-ink text-paper hover:bg-graphite`;
export const btnOutline = `${buttonBase} border-2 border-ink/80 text-ink hover:bg-ink hover:text-paper`;
export const btnOnDark = `${buttonBase} border-2 border-paper/35 text-paper hover:border-amber hover:text-amber`;
export const btnSmall = 'px-3.5 py-2 text-[11px] tracking-[0.06em]';

export const eyebrow = 'font-mono text-[11px] font-semibold uppercase tracking-[0.18em]';

export const sectionTitle = 'text-3xl font-black uppercase leading-[0.95] tracking-[-0.02em] sm:text-4xl lg:text-5xl';

export const inputClass =
  'w-full rounded-plate border-2 border-ink/20 bg-surface px-3.5 py-2.5 text-[15px] text-ink placeholder:text-steel/80 transition-colors focus:border-ink focus:outline-none aria-[invalid=true]:border-red';

export const labelClass = 'mb-1.5 block font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-steel';
