import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Flower2, Globe, Search, X } from 'lucide-react';
import { extractApiError, flowerService, resolveAssetUrl } from '../services/api';
import type { FlowerSpecies } from '../types';

export const FlowersPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [flowers, setFlowers] = useState<FlowerSpecies[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selected, setSelected] = useState<FlowerSpecies | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    flowerService
      .getAll(search.trim() || undefined, category === 'All' ? undefined : category)
      .then((res) => {
        if (!active) return;
        setFlowers(res.flowers);
        setCategories(['All', ...res.categories]);
        const highlightId = searchParams.get('highlight');
        if (highlightId) {
          const found = res.flowers.find((f) => f.id === Number(highlightId));
          if (found) setSelected(found);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(extractApiError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, searchParams]);

  return (
    <div className="min-h-screen bg-obsidian pt-24 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.24em] text-gold-soft">
            Oxford 102 Taxonomy
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold text-ivory sm:text-5xl">
            Botanical Information Library
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ivory/70">
            Explore curated species records stored in MySQL, including scientific binomials,
            plant families, geographic origins, bloom seasons, and morphological notes.
          </p>
        </div>

        {/* Search and Category Filters */}
        <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-400/70" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search common name, scientific name, or family..."
              className="w-full rounded-xl border border-emerald-500/20 bg-charcoal py-3 pl-10 pr-4 text-sm text-ivory placeholder-ivory/40 outline-none focus:border-gold-soft"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  category === cat
                    ? 'border border-gold-soft/50 bg-gold-soft/20 text-gold-bright'
                    : 'border border-emerald-500/20 bg-charcoal text-ivory/70 hover:text-ivory'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="glass-panel mt-10 rounded-2xl p-12 text-center text-sm text-ivory/70">
            Loading botanical records...
          </div>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-red-400/35 bg-red-500/10 p-6 text-sm text-red-200">
            {error}
          </div>
        ) : flowers.length === 0 ? (
          <div className="glass-panel mt-10 rounded-2xl p-12 text-center text-sm text-ivory/65">
            No flower species matched your search filter.
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {flowers.map((flower) => (
              <article
                key={flower.id}
                onClick={() => setSelected(flower)}
                className="glass-panel group cursor-pointer overflow-hidden rounded-2xl transition hover:border-gold-soft/45"
              >
                <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-forest-900 via-forest-950 to-obsidian">
                  {flower.image_url ? (
                    <img
                      src={resolveAssetUrl(flower.image_url)}
                      alt={flower.common_name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center">
                      <Flower2 className="h-10 w-10 text-emerald-400/60" />
                      <span className="mt-2 font-mono text-[11px] text-ivory/40">
                        Class #{flower.class_index}
                      </span>
                    </div>
                  )}
                  <span className="absolute right-3 top-3 rounded-full border border-emerald-400/30 bg-obsidian/75 px-3 py-1 font-mono text-[11px] text-emerald-300 backdrop-blur-md">
                    {flower.category}
                  </span>
                </div>

                <div className="p-6">
                  <h2 className="font-display text-2xl font-semibold text-ivory">
                    {flower.common_name}
                  </h2>
                  <p className="text-sm italic text-gold-soft">{flower.scientific_name}</p>
                  <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-ivory/70">
                    {flower.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-emerald-500/15 pt-3 font-mono text-[11px] text-ivory/55">
                    <span>{flower.family}</span>
                    <span className="text-emerald-300">Inspect Details →</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => {
            setSelected(null);
            if (searchParams.has('highlight')) setSearchParams({});
          }}
        >
          <div
            className="glass-panel-gold relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                if (searchParams.has('highlight')) setSearchParams({});
              }}
              aria-label="Close detail dialog"
              className="absolute right-5 top-5 rounded-full bg-obsidian/80 p-2 text-ivory/70 hover:text-ivory"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="font-mono text-xs uppercase tracking-widest text-emerald-300">
              Oxford Class #{selected.class_index} · {selected.family}
            </span>
            <h2 className="mt-2 font-display text-4xl font-semibold text-ivory">
              {selected.common_name}
            </h2>
            <p className="text-base italic text-gold-soft">{selected.scientific_name}</p>

            {selected.image_url && (
              <img
                src={resolveAssetUrl(selected.image_url)}
                alt={selected.common_name}
                className="mt-5 h-60 w-full rounded-2xl object-cover"
              />
            )}

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-2.5 rounded-xl bg-obsidian/70 p-3.5 text-xs">
                <Globe className="h-4 w-4 text-emerald-400" />
                <div>
                  <p className="text-ivory/50">Native Region</p>
                  <p className="font-medium text-ivory">{selected.origin_region}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-obsidian/70 p-3.5 text-xs">
                <Calendar className="h-4 w-4 text-gold-soft" />
                <div>
                  <p className="text-ivory/50">Bloom Season</p>
                  <p className="font-medium text-ivory">{selected.bloom_season}</p>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-sm leading-relaxed text-ivory/80">
              <p>{selected.description}</p>
              {selected.botanical_notes && (
                <div className="rounded-xl border border-emerald-500/20 bg-obsidian/60 p-4 text-xs text-ivory/75">
                  <p className="mb-1 font-mono uppercase tracking-wider text-gold-soft">
                    Morphological Recognition Notes
                  </p>
                  {selected.botanical_notes}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
