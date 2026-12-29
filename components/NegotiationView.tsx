import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Compass,
  Loader2,
  Send,
  RotateCcw,
} from 'lucide-react';
import {
  EstimateInputs,
  MentorHint,
  NegotiationMessage,
  NegotiationStatus,
  OfferTerms,
  VoyageScenario,
} from '../types/chartering';
import { calculateVoyageEstimate, formatUsd, getTceStatusLabel } from '../utils/voyageMath';

interface NegotiationViewProps {
  scenario: VoyageScenario;
  estimateInputs: EstimateInputs;
  draftOffer: OfferTerms;
  onChangeDraftOffer: (next: OfferTerms) => void;
  messages: NegotiationMessage[];
  status: NegotiationStatus;
  onSendOffer: (messageText: string) => Promise<void>;
  onAcceptChartererCounter: () => void;
  onResetNegotiation: () => void;
  onProceedToFixture: () => void;
  isSending: boolean;
  apiError: string | null;
  mentorHint: MentorHint | null;
  isFetchingHint: boolean;
  onRequestHint: () => Promise<void>;
}

const QUICK_PHRASES = [
  'Basis 1/1 safe berth / safe port, always accessible.',
  'Include WIBON / WIFPON / WIPON for NOR tendering.',
  'Reply firm within 30 mins London time.',
  'Owners maintain MOLOO option for bunker & draft margin.',
  'Close to market — appreciate Charterers bridging final gap.',
];

const QTY_TOLERANCES = ['10% MOLOO', '5% MOLOO', '10% MOLCO', '5% MOLCO', 'Min/Max'];
const LAYTIME_OPTIONS = ['SHINC', 'SHEX UU', 'SSHEX UU', 'SSHEX EIU', 'SHINC (72 hrs ttl)'];
const DESPATCH_OPTIONS = ['FD (Free Despatch)', 'HD (Half Despatch)', 'No Despatch (Tanker)'];

