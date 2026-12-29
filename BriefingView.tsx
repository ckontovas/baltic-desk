import React, { useState } from 'react';
import { ArrowRight, Ship } from 'lucide-react';
import { VoyageScenario } from '../types/chartering';
import { formatUsd } from '../utils/voyageMath';

interface BriefingViewProps {
  scenarios: VoyageScenario[];
  selectedScenario: VoyageScenario;
  onSelectScenario: (scenario: VoyageScenario) => void;
  onStartEstimator: () => void;
  onStartNegotiation: () => void;
}

const VesselImage: React.FC<{ src: string; alt: string; className?: string }> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
}) => {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0F3D5E] to-[#1E4F73] flex flex-col items-center justify-center text-white/80 p-6">
        <Ship className="w-10 h-10 mb-2 stroke-[1.5]" />
        <span className="text-xs font-medium text-center">{alt}</span>
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export const BriefingView: React.FC<BriefingViewProps> = ({
  scenarios,
  selectedScenario,
  onSelectScenario,
  onStartEstimator,
  onStartNegotiation,
}) => {
  const [orderMode, setOrderMode] = useState<'telex' | 'plain'>('telex');

  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-8 md:py-10 space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <p className="text-xs font-medium text-[#4B5563] tracking-wide">
              Postgraduate Shipbroking Bench <span aria-hidden="true">·</span> Owner&rsquo;s Broker Mandate <span aria-hidden="true">·</span> {selectedScenario.code}
            </p>
            <h1
              className="font-display text-[clamp(2rem,3.4vw,3.1rem)] leading-[1.08] font-semibold tracking-tight text-[#0F172A]"
              style={{ textWrap: 'balance' }}
            >
              {selectedScenario.title}
            </h1>
            <p className="text-[15.5px] leading-[1.65] text-[#374151] max-w-[60ch]">
              Act as the Owner&rsquo;s competitive shipbroker for{' '}
              <span className="font-semibold text-[#111827]">{selectedScenario.vesselName}</span>.
              Model your voyage economics, verify deadweight cargo capacity and laytime exposure,
              then negotiate firm offers to fix the vessel on behalf of your principal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={onStartEstimator}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F3D5E] rounded-md hover:bg-[#0B2E47] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F3D5E]"
            >
              Open Voyage Estimator
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onStartNegotiation}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F3D5E] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F3D5E]"
            >
              Go to Negotiation Desk
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-lg overflow-hidden border border-[#E2E6EC] min-h-[280px] lg:min-h-[340px]">
          <VesselImage
            src={selectedScenario.imageUrl}
            alt={`${selectedScenario.vesselName} — ${selectedScenario.segment}`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B1928]/80 via-[#0B1928]/20 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-6 text-white flex items-end justify-between gap-4">
            <div>
              <p className="text-xs text-white/80">
                {selectedScenario.segment} <span aria-hidden="true">·</span> {selectedScenario.dwt.toLocaleString()} DWT <span aria-hidden="true">·</span> Built {selectedScenario.builtYear}
              </p>
              <p className="font-display text-xl font-semibold mt-0.5">{selectedScenario.vesselName}</p>
            </div>
            <p className="font-mono text-xs text-white/90 text-right tabular-nums">
              {selectedScenario.routeLabel}
            </p>
          </div>
        </div>
      </section>

      {/* Full-width 4-column Benchmark Strip below Hero */}
      <section
        aria-label="Key commercial benchmarks"
        className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E6EC] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#E2E6EC]"
      >
        <div className="p-5">
          <p className="text-xs text-[#6B7280]">Owner&rsquo;s Target TCE</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F3D5E] mt-1">
            {formatUsd(selectedScenario.ownerTargetTce)}
            <span className="text-xs font-normal text-[#6B7280] ml-1">/day</span>
          </p>
          <p className="text-xs text-[#4B5563] mt-1">Ideal fixing benchmark</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#6B7280]">Owner&rsquo;s Walk-Away Floor</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#111827] mt-1">
            {formatUsd(selectedScenario.ownerMinTce)}
            <span className="text-xs font-normal text-[#6B7280] ml-1">/day</span>
          </p>
          <p className="text-xs text-[#4B5563] mt-1">Daily OPEX: {formatUsd(selectedScenario.dailyOpex)}/day</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#6B7280]">Market Index Benchmark</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#111827] mt-1">
            {formatUsd(selectedScenario.marketTce)}
            <span className="text-xs font-normal text-[#6B7280] ml-1">/day</span>
          </p>
          <p className="text-xs text-[#4B5563] mt-1">{selectedScenario.viaLabel}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[#6B7280]">Charterer&rsquo;s Opening Bid</p>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#B45309] mt-1">
            {formatUsd(selectedScenario.chartererInitialFreight, 2)}
            <span className="text-xs font-normal text-[#6B7280] ml-1">/mt</span>
          </p>
          <p className="text-xs text-[#4B5563] mt-1">
            {selectedScenario.worldscaleFlatRate
              ? `WS ${Math.round((selectedScenario.chartererInitialFreight / selectedScenario.worldscaleFlatRate) * 100)} (${selectedScenario.charterParty})`
              : selectedScenario.charterParty}
          </p>
        </div>
      </section>

      {/* Active Cargo Order & Vessel Particulars */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E6EC] pb-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#111827]">
                Charterer&rsquo;s Cargo Order
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                {selectedScenario.chartererName} <span aria-hidden="true">·</span> {selectedScenario.chartererDesk}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F1F3F6] rounded-md">
              <button
                type="button"
                onClick={() => setOrderMode('telex')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  orderMode === 'telex'
                    ? 'bg-white text-[#0F3D5E] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                Market Telex
              </button>
              <button
                type="button"
                onClick={() => setOrderMode('plain')}
                className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors cursor-pointer whitespace-nowrap ${
                  orderMode === 'plain'
                    ? 'bg-white text-[#0F3D5E] shadow-xs'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                Plain English
              </button>
            </div>
          </div>

          {orderMode === 'telex' ? (
            <pre className="font-mono text-[13px] leading-[1.75] text-[#1E293B] bg-[#F8FAFC] border border-[#E2E6EC] rounded-md p-4 whitespace-pre-wrap break-words">
              {selectedScenario.orderTelex}
            </pre>
          ) : (
            <p className="text-[15px] leading-[1.7] text-[#374151]">
              {selectedScenario.orderPlainEnglish}
            </p>
          )}

          <div className="pt-2 border-t border-[#E2E6EC]">
            <h3 className="text-sm font-semibold text-[#111827] mb-3">Seminar Learning Objectives</h3>
            <ol className="space-y-2 text-sm text-[#374151] list-decimal list-inside">
              {selectedScenario.learningObjectives.map((obj, idx) => (
                <li key={idx} className="leading-relaxed">
                  {obj}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-4">
          <div className="border-b border-[#E2E6EC] pb-4">
            <h2 className="font-display text-xl font-semibold text-[#111827]">
              Vessel Particulars
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              IMO {selectedScenario.imoNumber} <span aria-hidden="true">·</span> Flag: {selectedScenario.flag}
            </p>
          </div>
          <dl className="divide-y divide-[#F1F3F6] text-sm">
            {[
              ['Summer Deadweight', `${selectedScenario.dwt.toLocaleString()} MT`],
              ['Constants, FW & Stores', `${selectedScenario.constantsMt.toLocaleString()} MT`],
              ['Cargo Capacity (Grain/Cubic)', `${selectedScenario.grainCapacityCbm.toLocaleString()} cbm`],
              ['Cargo Gear / Coating', selectedScenario.gearDescription],
              ['Open Position', selectedScenario.currentPosition],
              ['Ballast Leg Distance', `${selectedScenario.ballastNm.toLocaleString()} NM @ ${selectedScenario.ballastSpeedKn} kn`],
              ['Laden Leg Distance', `${selectedScenario.ladenNm.toLocaleString()} NM @ ${selectedScenario.ladenSpeedKn} kn`],
              ['Bunker Prices (VLSFO / MGO)', `$${selectedScenario.vlsfoPricePerMt} / $${selectedScenario.mgoPricePerMt} per MT`],
              ['Charterparty Form', selectedScenario.charterParty],
            ].map(([label, value]) => (
              <div key={label} className="py-2.5 flex items-baseline justify-between gap-4">
                <dt className="text-[#6B7280] shrink-0">{label}</dt>
                <dd className="font-mono text-[12.5px] font-medium text-[#111827] text-right tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Case Library */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E2E6EC] pb-3">
          <h2 className="font-display text-2xl font-semibold text-[#111827]">
            Case Library
          </h2>
          <p className="text-xs text-[#6B7280]">
            Select a dry bulk or clean product tanker mandate to load into the estimator and negotiation desk
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {scenarios.map((scenario) => {
            const isSelected = scenario.id === selectedScenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => onSelectScenario(scenario)}
                className={`group text-left bg-white rounded-lg overflow-hidden border transition-colors duration-150 flex flex-col cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D5E] ${
                  isSelected
                    ? 'border-[#0F3D5E] ring-1 ring-[#0F3D5E]'
                    : 'border-[#E2E6EC] hover:border-[#94A3B8]'
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#E2E8F0]">
                  <VesselImage
                    src={scenario.imageUrl}
                    alt={`${scenario.vesselName} — ${scenario.title}`}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <p className="text-[11.5px] text-[#6B7280]">
                      {scenario.code} <span aria-hidden="true">·</span> {scenario.segment} <span aria-hidden="true">·</span> {scenario.difficulty}
                    </p>
                    <h3 className="text-[15px] font-semibold text-[#111827] mt-1 leading-snug">
                      {scenario.title}
                    </h3>
                    <p className="text-xs text-[#4B5563] mt-1">{scenario.vesselName}</p>
                  </div>
                  <div className="pt-2.5 border-t border-[#F1F3F6] flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums text-[#374151]">
                      Target {formatUsd(scenario.ownerTargetTce)}/d
                    </span>
                    <span className={`font-semibold ${isSelected ? 'text-[#0F3D5E]' : 'text-[#6B7280]'}`}>
                      {isSelected ? 'Active Case' : 'Load Case'}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
