export type VesselSegment = 'Kamsarmax' | 'Ultramax' | 'Handysize' | 'MR2 Tanker';

export interface VoyageScenario {
  id: string;
  code: string;
  title: string;
  segment: VesselSegment;
  difficulty: 'Foundational' | 'Intermediate' | 'Advanced';
  imageUrl: string;
  vesselName: string;
  imoNumber: string;
  flag: string;
  builtYear: number;
  dwt: number;
  constantsMt: number;
  grainCapacityCbm: number;
  gearDescription: string;
  currentPosition: string;
  loadPort: string;
  dischargePort: string;
  routeLabel: string;
  viaLabel: string;
  cargoName: string;
  charterParty: string;
  chartererName: string;
  chartererDesk: string;
  freightUnit: '$/mt';
  worldscaleFlatRate?: number; // For tanker Worldscale teaching
  orderTelex: string;
  orderPlainEnglish: string;
  learningObjectives: string[];
  // Operational defaults
  ballastNm: number;
  ladenNm: number;
  ballastSpeedKn: number;
  ladenSpeedKn: number;
  ballastVlsfoPerDay: number;
  ladenVlsfoPerDay: number;
  seaMgoPerDay: number;
  portVlsfoPerDay: number;
  portMgoPerDay: number;
  vlsfoPricePerMt: number;
  mgoPricePerMt: number;
  weatherMarginPct: number;
  waitingDays: number;
  turnTimeDays: number;
  loadPortDa: number;
  dischPortDa: number;
  canalTolls: number;
  miscExpenses: number;
  dailyOpex: number;
  // Commercial benchmarks & hidden negotiation ceiling
  marketTce: number;
  ownerTargetTce: number;
  ownerMinTce: number;
  chartererInitialFreight: number;
  chartererMaxFreight: number;
  // Default offer terms
  defaultOffer: OfferTerms;
  // Recommended opening hint for owner's broker
  ownerOpeningFreight: number;
  ownerOpeningNote: string;
}

export interface OfferTerms {
  freightRate: number;
  cargoQty: number;
  qtyTolerance: string;
  laycan: string;
  loadRate: number;
  dischRate: number;
  laytimeTerms: string;
  demurrage: number;
  despatchTerms: string;
  addressCommPct: number;
  brokeragePct: number;
  charterParty: string;
  subjects: string;
}

export interface EstimateInputs {
  cargoQty: number;
  freightRate: number;
  addressCommPct: number;
  brokeragePct: number;
  ballastNm: number;
  ladenNm: number;
  ballastSpeedKn: number;
  ladenSpeedKn: number;
  weatherMarginPct: number;
  loadRateMtPerDay: number;
  dischRateMtPerDay: number;
  waitingDays: number;
  turnTimeDays: number;
  laytimeTerms: string;
  includeCalendarAdjustment: boolean;
  ballastVlsfoPerDay: number;
  ladenVlsfoPerDay: number;
  seaMgoPerDay: number;
  portVlsfoPerDay: number;
  portMgoPerDay: number;
  vlsfoPricePerMt: number;
  mgoPricePerMt: number;
  loadPortDa: number;
  dischPortDa: number;
  canalTolls: number;
  miscExpenses: number;
  dailyOpex: number;
  bunkerSafetyReserveMt: number;
}

export interface EstimateOutputs {
  dwccMt: number;
  dwccExcessMt: number;
  isOverDwcc: boolean;
  ballastSeaDays: number;
  ladenSeaDays: number;
  loadDaysBase: number;
  dischDaysBase: number;
  calendarPenaltyDays: number;
  totalPortDays: number;
  totalSeaDays: number;
  totalVoyageDays: number;
  seaVlsfoMt: number;
  portVlsfoMt: number;
  totalVlsfoMt: number;
  seaMgoMt: number;
  portMgoMt: number;
  totalMgoMt: number;
  vlsfoCost: number;
  mgoCost: number;
  totalBunkerCost: number;
  totalPortAndCanal: number;
  totalVoyageExpenses: number;
  grossFreight: number;
  addressCommUsd: number;
  brokerageUsd: number;
  totalCommPct: number;
  netFreight: number;
  netOperatingResult: number;
  tcePerDay: number;
  dailyOpexMargin: number;
  totalNetProfitAfterOpex: number;
  breakevenFreightForOpex: number;
  freightForMinTce: number;
  freightForTargetTce: number;
  freightForMarketTce: number;
  worldscaleEquivalent?: number;
}

export type NegotiationStatus =
  | 'draft'
  | 'negotiating'
  | 'on_subs'
  | 'fixed_clean'
  | 'walked_away';

export interface NegotiationMessage {
  id: string;
  role: 'owner_broker' | 'charterer_broker';
  senderName: string;
  timestamp: string;
  message: string;
  validityText?: string;
  offer: OfferTerms;
  impliedTce: number;
  teachingNote?: string;
}

export interface MentorHint {
  headline: string;
  advice: string;
  suggestedPhrase: string;
}

export interface DebriefReport {
  classification: string;
  executiveSummary: string;
  commercialAnalysis: string;
  clauseRiskAnalysis: string;
  negotiationCraft: string;
  keyTakeaways: string[];
}

export interface SavedFixture {
  id: string;
  savedAt: string;
  scenarioId: string;
  scenarioTitle: string;
  vesselName: string;
  routeLabel: string;
  status: NegotiationStatus;
  finalOffer: OfferTerms;
  achievedTce: number;
  targetTce: number;
  marketTce: number;
  rounds: number;
  messages: NegotiationMessage[];
  debrief?: DebriefReport;
  subjectsChecklist: { label: string; lifted: boolean }[];
}

export type ActiveView = 'briefing' | 'estimator' | 'negotiation' | 'fixture' | 'glossary';
