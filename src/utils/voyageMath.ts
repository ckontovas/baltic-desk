import { EstimateInputs, EstimateOutputs, VoyageScenario } from '../types/chartering';

export function buildDefaultEstimateInputs(scenario: VoyageScenario): EstimateInputs {
  const estTotalBunkers =
    ((scenario.ballastNm / (scenario.ballastSpeedKn * 24)) * scenario.ballastVlsfoPerDay +
      (scenario.ladenNm / (scenario.ladenSpeedKn * 24)) * scenario.ladenVlsfoPerDay) *
    0.55;
  return {
    cargoQty: scenario.defaultOffer.cargoQty,
    freightRate: scenario.defaultOffer.freightRate,
    addressCommPct: scenario.defaultOffer.addressCommPct,
    brokeragePct: scenario.defaultOffer.brokeragePct,
    ballastNm: scenario.ballastNm,
    ladenNm: scenario.ladenNm,
    ballastSpeedKn: scenario.ballastSpeedKn,
    ladenSpeedKn: scenario.ladenSpeedKn,
    weatherMarginPct: scenario.weatherMarginPct,
    loadRateMtPerDay: scenario.defaultOffer.loadRate,
    dischRateMtPerDay: scenario.defaultOffer.dischRate,
    waitingDays: scenario.waitingDays,
    turnTimeDays: scenario.turnTimeDays,
    laytimeTerms: scenario.defaultOffer.laytimeTerms,
    includeCalendarAdjustment: true,
    ballastVlsfoPerDay: scenario.ballastVlsfoPerDay,
    ladenVlsfoPerDay: scenario.ladenVlsfoPerDay,
    seaMgoPerDay: scenario.seaMgoPerDay,
    portVlsfoPerDay: scenario.portVlsfoPerDay,
    portMgoPerDay: scenario.portMgoPerDay,
    vlsfoPricePerMt: scenario.vlsfoPricePerMt,
    mgoPricePerMt: scenario.mgoPricePerMt,
    loadPortDa: scenario.loadPortDa,
    dischPortDa: scenario.dischPortDa,
    canalTolls: scenario.canalTolls,
    miscExpenses: scenario.miscExpenses,
    dailyOpex: scenario.dailyOpex,
    bunkerSafetyReserveMt: Math.max(450, Math.round(estTotalBunkers)),
  };
}

export function getCalendarFactor(laytimeTerms: string): number {
  const upper = laytimeTerms.toUpperCase();
  if (upper.includes('SHINC')) return 1.0;
  if (upper.includes('SSHEX UU') || upper.includes('SHEX UU')) return 1.14;
  if (upper.includes('SSHEX') || upper.includes('FSHEX')) return 1.28;
  if (upper.includes('SHEX')) return 1.16;
  return 1.0;
}

