import React, { useState } from 'react';
import { ArrowRight, Calculator, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { EstimateInputs, EstimateOutputs, VoyageScenario } from '../types/chartering';
import { formatNum, formatUsd, getTceStatusLabel } from '../utils/voyageMath';
import { RevenueAllocationBar, TceSensitivityChart, VoyageTimelineSvg } from './VoyageVisuals';

interface EstimatorViewProps {
  scenario: VoyageScenario;
  inputs: EstimateInputs;
  outputs: EstimateOutputs;
  onChangeInputs: (next: EstimateInputs) => void;
  onResetInputs: () => void;
  onProceedToNegotiation: () => void;
}

const LAYTIME_OPTIONS = ['SHINC', 'SHEX UU', 'SSHEX UU', 'SSHEX EIU', 'SHINC (72 hrs ttl)'];

export const EstimatorView: React.FC<EstimatorViewProps> = ({
  scenario,
  inputs,
  outputs,
  onChangeInputs,
  onResetInputs,
  onProceedToNegotiation,
}) => {
  const [showFormulas, setShowFormulas] = useState(false);
  const [practiceMode, setPracticeMode] = useState(false);
  const [guessDays, setGuessDays] = useState('');
  const [guessTce, setGuessTce] = useState('');
  const [guessBreakeven, setGuessBreakeven] = useState('');
  const [checkedPractice, setCheckedPractice] = useState(false);

  const updateField = <K extends keyof EstimateInputs>(key: K, value: EstimateInputs[K]) => {
    onChangeInputs({ ...inputs, [key]: value });
  };

  const tceStatus = getTceStatusLabel(
    outputs.tcePerDay,
    scenario.ownerTargetTce,
    scenario.ownerMinTce,
    inputs.dailyOpex
  );

  const toneClasses: Record<typeof tceStatus.tone, string> = {
    spruce: 'text-[#0F6E4E]',
    admiralty: 'text-[#0F3D5E]',
    ochre: 'text-[#B45309]',
    crimson: 'text-[#B91C1C]',
  };

  const checkTolerance = (guessStr: string, actual: number, tol: number) => {
    const parsed = Number(guessStr);
    if (!Number.isFinite(parsed) || guessStr.trim() === '') return null;
    return Math.abs(parsed - actual) <= tol;
  };

  const daysOk = checkedPractice ? checkTolerance(guessDays, outputs.totalVoyageDays, 0.5) : null;
  const tceOk = checkedPractice ? checkTolerance(guessTce, outputs.tcePerDay, 250) : null;
  const beOk = checkedPractice ? checkTolerance(guessBreakeven, outputs.breakevenFreightForOpex, 0.35) : null;

  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-8 space-y-6">
      {/* Page Header & Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5">
        <div>
          <p className="text-xs text-[#6B7280]">
            {scenario.code} <span aria-hidden="true">·</span> {scenario.vesselName} <span aria-hidden="true">·</span> {scenario.routeLabel}
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#0F172A] mt-1">
            Voyage Estimator &amp; TCE Model
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-[#EAECEF] rounded-md">
            <button
              type="button"
              onClick={() => {
                setPracticeMode(false);
                setCheckedPractice(false);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer whitespace-nowrap transition-colors ${
                !practiceMode ? 'bg-white text-[#0F3D5E] shadow-xs' : 'text-[#4B5563]'
              }`}
            >
              Live Model
            </button>
            <button
              type="button"
              onClick={() => setPracticeMode(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer whitespace-nowrap transition-colors ${
                practiceMode ? 'bg-white text-[#0F3D5E] shadow-xs' : 'text-[#4B5563]'
              }`}
            >
              Exam Check Mode
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowFormulas((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
          >
            <Calculator className="w-3.5 h-3.5" />
            {showFormulas ? 'Hide Formulas' : 'Show Formulas'}
          </button>
          <button
            type="button"
            onClick={onResetInputs}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#374151] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* DWCC Warning if Overloaded */}
      {outputs.isOverDwcc && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Deadweight Cargo Capacity Exceeded:</span>{' '}
            Available DWCC is{' '}
            <span className="font-mono tabular-nums font-semibold">
              {Math.round(outputs.dwccMt).toLocaleString()} MT
            </span>{' '}
            ({scenario.dwt.toLocaleString()} DWT − {scenario.constantsMt.toLocaleString()} constants −{' '}
            {inputs.bunkerSafetyReserveMt.toLocaleString()} bunker reserve). Cargo intake exceeds DWCC by{' '}
            <span className="font-mono tabular-nums font-semibold">
              {Math.round(outputs.dwccExcessMt).toLocaleString()} MT
            </span>
            . Reduce cargo quantity or optimise bunker reserve before offering firm.
          </div>
        </div>
      )}

      {/* Two-Zone Sandbox Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Inputs & Sliders (5 cols) */}
        <section className="xl:col-span-5 bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-6">
          <h2 className="font-display text-lg font-semibold text-[#111827] border-b border-[#E2E6EC] pb-3">
            01. Voyage &amp; Commercial Inputs
          </h2>

          {/* Freight & Cargo */}
          <div className="space-y-4">
            <div className="flex items-baseline justify-between">
              <label htmlFor="freight-rate" className="text-sm font-medium text-[#111827]">
                Proposed Freight Rate ($/mt)
              </label>
              <span className="font-mono tabular-nums text-sm font-semibold text-[#0F3D5E]">
                {formatUsd(inputs.freightRate, 2)}/mt
                {outputs.worldscaleEquivalent !== undefined && (
                  <span className="text-xs font-normal text-[#6B7280] ml-1.5">
                    (WS {outputs.worldscaleEquivalent.toFixed(1)})
                  </span>
                )}
              </span>
            </div>
            <input
              id="freight-rate"
              type="range"
              min={Math.max(8, Math.floor(scenario.chartererInitialFreight - 5))}
              max={Math.ceil(scenario.ownerOpeningFreight + 6)}
              step={0.25}
              value={inputs.freightRate}
              onChange={(e) => updateField('freightRate', Number(e.target.value))}
              className="w-full accent-[#0F3D5E] cursor-pointer"
            />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="cargo-qty" className="block text-xs text-[#4B5563] mb-1">
                  Cargo Quantity (MT)
                </label>
                <input
                  id="cargo-qty"
                  type="number"
                  step={500}
                  value={inputs.cargoQty}
                  onChange={(e) => updateField('cargoQty', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
                <p className="text-[11px] text-[#6B7280] mt-1 font-mono tabular-nums">
                  DWCC max: {Math.round(outputs.dwccMt).toLocaleString()} MT
                </p>
              </div>
              <div>
                <label htmlFor="laytime-select" className="block text-xs text-[#4B5563] mb-1">
                  Laytime Terms
                </label>
                <select
                  id="laytime-select"
                  value={inputs.laytimeTerms}
                  onChange={(e) => updateField('laytimeTerms', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                >
                  {LAYTIME_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <label className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-[#4B5563] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inputs.includeCalendarAdjustment}
                    onChange={(e) => updateField('includeCalendarAdjustment', e.target.checked)}
                    className="accent-[#0F3D5E]"
                  />
                  Apply weekend/holiday calendar factor
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="addcom" className="block text-xs text-[#4B5563] mb-1">
                  Address Comm. (%)
                </label>
                <input
                  id="addcom"
                  type="number"
                  step={0.25}
                  min={0}
                  max={10}
                  value={inputs.addressCommPct}
                  onChange={(e) => updateField('addressCommPct', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="brokerage" className="block text-xs text-[#4B5563] mb-1">
                  Brokerage Comm. (%)
                </label>
                <input
                  id="brokerage"
                  type="number"
                  step={0.25}
                  min={0}
                  max={5}
                  value={inputs.brokeragePct}
                  onChange={(e) => updateField('brokeragePct', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
            </div>
          </div>

          <hr className="border-[#E2E6EC]" />

          {/* Distance, Speed & Port */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#111827]">Sea Passage &amp; Port Turnaround</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="ballast-nm" className="block text-xs text-[#4B5563] mb-1">
                  Ballast Distance (NM)
                </label>
                <input
                  id="ballast-nm"
                  type="number"
                  step={50}
                  value={inputs.ballastNm}
                  onChange={(e) => updateField('ballastNm', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="laden-nm" className="block text-xs text-[#4B5563] mb-1">
                  Laden Distance (NM)
                </label>
                <input
                  id="laden-nm"
                  type="number"
                  step={50}
                  value={inputs.ladenNm}
                  onChange={(e) => updateField('ladenNm', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="ballast-spd" className="block text-xs text-[#4B5563] mb-1">
                  Ballast Speed (kn)
                </label>
                <input
                  id="ballast-spd"
                  type="number"
                  step={0.1}
                  value={inputs.ballastSpeedKn}
                  onChange={(e) => updateField('ballastSpeedKn', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="laden-spd" className="block text-xs text-[#4B5563] mb-1">
                  Laden Speed (kn)
                </label>
                <input
                  id="laden-spd"
                  type="number"
                  step={0.1}
                  value={inputs.ladenSpeedKn}
                  onChange={(e) => updateField('ladenSpeedKn', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="load-rate" className="block text-xs text-[#4B5563] mb-1">
                  Load Rate (MT/day)
                </label>
                <input
                  id="load-rate"
                  type="number"
                  step={500}
                  value={inputs.loadRateMtPerDay}
                  onChange={(e) => updateField('loadRateMtPerDay', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="disch-rate" className="block text-xs text-[#4B5563] mb-1">
                  Discharge Rate (MT/day)
                </label>
                <input
                  id="disch-rate"
                  type="number"
                  step={500}
                  value={inputs.dischRateMtPerDay}
                  onChange={(e) => updateField('dischRateMtPerDay', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
            </div>
            <div>
              <div className="flex items-baseline justify-between mb-1">
                <label htmlFor="weather-margin" className="text-xs text-[#4B5563]">
                  Weather Margin (%)
                </label>
                <span className="font-mono text-xs text-[#111827] tabular-nums">
                  {inputs.weatherMarginPct}%
                </span>
              </div>
              <input
                id="weather-margin"
                type="range"
                min={0}
                max={20}
                step={1}
                value={inputs.weatherMarginPct}
                onChange={(e) => updateField('weatherMarginPct', Number(e.target.value))}
                className="w-full accent-[#0F3D5E] cursor-pointer"
              />
            </div>
          </div>

          <hr className="border-[#E2E6EC]" />

          {/* Bunkers & Disbursements */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-[#111827]">Bunkers &amp; Port Disbursements</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="vlsfo-price" className="block text-xs text-[#4B5563] mb-1">
                  VLSFO Price ($/mt)
                </label>
                <input
                  id="vlsfo-price"
                  type="number"
                  step={10}
                  value={inputs.vlsfoPricePerMt}
                  onChange={(e) => updateField('vlsfoPricePerMt', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="mgo-price" className="block text-xs text-[#4B5563] mb-1">
                  MGO Price ($/mt)
                </label>
                <input
                  id="mgo-price"
                  type="number"
                  step={10}
                  value={inputs.mgoPricePerMt}
                  onChange={(e) => updateField('mgoPricePerMt', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="load-da" className="block text-xs text-[#4B5563] mb-1">
                  Load Port D/A ($)
                </label>
                <input
                  id="load-da"
                  type="number"
                  step={1000}
                  value={inputs.loadPortDa}
                  onChange={(e) => updateField('loadPortDa', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="disch-da" className="block text-xs text-[#4B5563] mb-1">
                  Disch Port D/A ($)
                </label>
                <input
                  id="disch-da"
                  type="number"
                  step={1000}
                  value={inputs.dischPortDa}
                  onChange={(e) => updateField('dischPortDa', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="canal-tolls" className="block text-xs text-[#4B5563] mb-1">
                  Canal / Transit Tolls ($)
                </label>
                <input
                  id="canal-tolls"
                  type="number"
                  step={5000}
                  value={inputs.canalTolls}
                  onChange={(e) => updateField('canalTolls', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
              <div>
                <label htmlFor="misc-exp" className="block text-xs text-[#4B5563] mb-1">
                  Hold Prep / Misc ($)
                </label>
                <input
                  id="misc-exp"
                  type="number"
                  step={1000}
                  value={inputs.miscExpenses}
                  onChange={(e) => updateField('miscExpenses', Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Right Zone: Visual Stage + Ledger (7 cols) */}
        <section className="xl:col-span-7 space-y-6">
          {/* Practice Check Mode Panel */}
          {practiceMode && !checkedPractice ? (
            <div className="bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-5">
              <div className="border-b border-[#E2E6EC] pb-3">
                <h2 className="font-display text-xl font-semibold text-[#111827]">
                  Exam Check: Verify Your Manual Estimate
                </h2>
                <p className="text-sm text-[#4B5563] mt-1">
                  Live totals are paused. Using the inputs on the left, calculate the voyage duration,
                  net Time Charter Equivalent (TCE), and OPEX breakeven rate by hand or spreadsheet.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="guess-days" className="block text-xs font-medium text-[#374151] mb-1">
                    Total Voyage Days
                  </label>
                  <input
                    id="guess-days"
                    type="number"
                    step="0.1"
                    placeholder="e.g. 34.2"
                    value={guessDays}
                    onChange={(e) => setGuessDays(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
                  />
                </div>
                <div>
                  <label htmlFor="guess-tce" className="block text-xs font-medium text-[#374151] mb-1">
                    Net TCE ($/day)
                  </label>
                  <input
                    id="guess-tce"
                    type="number"
                    step="10"
                    placeholder="e.g. 16800"
                    value={guessTce}
                    onChange={(e) => setGuessTce(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
                  />
                </div>
                <div>
                  <label htmlFor="guess-be" className="block text-xs font-medium text-[#374151] mb-1">
                    OPEX Breakeven ($/mt)
                  </label>
                  <input
                    id="guess-be"
                    type="number"
                    step="0.1"
                    placeholder="e.g. 22.40"
                    value={guessBreakeven}
                    onChange={(e) => setGuessBreakeven(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCheckedPractice(true);
                  setShowFormulas(true);
                }}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0F3D5E] rounded-md hover:bg-[#0B2E47] cursor-pointer"
              >
                Check Answers &amp; Reveal Solution
              </button>
            </div>
          ) : (
            <>
              {/* Practice Feedback Banner */}
              {practiceMode && checkedPractice && (
                <div className="bg-white border border-[#0F3D5E] rounded-lg p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#0F3D5E]">Manual Calculation Results</h3>
                    <button
                      type="button"
                      onClick={() => setCheckedPractice(false)}
                      className="text-xs font-medium text-[#0F3D5E] underline cursor-pointer"
                    >
                      Try Again
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    {[
                      {
                        label: 'Voyage Days',
                        guess: guessDays || '—',
                        actual: `${formatNum(outputs.totalVoyageDays, 1)} d`,
                        ok: daysOk,
                      },
                      {
                        label: 'Net TCE',
                        guess: guessTce ? formatUsd(Number(guessTce)) : '—',
                        actual: `${formatUsd(outputs.tcePerDay)}/d`,
                        ok: tceOk,
                      },
                      {
                        label: 'OPEX Breakeven',
                        guess: guessBreakeven ? `$${Number(guessBreakeven).toFixed(2)}` : '—',
                        actual: `$${outputs.breakevenFreightForOpex.toFixed(2)}/mt`,
                        ok: beOk,
                      },
                    ].map((row) => (
                      <div key={row.label} className="p-3 bg-[#F8FAFC] rounded-md border border-[#E2E6EC]">
                        <p className="text-[#6B7280]">{row.label}</p>
                        <p className="font-mono tabular-nums mt-1 text-[#111827]">
                          Yours: {row.guess} / Exact: {row.actual}
                        </p>
                        <p
                          className={`mt-1 inline-flex items-center gap-1 font-semibold ${
                            row.ok ? 'text-[#0F6E4E]' : 'text-[#B45309]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {row.ok === null ? 'Not entered' : row.ok ? 'Within tolerance' : 'Review formula below'}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Primary TCE Readout Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E6EC] rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-[#E2E6EC]">
                <div className="p-5">
                  <p className="text-xs text-[#6B7280]">Net TCE</p>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F3D5E] mt-1">
                    {formatUsd(outputs.tcePerDay)}
                  </p>
                  <p className={`text-xs font-medium mt-1 ${toneClasses[tceStatus.tone]}`}>
                    {tceStatus.label}
                  </p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#6B7280]">Net Margin vs OPEX</p>
                  <p
                    className={`font-mono tabular-nums text-2xl font-semibold mt-1 ${
                      outputs.dailyOpexMargin >= 0 ? 'text-[#0F6E4E]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {outputs.dailyOpexMargin >= 0 ? '+' : ''}
                    {formatUsd(outputs.dailyOpexMargin)}
                  </p>
                  <p className="text-xs text-[#6B7280] mt-1">per day ({formatUsd(inputs.dailyOpex)} OPEX)</p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#6B7280]">Breakeven (OPEX)</p>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-[#111827] mt-1">
                    {formatUsd(outputs.breakevenFreightForOpex, 2)}
                  </p>
                  <p className="text-xs text-[#6B7280] mt-1">Target: {formatUsd(outputs.freightForTargetTce, 2)}/mt</p>
                </div>
                <div className="p-5">
                  <p className="text-xs text-[#6B7280]">Net Voyage Surplus</p>
                  <p className="font-mono tabular-nums text-2xl font-semibold text-[#111827] mt-1">
                    {formatUsd(outputs.netOperatingResult)}
                  </p>
                  <p className="text-xs text-[#6B7280] mt-1">
                    {formatNum(outputs.totalVoyageDays, 1)} days total
                  </p>
                </div>
              </div>

              {/* Interactive Timeline & Sensitivity Charts */}
              <div className="bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-8">
                <VoyageTimelineSvg
                  outputs={outputs}
                  scenario={scenario}
                  includeCalendar={inputs.includeCalendarAdjustment}
                />
                <hr className="border-[#E2E6EC]" />
                <TceSensitivityChart
                  inputs={inputs}
                  scenario={scenario}
                  currentOutputs={outputs}
                />
                <hr className="border-[#E2E6EC]" />
                <RevenueAllocationBar outputs={outputs} inputs={inputs} />
              </div>

              {/* Complete Voyage Statement Ledger */}
              <div className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
                <div className="px-6 py-4 border-b border-[#E2E6EC] flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-display text-lg font-semibold text-[#111827]">
                    Voyage Estimate Ledger
                  </h2>
                  <p className="text-xs text-[#6B7280]">All figures in USD · FIO basis</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-[#F8FAFC] text-[12px] text-[#4B5563] border-b border-[#E2E6EC]">
                      <tr>
                        <th className="text-left font-medium px-6 py-2.5">Line Item</th>
                        {showFormulas && <th className="text-left font-medium px-4 py-2.5">Formula / Basis</th>}
                        <th className="text-right font-medium px-6 py-2.5">Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F3F6]">
                      <tr>
                        <td className="px-6 py-2.5 text-[#111827]">Gross Freight Revenue</td>
                        {showFormulas && (
                          <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#6B7280]">
                            {inputs.cargoQty.toLocaleString()} MT × ${inputs.freightRate.toFixed(2)}
                          </td>
                        )}
                        <td className="px-6 py-2.5 text-right font-mono tabular-nums font-medium text-[#111827]">
                          {formatUsd(outputs.grossFreight)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-6 py-2.5 text-[#4B5563]">Less: Address Commission ({inputs.addressCommPct}%)</td>
                        {showFormulas && (
                          <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#6B7280]">
                            Gross × {inputs.addressCommPct}%
                          </td>
                        )}
                        <td className="px-6 py-2.5 text-right font-mono tabular-nums text-[#B91C1C]">
                          -{formatUsd(outputs.addressCommUsd)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-6 py-2.5 text-[#4B5563]">Less: Brokerage Commission ({inputs.brokeragePct}%)</td>
                        {showFormulas && (
                          <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#6B7280]">
                            Gross × {inputs.brokeragePct}%
                          </td>
                        )}
                        <td className="px-6 py-2.5 text-right font-mono tabular-nums text-[#B91C1C]">
                          -{formatUsd(outputs.brokerageUsd)}
                        </td>
                      </tr>
                      <tr className="bg-[#F8FAFC] font-semibold">
                        <td className="px-6 py-2.5 text-[#111827]">Net Freight Revenue</td>
                        {showFormulas && (
                          <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#6B7280]">
                            Gross − Total Commissions ({outputs.totalCommPct.toFixed(2)}%)
                          </td>
                        )}
                        <td className="px-6 py-2.5 text-right font-mono tabular-nums text-[#0F3D5E]">
                          {formatUsd(outputs.netFreight)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-6 py-2.5 text-[#4B5563]">
                          Bunkers — VLSFO ({formatNum(outputs.totalVlsfoMt, 1)} MT)
                        </td>
                        {showFormulas && (
                          <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#6B7280]">
                            Sea {formatNum(outputs.seaVlsfoMt, 1)}t + Port {formatNum(outputs.portVlsfoMt, 1)}t @ ${inputs.vlsfoPricePerMt}
                          </td>
                        )}
                        <td className="px-6 py-2.5 text-right font-mono tabular-nums text-[#374151]">
                          -{formatUsd(outputs.vlsfoCost)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-6 py-2.5 text-[#4B5563]">
                          Bunkers — MGO ({formatNum(outputs.totalMgoMt, 1)} MT)
                        </td>
                        {showFormulas && (
                          <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#6B7280]">
                            Sea {formatNum(outputs.seaMgoMt, 1)}t + Port {formatNum(outputs.portMgoMt, 1)}t @ ${inputs.mgoPricePerMt}
                          </td>
                        )}
                        <td className="px-6 py-2.5 text-right font-mono tabular-nums text-[#374151]">
                          -{formatUsd(outputs.mgoCost)}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-6 py-2.5 text-[#4B5563]">Port D/A (Load + Disch), Tolls &amp; Misc</td>
                        {showFormulas && (
                          <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#6B7280]">
                            ${(inputs.loadPortDa / 1000).toFixed(0)}k + ${(inputs.dischPortDa / 1000).toFixed(0)}k + ${(inputs.canalTolls / 1000).toFixed(0)}k + ${(inputs.miscExpenses / 1000).toFixed(0)}k
                          </td>
                        )}
                        <td className="px-6 py-2.5 text-right font-mono tabular-nums text-[#374151]">
                          -{formatUsd(outputs.totalPortAndCanal)}
                        </td>
                      </tr>
                      <tr className="bg-[#F8FAFC] font-semibold">
                        <td className="px-6 py-2.5 text-[#111827]">Net Operating Result (before OPEX)</td>
                        {showFormulas && (
                          <td className="px-4 py-2.5 font-mono text-[11.5px] text-[#6B7280]">
                            Net Freight − Voyage Expenses
                          </td>
                        )}
                        <td className="px-6 py-2.5 text-right font-mono tabular-nums text-[#111827]">
                          {formatUsd(outputs.netOperatingResult)}
                        </td>
                      </tr>
                      <tr className="font-semibold">
                        <td className="px-6 py-3 text-[#0F3D5E]">Time Charter Equivalent (TCE)</td>
                        {showFormulas && (
                          <td className="px-4 py-3 font-mono text-[11.5px] text-[#6B7280]">
                            Net Result ÷ {formatNum(outputs.totalVoyageDays, 2)} days
                          </td>
                        )}
                        <td className="px-6 py-3 text-right font-mono tabular-nums text-[#0F3D5E] text-base">
                          {formatUsd(outputs.tcePerDay)} / day
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E6EC] flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs text-[#4B5563]">
                    Floor rate: <span className="font-mono font-semibold text-[#111827]">{formatUsd(outputs.freightForMinTce, 2)}/mt</span>
                    <span className="mx-2" aria-hidden="true">·</span>
                    Target rate: <span className="font-mono font-semibold text-[#0F6E4E]">{formatUsd(outputs.freightForTargetTce, 2)}/mt</span>
                  </p>
                  <button
                    type="button"
                    onClick={onProceedToNegotiation}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F3D5E] rounded-md hover:bg-[#0B2E47] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Carry Rate to Negotiation
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
