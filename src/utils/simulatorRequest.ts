import type { OfferTerms } from '../types/chartering';

// Static teaching mode. Set VITE_USE_BACKEND=true only when deploying server.ts.
export async function simulatorRequest(url: string, init?: RequestInit): Promise<Response> {
  if (import.meta.env.VITE_USE_BACKEND === 'true') return fetch(url, init);
  const p = JSON.parse(String(init?.body ?? '{}'));
  const reply = (data: unknown) => new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
  if (url === '/api/negotiate') {
    const offer = p.studentOffer as OfferTerms;
    const ceiling = Number(p.scenario.chartererMaxFreight);
    const round = Math.max(1, Number(p.roundNumber) || 1);
    const opening = Number(p.scenario.chartererInitialFreight);
    const bid = Math.min(ceiling, opening + (round - 1) * (ceiling - opening) / 5);
    const termsOK = offer.addressCommPct >= 2.5 && !offer.qtyTolerance.toUpperCase().includes('MOLOO');
    const accepted = round >= 2 && offer.freightRate <= ceiling && termsOK;
    const walked = !accepted && round >= 7;
    const counter = accepted ? offer : {
      ...offer, freightRate: Math.round(bid * 100) / 100,
      addressCommPct: Math.max(2.5, offer.addressCommPct),
      qtyTolerance: 'MOLCO',
    };
    return reply({
      status: accepted ? 'accepted_on_subs' : walked ? 'walked_away' : 'counter',
      counterOffer: counter,
      brokerMessage: accepted ? 'Agreed on your terms, subject to lifting subjects. Please circulate recap.' : walked ? 'Unable to conclude. Charterers will consider alternative tonnage.' : `Charterers counter at USD ${counter.freightRate.toFixed(2)}/mt BSS 1/1, quantity MOLCO, address comm ${counter.addressCommPct}%. Otherwise as proposed. WOG.`,
      validityText: 'Reply requested within 30 minutes (simulation).',
      teachingNote: 'Assess freight together with quantity options and commissions. A concession on one term may justify a gain on another.',
    });
  }
  if (url === '/api/hint') return reply({
    headline: 'Review the economics and clauses',
    advice: `Your estimated TCE is USD ${Math.round(p.studentTce).toLocaleString()}/day. Compare it with the owner’s floor and target, then consider quantity options and commissions.`,
    suggestedPhrase: 'Owners counter firm basis revised freight, otherwise as per last.',
  });
  if (url === '/api/debrief') return reply({
    classification: 'Rule-based review',
    executiveSummary: `Outcome: ${p.status}. Estimated TCE: USD ${Math.round(p.finalTce).toLocaleString()}/day.`,
    commercialAnalysis: `Owner’s target is USD ${p.targetTce}/day and minimum USD ${p.minTce}/day. Compare these with your estimate and market benchmark.`,
    clauseRiskAnalysis: 'Check quantity tolerance, laytime exceptions, demurrage, despatch, commissions and outstanding subjects against the recap.',
    negotiationCraft: 'Review the transcript for clear counters and commercially justified concessions. This automated review does not assess free-text quality.',
    keyTakeaways: ['Verify voyage assumptions and TCE.', 'Record trade-offs across freight and terms.', 'Check subjects before declaring a clean fixture.'],
  });
  throw new Error('Unknown simulator endpoint');
}
