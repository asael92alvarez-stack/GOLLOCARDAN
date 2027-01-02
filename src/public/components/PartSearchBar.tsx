import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Search } from 'lucide-react';

const QUICK_SEARCHES = [
  { label: 'Crucetas', query: 'cruceta' },
  { label: 'Cardanes', query: 'cardan' },
  { label: 'Toma de fuerza', query: 'TDF' },
  { label: 'Rodamientos', query: 'rodamiento' },
];

export function PartSearchBar() {
  const [value, setValue] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = value.trim();
    navigate(query ? `/catalogo?q=${encodeURIComponent(query)}` : '/catalogo');
  };

  return (
    <div className="w-full">
      <form role="search" onSubmit={handleSubmit} className="flex rounded-plate border-2 border-ink bg-surface">
        <label htmlFor="hero-search" className="sr-only">
          Buscar repuestos por pieza, marca, modelo o número OEM
        </label>
        <span className="flex items-center pl-4 text-steel">
          <Search className="h-5 w-5" aria-hidden="true" />
        </span>
        <input
          id="hero-search"
          name="q"
          type="search"
          autoComplete="off"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Pieza, marca, modelo o número OEM…"
          className="h-14 min-w-0 flex-1 bg-transparent px-3 text-base text-ink placeholder:text-steel/90 focus:outline-none"
        />
        <button
          type="submit"
          aria-label="Buscar"
          className="m-[3px] flex shrink-0 items-center justify-center rounded-plate bg-ink px-4 text-[13px] font-extrabold uppercase tracking-[0.08em] text-paper transition-colors hover:bg-graphite sm:px-5"
        >
          <Search className="h-4 w-4 sm:hidden" aria-hidden="true" />
          <span className="hidden sm:inline">Buscar</span>
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-steel">
          Búsquedas frecuentes
        </span>
        {QUICK_SEARCHES.map((item) => (
          <Link
            key={item.query}
            to={`/catalogo?q=${encodeURIComponent(item.query)}`}
            className="rounded-plate border border-ink/20 bg-paper px-2.5 py-1 font-mono text-[11px] font-medium text-ink transition-colors hover:border-ink hover:bg-amber"
          >
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