export function calculateVoyageEstimate(
  inputs: EstimateInputs,
  scenario: VoyageScenario
): EstimateOutputs {
  const safeBallastSpd = Math.max(6, inputs.ballastSpeedKn);
  const safeLadenSpd = Math.max(6, inputs.ladenSpeedKn);
  const safeCargo = Math.max(100, inputs.cargoQty);
  const safeLoadRate = Math.max(500, inputs.loadRateMtPerDay);
  const safeDischRate = Math.max(500, inputs.dischRateMtPerDay);

  const weatherMult = 1 + Math.max(0, inputs.weatherMarginPct) / 100;
  const ballastSeaDays = (Math.max(0, inputs.ballastNm) / (safeBallastSpd * 24)) * weatherMult;
  const ladenSeaDays = (Math.max(0, inputs.ladenNm) / (safeLadenSpd * 24)) * weatherMult;
  const totalSeaDays = ballastSeaDays + ladenSeaDays;

  const loadDaysBase = safeCargo / safeLoadRate;
  const dischDaysBase = safeCargo / safeDischRate;
  const baseWorkDays = loadDaysBase + dischDaysBase;

  const calFactor = inputs.includeCalendarAdjustment ? getCalendarFactor(inputs.laytimeTerms) : 1.0;
  const calendarPenaltyDays = baseWorkDays * (calFactor - 1);
  const totalPortDays =
    baseWorkDays + calendarPenaltyDays + Math.max(0, inputs.waitingDays) + Math.max(0, inputs.turnTimeDays);

  const totalVoyageDays = totalSeaDays + totalPortDays;

  // DWCC verification
  const dwccMt = Math.max(0, scenario.dwt - scenario.constantsMt - inputs.bunkerSafetyReserveMt);
  const dwccExcessMt = safeCargo - dwccMt;
  const isOverDwcc = dwccExcessMt > 0;

  // Bunkers
  const seaVlsfoMt =
    ballastSeaDays * Math.max(0, inputs.ballastVlsfoPerDay) +
    ladenSeaDays * Math.max(0, inputs.ladenVlsfoPerDay);
  const portVlsfoMt = totalPortDays * Math.max(0, inputs.portVlsfoPerDay);
  const totalVlsfoMt = seaVlsfoMt + portVlsfoMt;

  const seaMgoMt = totalSeaDays * Math.max(0, inputs.seaMgoPerDay);
  const portMgoMt = totalPortDays * Math.max(0, inputs.portMgoPerDay);
  const totalMgoMt = seaMgoMt + portMgoMt;

  const vlsfoCost = totalVlsfoMt * Math.max(0, inputs.vlsfoPricePerMt);
  const mgoCost = totalMgoMt * Math.max(0, inputs.mgoPricePerMt);
  const totalBunkerCost = vlsfoCost + mgoCost;

  const totalPortAndCanal =
    Math.max(0, inputs.loadPortDa) +
    Math.max(0, inputs.dischPortDa) +
    Math.max(0, inputs.canalTolls) +
    Math.max(0, inputs.miscExpenses);
  const totalVoyageExpenses = totalBunkerCost + totalPortAndCanal;

  const grossFreight = safeCargo * Math.max(0, inputs.freightRate);
  const addressCommUsd = grossFreight * (Math.max(0, inputs.addressCommPct) / 100);
  const brokerageUsd = grossFreight * (Math.max(0, inputs.brokeragePct) / 100);
  const totalCommPct = Math.max(0, inputs.addressCommPct) + Math.max(0, inputs.brokeragePct);
  const netFreight = grossFreight - addressCommUsd - brokerageUsd;

  const netOperatingResult = netFreight - totalVoyageExpenses;
  const tcePerDay = totalVoyageDays > 0 ? netOperatingResult / totalVoyageDays : 0;
  const dailyOpexMargin = tcePerDay - inputs.dailyOpex;
  const totalNetProfitAfterOpex = netOperatingResult - inputs.dailyOpex * totalVoyageDays;

  const netFactor = Math.max(0.1, 1 - totalCommPct / 100);
  const freightForTce = (targetTce: number) =>
    (totalVoyageExpenses + totalVoyageDays * targetTce) / (safeCargo * netFactor);

  const breakevenFreightForOpex = freightForTce(inputs.dailyOpex);
  const freightForMinTce = freightForTce(scenario.ownerMinTce);
  const freightForTargetTce = freightForTce(scenario.ownerTargetTce);
  const freightForMarketTce = freightForTce(scenario.marketTce);

  const worldscaleEquivalent =
    scenario.worldscaleFlatRate && scenario.worldscaleFlatRate > 0
      ? (inputs.freightRate / scenario.worldscaleFlatRate) * 100
      : undefined;

  return {
    dwccMt,
    dwccExcessMt,
    isOverDwcc,
    ballastSeaDays,
    ladenSeaDays,
    loadDaysBase,
    dischDaysBase,
    calendarPenaltyDays,
    totalPortDays,
    totalSeaDays,
    totalVoyageDays,
    seaVlsfoMt,
    portVlsfoMt,
    totalVlsfoMt,
    seaMgoMt,
    portMgoMt,
    totalMgoMt,
    vlsfoCost,
    mgoCost,
    totalBunkerCost,
    totalPortAndCanal,
    totalVoyageExpenses,
    grossFreight,
    addressCommUsd,
    brokerageUsd,
    totalCommPct,
    netFreight,
    netOperatingResult,
    tcePerDay,
    dailyOpexMargin,
    totalNetProfitAfterOpex,
    breakevenFreightForOpex,
    freightForMinTce,
    freightForTargetTce,
    freightForMarketTce,
    worldscaleEquivalent,
  };
}

export function formatUsd(val: number, decimals = 0): string {
  const abs = Math.abs(val);
  const formatted = abs.toLocaleString('en-GB', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return val < 0 ? `-$${formatted}` : `$${formatted}`;
}

export function formatNum(val: number, decimals = 1): string {
  return val.toLocaleString('en-GB', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function getTceStatusLabel(tce: number, targetTce: number, minTce: number, opex: number): {
  label: string;
  tone: 'spruce' | 'admiralty' | 'ochre' | 'crimson';
} {
  if (tce >= targetTce) return { label: '▲ Meets Target', tone: 'spruce' };
  if (tce >= minTce) return { label: 'Above Floor', tone: 'admiralty' };
  if (tce >= opex) return { label: 'Tight Margin', tone: 'ochre' };
  return { label: '▼ Below OPEX', tone: 'crimson' };
}
