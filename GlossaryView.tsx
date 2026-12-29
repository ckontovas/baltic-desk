import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { CHARTERING_GLOSSARY, GlossaryTerm } from '../data/glossary';
import { formatNum, formatUsd } from '../utils/voyageMath';

const CATEGORIES: ('All' | GlossaryTerm['category'])[] = [
  'All',
  'Pricing & Finance',
  'Laytime & Ports',
  'Contract Clauses',
  'Negotiation',
];

export const GlossaryView: React.FC = () => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | GlossaryTerm['category']>('All');

  // Interactive Laytime & Demurrage Settlement mini-calculator
  const [cargoMt, setCargoMt] = useState(66000);
  const [ratePerDay, setRatePerDay] = useState(10000);
  const [actualDaysUsed, setActualDaysUsed] = useState(8.25);
  const [demurrageRate, setDemurrageRate] = useState(18500);
  const [despatchMode, setDespatchMode] = useState<'HD' | 'FD'>('HD');

  const allowedDays = Math.max(0.1, cargoMt / Math.max(1, ratePerDay));
  const diffDays = actualDaysUsed - allowedDays;
  const isDemurrage = diffDays > 0;
  const settlementUsd = isDemurrage
    ? diffDays * demurrageRate
    : despatchMode === 'HD'
    ? Math.abs(diffDays) * demurrageRate * 0.5
    : 0;

  const filteredTerms = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHARTERING_GLOSSARY.filter((item) => {
      const catOk = category === 'All' || item.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        (item.abbr ?? '').toLowerCase().includes(q) ||
        item.definition.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-8 space-y-8">
      <div className="border-b border-[#E2E6EC] pb-5">
        <p className="text-xs text-[#6B7280]">UK Postgraduate Chartering Reference</p>
        <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#0F172A] mt-1">
          Glossary &amp; Laytime Settlement Calculator
        </h1>
      </div>

      {/* Interactive Laytime / Demurrage Calculator */}
      <section className="bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2E6EC] pb-3">
          <h2 className="font-display text-xl font-semibold text-[#111827]">
            Laytime, Demurrage &amp; Despatch Calculator
          </h2>
          <p className="text-xs text-[#6B7280]">
            Dry bulk settlement: &ldquo;Once on demurrage, always on demurrage&rdquo;
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label htmlFor="lt-cargo" className="block text-xs text-[#4B5563] mb-1">
                Cargo (MT)
              </label>
              <input
                id="lt-cargo"
                type="number"
                step={500}
                value={cargoMt}
                onChange={(e) => setCargoMt(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="lt-rate" className="block text-xs text-[#4B5563] mb-1">
                Rate (MT/day)
              </label>
              <input
                id="lt-rate"
                type="number"
                step={500}
                value={ratePerDay}
                onChange={(e) => setRatePerDay(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="lt-used" className="block text-xs text-[#4B5563] mb-1">
                Time Used (days)
              </label>
              <input
                id="lt-used"
                type="number"
                step={0.25}
                value={actualDaysUsed}
                onChange={(e) => setActualDaysUsed(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="lt-dem" className="block text-xs text-[#4B5563] mb-1">
                Demurrage ($/d)
              </label>
              <input
                id="lt-dem"
                type="number"
                step={500}
                value={demurrageRate}
                onChange={(e) => setDemurrageRate(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md"
              />
            </div>
            <div>
              <label htmlFor="lt-desp" className="block text-xs text-[#4B5563] mb-1">
                Despatch
              </label>
              <select
                id="lt-desp"
                value={despatchMode}
                onChange={(e) => setDespatchMode(e.target.value as 'HD' | 'FD')}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-md bg-white"
              >
                <option value="HD">HD (50%)</option>
                <option value="FD">FD (0%)</option>
              </select>
            </div>
          </div>

          <div className="lg:col-span-4 bg-[#F8FAFC] border border-[#E2E6EC] rounded-md p-4 space-y-1.5">
            <p className="text-xs text-[#6B7280]">
              Allowed Laytime:{' '}
              <span className="font-mono font-semibold text-[#111827]">
                {formatNum(allowedDays, 2)} days
              </span>{' '}
              ({formatNum(diffDays, 2)}d variance)
            </p>
            <p
              className={`font-mono tabular-nums text-2xl font-semibold ${
                isDemurrage ? 'text-[#0F6E4E]' : 'text-[#B45309]'
              }`}
            >
              {formatUsd(settlementUsd)}
            </p>
            <p className="text-xs font-medium text-[#374151]">
              {isDemurrage
                ? 'Demurrage payable by Charterer to Owner'
                : despatchMode === 'HD'
                ? 'Half Despatch payable by Owner to Charterer'
                : 'Free Despatch — zero payable by Owner'}
            </p>
          </div>
        </div>
      </section>

      {/* Search & Filter Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EAECEF] rounded-md">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer whitespace-nowrap transition-colors ${
                category === cat ? 'bg-white text-[#0F3D5E] shadow-xs' : 'text-[#4B5563]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search term or acronym (e.g. SHINC)..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
          />
        </div>
      </div>

      {/* Terms Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredTerms.map((item) => (
          <article
            key={item.term}
            className="bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-2.5"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-base font-semibold text-[#111827]">{item.term}</h3>
              {item.abbr && (
                <span className="font-mono text-xs font-semibold text-[#0F3D5E] shrink-0">
                  {item.abbr}
                </span>
              )}
            </div>
            <p className="text-[11.5px] text-[#6B7280]">{item.category}</p>
            <p className="text-sm text-[#374151] leading-relaxed">{item.definition}</p>
            <p className="text-xs text-[#4B5563] pt-2 border-t border-[#F1F3F6] leading-relaxed">
              <span className="font-semibold text-[#111827]">Broker Practice: </span>
              {item.brokerTip}
            </p>
          </article>
        ))}
        {filteredTerms.length === 0 && (
          <p className="text-sm text-[#6B7280] col-span-full py-6">
            No glossary entries matched &ldquo;{query}&rdquo;.
          </p>
        )}
      </div>
    </div>
  );
};
