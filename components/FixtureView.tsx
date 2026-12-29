import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clipboard,
  Loader2,
  Printer,
  Trash2,
  Award,
} from 'lucide-react';
import {
  DebriefReport,
  NegotiationMessage,
  NegotiationStatus,
  OfferTerms,
  SavedFixture,
  VoyageScenario,
} from '../types/chartering';
import { formatUsd } from '../utils/voyageMath';

interface FixtureViewProps {
  scenario: VoyageScenario;
  finalOffer: OfferTerms;
  achievedTce: number;
  status: NegotiationStatus;
  messages: NegotiationMessage[];
  subjectsChecklist: { label: string; lifted: boolean }[];
  onToggleSubject: (idx: number) => void;
  onLiftAllSubjects: () => void;
  debrief: DebriefReport | null;
  isGeneratingDebrief: boolean;
  debriefError: string | null;
  onGenerateDebrief: () => Promise<void>;
  savedFixtures: SavedFixture[];
  onLoadFixture: (fixture: SavedFixture) => void;
  onDeleteFixture: (id: string) => void;
  onGoToNegotiation: () => void;
}

export const FixtureView: React.FC<FixtureViewProps> = ({
  scenario,
  finalOffer,
  achievedTce,
  status,
  messages,
  subjectsChecklist,
  onToggleSubject,
  onLiftAllSubjects,
  debrief,
  isGeneratingDebrief,
  debriefError,
  onGenerateDebrief,
  savedFixtures,
  onLoadFixture,
  onDeleteFixture,
  onGoToNegotiation,
}) => {
  const [copied, setCopied] = useState(false);

  const allSubsLifted = subjectsChecklist.length > 0 && subjectsChecklist.every((s) => s.lifted);
  const tceDiffTarget = achievedTce - scenario.ownerTargetTce;
  const tceDiffMarket = achievedTce - scenario.marketTce;

  const buildRecapText = () =>
    [
      `CLEAN FIXTURE RECAP — ${status === 'fixed_clean' ? 'FIXED CLEAN' : status === 'on_subs' ? 'ON SUBJECTS' : 'DRAFT'}`,
      `DATE: ${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`,
      `--------------------------------------------------`,
      `OWNERS / VESSEL : ${scenario.vesselName} (IMO ${scenario.imoNumber})`,
      `CHARTERERS      : ${scenario.chartererName}`,
      `CARGO / QTY     : ${scenario.cargoName} — ${finalOffer.cargoQty.toLocaleString()} MT ${finalOffer.qtyTolerance}`,
      `LOAD / DISCH    : 1/1 SBSP ${scenario.loadPort} / ${scenario.dischargePort}`,
      `LAYCAN          : ${finalOffer.laycan}`,
      `FREIGHT RATE    : ${formatUsd(finalOffer.freightRate, 2)}/mt FIOST`,
      `LOAD / DISCH RT : ${finalOffer.loadRate.toLocaleString()} / ${finalOffer.dischRate.toLocaleString()} MT PDPR`,
      `LAYTIME TERMS   : ${finalOffer.laytimeTerms}`,
      `DEMURRAGE/DESP  : ${formatUsd(finalOffer.demurrage)} PDPR / ${finalOffer.despatchTerms}`,
      `COMMISSIONS     : ${finalOffer.addressCommPct}% ADDCOM + ${finalOffer.brokeragePct}% BROKERAGE`,
      `CHARTERPARTY    : ${finalOffer.charterParty}`,
      `SUBJECTS        : ${status === 'fixed_clean' ? 'ALL SUBJECTS LIFTED — FULLY FIXED' : finalOffer.subjects}`,
      `NET TCE (EST.)  : ${formatUsd(achievedTce)}/day`,
    ].join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildRecapText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5">
        <div>
          <p className="text-xs text-[#6B7280]">
            {scenario.vesselName} <span aria-hidden="true">·</span> {scenario.chartererName}{' '}
            <span aria-hidden="true">·</span> {messages.length} negotiation exchanges
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#0F172A] mt-1">
            Fixture Recap &amp; Postgraduate Debrief
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#374151] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
          >
            <Clipboard className="w-3.5 h-3.5" />
            {copied ? 'Copied Recap' : 'Copy Telex'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#374151] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Recap
          </button>
          <button
            type="button"
            onClick={onGenerateDebrief}
            disabled={isGeneratingDebrief || messages.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F3D5E] rounded-md hover:bg-[#0B2E47] cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGeneratingDebrief ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Preparing Assessment…
              </>
            ) : (
              <>
                <Award className="w-3.5 h-3.5" />
                Run Academic Debrief
              </>
            )}
          </button>
        </div>
      </div>

      {debriefError && (
        <div
          role="alert"
          className="no-print flex items-start gap-2.5 p-4 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{debriefError}</span>
        </div>
      )}

      {/* Main Grid: Clean Recap Sheet (7) + Subjects & Performance (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 print-sheet bg-white border border-[#E2E6EC] rounded-lg p-7 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E6EC] pb-4">
            <div>
              <p className="text-xs font-medium text-[#6B7280] tracking-wide">
                London Shipbroking Fixture Confirmation
              </p>
              <h2 className="font-display text-2xl font-semibold text-[#111827] mt-1">
                Voyage Charter Recap
              </h2>
            </div>
            <div className="text-right">
              <p
                className={`text-xs font-semibold ${
                  status === 'fixed_clean'
                    ? 'text-[#0F6E4E]'
                    : status === 'on_subs'
                    ? 'text-[#B45309]'
                    : 'text-[#4B5563]'
                }`}
              >
                {status === 'fixed_clean'
                  ? 'FULLY FIXED — CLEAN'
                  : status === 'on_subs'
                  ? 'AGREED ON SUBJECTS'
                  : status === 'walked_away'
                  ? 'NOT FIXED (WITHDRAWN)'
                  : 'WORKING DRAFT RECAP'}
              </p>
              <p className="font-mono text-xs text-[#6B7280] mt-0.5">
                {new Date().toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-[#F1F3F6] text-sm">
            {[
              ['Vessel / IMO', `${scenario.vesselName} (IMO ${scenario.imoNumber}, Built ${scenario.builtYear})`],
              ['Owner’s Mandate', `Student Broker · ${scenario.segment}`],
              ['Charterer', `${scenario.chartererName} (${scenario.chartererDesk})`],
              ['Cargo & Quantity', `${scenario.cargoName} — ${finalOffer.cargoQty.toLocaleString()} MT ${finalOffer.qtyTolerance}`],
              ['Load Port', `1/1 SBSP ${scenario.loadPort}`],
              ['Discharge Port', `1/1 SBSP ${scenario.dischargePort}`],
              ['Laycan', finalOffer.laycan],
              [
                'Freight Rate',
                `${formatUsd(finalOffer.freightRate, 2)}/mt FIOST${
                  scenario.worldscaleFlatRate
                    ? ` (WS ${((finalOffer.freightRate / scenario.worldscaleFlatRate) * 100).toFixed(1)})`
                    : ''
                }`,
              ],
              ['Load / Discharge Rates', `${finalOffer.loadRate.toLocaleString()} / ${finalOffer.dischRate.toLocaleString()} MT PDPR`],
              ['Laytime Terms', finalOffer.laytimeTerms],
              ['Demurrage / Despatch', `${formatUsd(finalOffer.demurrage)} PDPR / ${finalOffer.despatchTerms}`],
              ['Commissions', `${finalOffer.addressCommPct}% Address + ${finalOffer.brokeragePct}% Brokerage`],
              ['Charterparty Form', finalOffer.charterParty],
              [
                'Subjects',
                status === 'fixed_clean'
                  ? 'All subjects lifted cleanly — fixture binding.'
                  : finalOffer.subjects,
              ],
            ].map(([label, val]) => (
              <div key={label} className="py-2.5 grid grid-cols-12 gap-3">
                <dt className="col-span-5 text-[#6B7280]">{label}</dt>
                <dd className="col-span-7 font-mono text-[12.5px] font-medium text-[#111827] text-right tabular-nums break-words">
                  {val}
                </dd>
              </div>
            ))}
          </dl>

          {messages.length === 0 && (
            <div className="no-print pt-3 border-t border-[#E2E6EC] flex items-center justify-between gap-4">
              <p className="text-xs text-[#6B7280]">
                Complete a negotiation round to lock agreed terms into this recap.
              </p>
              <button
                type="button"
                onClick={onGoToNegotiation}
                className="text-xs font-semibold text-[#0F3D5E] underline cursor-pointer whitespace-nowrap"
              >
                Open Negotiation Desk
              </button>
            </div>
          )}
        </section>

        {/* Right: TCE Summary + Subjects Checklist */}
        <section className="no-print lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-[#111827] border-b border-[#E2E6EC] pb-3">
              Commercial Outcome
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-[#6B7280]">Achieved Net TCE</p>
                <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F3D5E] mt-1">
                  {formatUsd(achievedTce)}
                  <span className="text-xs font-normal text-[#6B7280]">/d</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">vs. Owner&rsquo;s Target</p>
                <p
                  className={`font-mono tabular-nums text-2xl font-semibold mt-1 ${
                    tceDiffTarget >= 0 ? 'text-[#0F6E4E]' : 'text-[#B45309]'
                  }`}
                >
                  {tceDiffTarget >= 0 ? '+' : ''}
                  {formatUsd(tceDiffTarget)}
                </p>
              </div>
            </div>
            <p className="text-xs text-[#4B5563] border-t border-[#F1F3F6] pt-3">
              Market Index benchmark: <span className="font-mono">{formatUsd(scenario.marketTce)}/d</span>{' '}
              (variance:{' '}
              <span className={`font-mono font-semibold ${tceDiffMarket >= 0 ? 'text-[#0F6E4E]' : 'text-[#B91C1C]'}`}>
                {tceDiffMarket >= 0 ? '+' : ''}
                {formatUsd(tceDiffMarket)}/d
              </span>
              )
            </p>
          </div>

          <div className="bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-4">
            <div className="border-b border-[#E2E6EC] pb-3">
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                Lifting Subjects Checklist
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Confirm every contingency before declaring the vessel fixed clean
              </p>
            </div>
            <ul className="space-y-2.5">
              {subjectsChecklist.map((item, idx) => (
                <li key={item.label}>
                  <label className="flex items-start gap-2.5 text-sm text-[#374151] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.lifted}
                      onChange={() => onToggleSubject(idx)}
                      disabled={status === 'fixed_clean'}
                      className="mt-0.5 accent-[#0F6E4E]"
                    />
                    <span className={item.lifted ? 'line-through text-[#6B7280]' : ''}>
                      {item.label}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={onLiftAllSubjects}
              disabled={status !== 'on_subs' || !allSubsLifted}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F6E4E] rounded-md hover:bg-[#0B5A3F] cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <CheckCircle2 className="w-4 h-4" />
              {status === 'fixed_clean'
                ? 'Subjects Lifted — Fully Fixed'
                : status === 'on_subs'
                ? 'Lift Subjects & Fix Clean'
                : 'Reach Agreement On Subs First'}
            </button>
          </div>
        </section>
      </div>

      {/* Academic Debrief Panel */}
      {debrief && (
        <section className="bg-white border border-[#E2E6EC] rounded-lg p-7 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[#E2E6EC] pb-4">
            <div>
              <p className="text-xs text-[#6B7280]">Postgraduate Examiner Evaluation</p>
              <h2 className="font-display text-2xl font-semibold text-[#111827] mt-0.5">
                {debrief.classification}
              </h2>
            </div>
            <p className="text-xs font-mono text-[#0F3D5E]">
              {scenario.code} · {formatUsd(achievedTce)}/d achieved
            </p>
          </div>
          <p className="text-[15px] leading-[1.65] text-[#111827]">{debrief.executiveSummary}</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 text-sm text-[#374151] leading-relaxed">
            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#111827]">Commercial Analysis</h3>
              <p>{debrief.commercialAnalysis}</p>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#111827]">Charterparty &amp; Risk</h3>
              <p>{debrief.clauseRiskAnalysis}</p>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-[#111827]">Brokerage Craft</h3>
              <p>{debrief.negotiationCraft}</p>
            </div>
          </div>
          <div className="pt-4 border-t border-[#E2E6EC]">
            <h3 className="text-sm font-semibold text-[#111827] mb-2">Key Seminar Takeaways</h3>
            <ol className="list-decimal list-inside space-y-1.5 text-sm text-[#374151]">
              {debrief.keyTakeaways.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Saved Fixtures Archive */}
      <section className="no-print bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E6EC] flex items-baseline justify-between">
          <h2 className="font-display text-lg font-semibold text-[#111827]">Saved Fixture History</h2>
          <span className="text-xs text-[#6B7280]">{savedFixtures.length} saved locally</span>
        </div>
        {savedFixtures.length === 0 ? (
          <p className="p-6 text-sm text-[#6B7280]">
            Completed fixtures and lifted recaps are saved automatically in your browser so students
            can compare results across cases.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] text-xs text-[#4B5563] border-b border-[#E2E6EC]">
                <tr>
                  <th className="text-left font-medium px-6 py-2.5">Vessel / Case</th>
                  <th className="text-left font-medium px-4 py-2.5">Status</th>
                  <th className="text-right font-medium px-4 py-2.5">Rate</th>
                  <th className="text-right font-medium px-4 py-2.5">Net TCE</th>
                  <th className="text-right font-medium px-4 py-2.5">Rounds</th>
                  <th className="text-right font-medium px-6 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F3F6]">
                {savedFixtures.map((fix) => (
                  <tr key={fix.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-6 py-3">
                      <p className="font-medium text-[#111827]">{fix.vesselName}</p>
                      <p className="text-xs text-[#6B7280]">
                        {fix.routeLabel} · {fix.savedAt}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-[#374151]">
                      {fix.status === 'fixed_clean'
                        ? 'Fixed Clean'
                        : fix.status === 'on_subs'
                        ? 'On Subs'
                        : 'Withdrawn'}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#111827]">
                      {formatUsd(fix.finalOffer.freightRate, 2)}/mt
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-[#0F3D5E]">
                      {formatUsd(fix.achievedTce)}/d
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#6B7280]">
                      {fix.rounds}
                    </td>
                    <td className="px-6 py-3 text-right whitespace-nowrap space-x-3">
                      <button
                        type="button"
                        onClick={() => onLoadFixture(fix)}
                        className="text-xs font-semibold text-[#0F3D5E] hover:underline cursor-pointer"
                      >
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteFixture(fix.id)}
                        aria-label="Delete saved fixture"
                        className="inline-flex items-center text-[#6B7280] hover:text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