export const NegotiationView: React.FC<NegotiationViewProps> = ({
  scenario,
  estimateInputs,
  draftOffer,
  onChangeDraftOffer,
  messages,
  status,
  onSendOffer,
  onAcceptChartererCounter,
  onResetNegotiation,
  onProceedToFixture,
  isSending,
  apiError,
  mentorHint,
  isFetchingHint,
  onRequestHint,
}) => {
  const [brokerMessage, setBrokerMessage] = useState(
    `We are pleased to offer firm on behalf of Owners of ${scenario.vesselName}, subject to mutually agreed charterparty terms.`
  );

  const calcOfferTce = (offer: OfferTerms) =>
    calculateVoyageEstimate(
      {
        ...estimateInputs,
        cargoQty: offer.cargoQty,
        freightRate: offer.freightRate,
        loadRateMtPerDay: offer.loadRate,
        dischRateMtPerDay: offer.dischRate,
        laytimeTerms: offer.laytimeTerms,
        addressCommPct: offer.addressCommPct,
        brokeragePct: offer.brokeragePct,
      },
      scenario
    ).tcePerDay;

  const liveDraftTce = calcOfferTce(draftOffer);
  const liveStatus = getTceStatusLabel(
    liveDraftTce,
    scenario.ownerTargetTce,
    scenario.ownerMinTce,
    estimateInputs.dailyOpex
  );

  const lastChartererMsg = [...messages]
    .reverse()
    .find((m) => m.role === 'charterer_broker');

  const updateTerm = <K extends keyof OfferTerms>(key: K, value: OfferTerms[K]) => {
    onChangeDraftOffer({ ...draftOffer, [key]: value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSending || status === 'on_subs' || status === 'fixed_clean' || status === 'walked_away') {
      return;
    }
    await onSendOffer(brokerMessage.trim());
    setBrokerMessage('');
  };

  const statusLabel: Record<NegotiationStatus, { text: string; cls: string }> = {
    draft: { text: 'Opening Offer Pending', cls: 'text-[#4B5563]' },
    negotiating: { text: 'Negotiation Active', cls: 'text-[#0F3D5E]' },
    on_subs: { text: 'Agreed On Subjects', cls: 'text-[#B45309]' },
    fixed_clean: { text: 'Fully Fixed (Clean)', cls: 'text-[#0F6E4E]' },
    walked_away: { text: 'Charterer Withdrew', cls: 'text-[#B91C1C]' },
  };

  const worldscaleDraft =
    scenario.worldscaleFlatRate && scenario.worldscaleFlatRate > 0
      ? (draftOffer.freightRate / scenario.worldscaleFlatRate) * 100
      : null;

  return (
    <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EC] pb-5">
        <div>
          <p className="text-xs text-[#6B7280]">
            {scenario.vesselName} <span aria-hidden="true">·</span> vs. {scenario.chartererName}{' '}
            <span aria-hidden="true">·</span>{' '}
            <span className={`font-semibold ${statusLabel[status].cls}`}>
              {statusLabel[status].text}
            </span>
          </p>
          <h1 className="font-display text-2xl md:text-3xl font-semibold text-[#0F172A] mt-1">
            Broker Negotiation Desk
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRequestHint}
            disabled={isFetchingHint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F3D5E] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {isFetchingHint ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Compass className="w-3.5 h-3.5" />
            )}
            Mentor Hint
          </button>
          <button
            type="button"
            onClick={onResetNegotiation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#374151] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart Thread
          </button>
          {(status === 'on_subs' || status === 'fixed_clean') && (
            <button
              type="button"
              onClick={onProceedToFixture}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F6E4E] rounded-md hover:bg-[#0B5A3F] cursor-pointer whitespace-nowrap"
            >
              Review Recap &amp; Lift Subs
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Mentor Hint Banner */}
      {mentorHint && (
        <div className="bg-white border border-[#CBD5E1] rounded-lg p-5 space-y-2">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-sm font-semibold text-[#0F3D5E]">
              Senior Broker Guidance: {mentorHint.headline}
            </h2>
            <button
              type="button"
              onClick={() => setBrokerMessage(mentorHint.suggestedPhrase)}
              className="text-xs font-medium text-[#0F3D5E] underline cursor-pointer whitespace-nowrap"
            >
              Insert Suggested Line
            </button>
          </div>
          <p className="text-sm text-[#374151] leading-relaxed">{mentorHint.advice}</p>
          <p className="font-mono text-xs text-[#4B5563] bg-[#F8FAFC] border border-[#E2E6EC] rounded-sm px-3 py-2">
            &ldquo;{mentorHint.suggestedPhrase}&rdquo;
          </p>
        </div>
      )}

      {/* Error Alert */}
      {apiError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-4 rounded-md bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Main Split: Offer Composer (5) + Live Thread & Comparison (7) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Structured Firm Offer / Counter Composer */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 bg-white border border-[#E2E6EC] rounded-lg p-6 space-y-5"
        >
          <div className="flex items-baseline justify-between gap-2 border-b border-[#E2E6EC] pb-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                Owner&rsquo;s Firm Offer Composer
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Round {Math.floor(messages.length / 2) + 1} · Act on behalf of Shipowner
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono tabular-nums text-base font-semibold text-[#0F3D5E]">
                {formatUsd(liveDraftTce)}/d
              </p>
              <p
                className={`text-[11px] font-medium ${
                  liveStatus.tone === 'spruce'
                    ? 'text-[#0F6E4E]'
                    : liveStatus.tone === 'crimson'
                    ? 'text-[#B91C1C]'
                    : liveStatus.tone === 'ochre'
                    ? 'text-[#B45309]'
                    : 'text-[#0F3D5E]'
                }`}
              >
                {liveStatus.label}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="offer-freight" className="block text-xs font-medium text-[#374151] mb-1">
                Freight Rate ($/mt)
              </label>
              <input
                id="offer-freight"
                type="number"
                step={0.05}
                value={draftOffer.freightRate}
                onChange={(e) => updateTerm('freightRate', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
              />
              {worldscaleDraft !== null && (
                <p className="text-[11px] font-mono text-[#6B7280] mt-1">
                  ≈ WS {worldscaleDraft.toFixed(1)}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="offer-qty" className="block text-xs font-medium text-[#374151] mb-1">
                Quantity (MT)
              </label>
              <input
                id="offer-qty"
                type="number"
                step={500}
                value={draftOffer.cargoQty}
                onChange={(e) => updateTerm('cargoQty', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30 focus:border-[#0F3D5E]"
              />
            </div>

            <div>
              <label htmlFor="offer-tol" className="block text-xs font-medium text-[#374151] mb-1">
                Quantity Option
              </label>
              <select
                id="offer-tol"
                value={draftOffer.qtyTolerance}
                onChange={(e) => updateTerm('qtyTolerance', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
              >
                {QTY_TOLERANCES.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="offer-laycan" className="block text-xs font-medium text-[#374151] mb-1">
                Laycan Window
              </label>
              <input
                id="offer-laycan"
                type="text"
                value={draftOffer.laycan}
                onChange={(e) => updateTerm('laycan', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
              />
            </div>

            <div>
              <label htmlFor="offer-laytime" className="block text-xs font-medium text-[#374151] mb-1">
                Laytime Clause
              </label>
              <select
                id="offer-laytime"
                value={draftOffer.laytimeTerms}
                onChange={(e) => updateTerm('laytimeTerms', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
              >
                {LAYTIME_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="offer-dem" className="block text-xs font-medium text-[#374151] mb-1">
                Demurrage ($/day PDPR)
              </label>
              <input
                id="offer-dem"
                type="number"
                step={250}
                value={draftOffer.demurrage}
                onChange={(e) => updateTerm('demurrage', Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
              />
            </div>

            <div>
              <label htmlFor="offer-despatch" className="block text-xs font-medium text-[#374151] mb-1">
                Despatch Terms
              </label>
              <select
                id="offer-despatch"
                value={draftOffer.despatchTerms}
                onChange={(e) => updateTerm('despatchTerms', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
              >
                {DESPATCH_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="offer-addcom" className="block text-xs font-medium text-[#374151] mb-1">
                  AddCom %
                </label>
                <input
                  id="offer-addcom"
                  type="number"
                  step={0.25}
                  value={draftOffer.addressCommPct}
                  onChange={(e) => updateTerm('addressCommPct', Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
                />
              </div>
              <div>
                <label htmlFor="offer-brok" className="block text-xs font-medium text-[#374151] mb-1">
                  Brok %
                </label>
                <input
                  id="offer-brok"
                  type="number"
                  step={0.25}
                  value={draftOffer.brokeragePct}
                  onChange={(e) => updateTerm('brokeragePct', Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm font-mono tabular-nums border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="offer-subs" className="block text-xs font-medium text-[#374151] mb-1">
              Subjects &amp; Time Limit
            </label>
            <input
              id="offer-subs"
              type="text"
              value={draftOffer.subjects}
              onChange={(e) => updateTerm('subjects', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
            />
          </div>

          <div>
            <label htmlFor="broker-msg" className="block text-xs font-medium text-[#374151] mb-1">
              Broker Telex / Commercial Commentary
            </label>
            <textarea
              id="broker-msg"
              rows={3}
              value={brokerMessage}
              onChange={(e) => setBrokerMessage(e.target.value)}
              placeholder="State your rationale, firm offer validity, and key conditions..."
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0F3D5E]/30"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() =>
                    setBrokerMessage((prev) => (prev ? `${prev.trim()} ${phrase}` : phrase))
                  }
                  className="px-2 py-1 text-[11px] text-[#374151] bg-[#F1F3F6] rounded-sm hover:bg-[#E2E6EC] transition-colors cursor-pointer text-left"
                >
                  + {phrase.slice(0, 32)}{phrase.length > 32 ? '…' : ''}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="submit"
              disabled={
                isSending ||
                status === 'on_subs' ||
                status === 'fixed_clean' ||
                status === 'walked_away'
              }
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0F3D5E] rounded-md hover:bg-[#0B2E47] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Awaiting Charterer&rsquo;s Reply…
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  {messages.length === 0 ? 'Send Opening Firm Offer' : 'Send Counter-Offer Firm'}
                </>
              )}
            </button>

            {lastChartererMsg && status === 'negotiating' && (
              <button
                type="button"
                onClick={onAcceptChartererCounter}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F6E4E] bg-white border border-[#0F6E4E]/40 rounded-md hover:bg-[#ECFDF5] transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                Accept Charterer&rsquo;s Counter ({formatUsd(lastChartererMsg.offer.freightRate, 2)}/mt · {formatUsd(lastChartererMsg.impliedTce)}/d)
              </button>
            )}
          </div>
        </form>

        {/* Right: Side-by-Side Comparison + Telex Log */}
        <div className="xl:col-span-7 space-y-6">
          {/* Comparison Matrix */}
          <div className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
            <div className="px-6 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                Negotiation Position Matrix
              </h2>
              <span className="text-xs text-[#6B7280]">
                {lastChartererMsg
                  ? `Freight gap: ${formatUsd(Math.abs(draftOffer.freightRate - lastChartererMsg.offer.freightRate), 2)}/mt`
                  : `Opening spread: ${formatUsd(draftOffer.freightRate - scenario.chartererInitialFreight, 2)}/mt`}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F8FAFC] text-[#4B5563] border-b border-[#E2E6EC]">
                  <tr>
                    <th className="text-left font-medium px-6 py-2.5">Term</th>
                    <th className="text-right font-medium px-4 py-2.5">Owner&rsquo;s Mandate</th>
                    <th className="text-right font-medium px-4 py-2.5">Your Offer</th>
                    <th className="text-right font-medium px-6 py-2.5">Charterer Bid / Last</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F3F6] font-mono tabular-nums">
                  <tr>
                    <td className="font-sans px-6 py-2.5 text-[#374151]">Freight Rate</td>
                    <td className="px-4 py-2.5 text-right text-[#6B7280]">
                      Target {formatUsd(scenario.ownerTargetTce)}/d
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#0F3D5E]">
                      {formatUsd(draftOffer.freightRate, 2)}/mt
                    </td>
                    <td className="px-6 py-2.5 text-right text-[#B45309]">
                      {formatUsd(
                        lastChartererMsg?.offer.freightRate ?? scenario.chartererInitialFreight,
                        2
                      )}
                      /mt
                    </td>
                  </tr>
                  <tr>
                    <td className="font-sans px-6 py-2.5 text-[#374151]">Implied Net TCE</td>
                    <td className="px-4 py-2.5 text-right text-[#6B7280]">
                      Floor {formatUsd(scenario.ownerMinTce)}/d
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#0F3D5E]">
                      {formatUsd(liveDraftTce)}/d
                    </td>
                    <td className="px-6 py-2.5 text-right text-[#374151]">
                      {lastChartererMsg ? `${formatUsd(lastChartererMsg.impliedTce)}/d` : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-sans px-6 py-2.5 text-[#374151]">Laytime Terms</td>
                    <td className="px-4 py-2.5 text-right text-[#6B7280] font-sans">SHINC pref.</td>
                    <td className="px-4 py-2.5 text-right text-[#111827] font-sans">
                      {draftOffer.laytimeTerms}
                    </td>
                    <td className="px-6 py-2.5 text-right text-[#374151] font-sans">
                      {lastChartererMsg?.offer.laytimeTerms ?? 'See Telex'}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-sans px-6 py-2.5 text-[#374151]">Demurrage</td>
                    <td className="px-4 py-2.5 text-right text-[#6B7280]">
                      ≥ {formatUsd(scenario.defaultOffer.demurrage)}/d
                    </td>
                    <td className="px-4 py-2.5 text-right text-[#111827]">
                      {formatUsd(draftOffer.demurrage)}/d
                    </td>
                    <td className="px-6 py-2.5 text-right text-[#374151]">
                      {lastChartererMsg ? `${formatUsd(lastChartererMsg.offer.demurrage)}/d` : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-sans px-6 py-2.5 text-[#374151]">Quantity Option</td>
                    <td className="px-4 py-2.5 text-right text-[#6B7280] font-sans">MOLOO pref.</td>
                    <td className="px-4 py-2.5 text-right text-[#111827] font-sans">
                      {draftOffer.qtyTolerance}
                    </td>
                    <td className="px-6 py-2.5 text-right text-[#374151] font-sans">
                      {lastChartererMsg?.offer.qtyTolerance ?? 'See Telex'}
                    </td>
                  </tr>
                  <tr>
                    <td className="font-sans px-6 py-2.5 text-[#374151]">Commissions (Add/Brok)</td>
                    <td className="px-4 py-2.5 text-right text-[#6B7280]">Low AddCom</td>
                    <td className="px-4 py-2.5 text-right text-[#111827]">
                      {draftOffer.addressCommPct}% + {draftOffer.brokeragePct}%
                    </td>
                    <td className="px-6 py-2.5 text-right text-[#374151]">
                      {lastChartererMsg
                        ? `${lastChartererMsg.offer.addressCommPct}% + ${lastChartererMsg.offer.brokeragePct}%`
                        : '—'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Telex Transcript */}
          <div className="bg-white border border-[#E2E6EC] rounded-lg overflow-hidden">
            <div className="px-6 py-3.5 border-b border-[#E2E6EC] flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#111827]">
                Negotiation Transcript
              </h2>
              <span className="text-xs text-[#6B7280]">{messages.length} exchanges</span>
            </div>

            {messages.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#111827]">No offers exchanged yet</p>
                <p className="text-xs text-[#6B7280] max-w-md mx-auto leading-relaxed">
                  Review your voyage estimate, set your firm opening rate and charterparty terms on
                  the left, then send your opening offer to {scenario.chartererName}.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#E2E6EC] max-h-[560px] overflow-y-auto">
                {messages.map((msg) => {
                  const isOwner = msg.role === 'owner_broker';
                  return (
                    <article
                      key={msg.id}
                      className={`p-5 space-y-3 ${isOwner ? 'bg-[#FFFFFF]' : 'bg-[#F8FAFC]'}`}
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-xs font-semibold text-[#111827]">
                          {isOwner ? "Owner's Broker (You)" : msg.senderName}
                          <span className="font-normal text-[#6B7280] ml-2">
                            {msg.timestamp}
                          </span>
                        </p>
                        <p className="font-mono tabular-nums text-xs text-[#0F3D5E]">
                          {formatUsd(msg.offer.freightRate, 2)}/mt · {formatUsd(msg.impliedTce)}/d TCE
                        </p>
                      </div>

                      <p className="font-mono text-[12.5px] leading-[1.65] text-[#1E293B] whitespace-pre-wrap">
                        {msg.message}
                      </p>

                      <p className="text-[11.5px] text-[#4B5563]">
                        {msg.offer.cargoQty.toLocaleString()} MT {msg.offer.qtyTolerance}{' '}
                        <span aria-hidden="true">·</span> {msg.offer.laycan}{' '}
                        <span aria-hidden="true">·</span> {msg.offer.laytimeTerms}{' '}
                        <span aria-hidden="true">·</span> Dem {formatUsd(msg.offer.demurrage)}/d{' '}
                        <span aria-hidden="true">·</span> {msg.offer.despatchTerms}{' '}
                        <span aria-hidden="true">·</span> {msg.offer.addressCommPct}%+
                        {msg.offer.brokeragePct}%
                      </p>

                      {msg.validityText && (
                        <p className="text-[11px] font-medium text-[#6B7280] italic">
                          {msg.validityText}
                        </p>
                      )}

                      {msg.teachingNote && (
                        <div className="pt-2 border-t border-[#E2E6EC] text-xs text-[#374151]">
                          <span className="font-semibold text-[#0F3D5E]">Lecturer Note: </span>
                          {msg.teachingNote}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
