export interface GlossaryTerm {
  term: string;
  abbr?: string;
  category: 'Pricing & Finance' | 'Laytime & Ports' | 'Contract Clauses' | 'Negotiation';
  definition: string;
  brokerTip: string;
}

export const CHARTERING_GLOSSARY: GlossaryTerm[] = [
  {
    term: 'Time Charter Equivalent',
    abbr: 'TCE',
    category: 'Pricing & Finance',
    definition:
      'Net voyage freight revenue minus total voyage expenses (bunkers, port D/A, canal tolls, misc), divided by total voyage duration in days (ballast + laden + port). Expressed in USD per day.',
    brokerTip:
      'TCE is the universal yardstick enabling owners to compare voyage charters of different lengths and routes on a like-for-like daily earning basis against vessel OPEX and time charter rates.',
  },
  {
    term: 'Deadweight Cargo Capacity',
    abbr: 'DWCC',
    category: 'Pricing & Finance',
    definition:
      'Maximum cargo tonnage a vessel can legally carry on a given voyage: Summer/Winter DWT minus bunkers on board, fresh water, lubricating oil, provisions, and crew constants.',
    brokerTip:
      'Always verify cargo intake against DWCC before sending a firm offer — over-estimating cargo capacity triggers deadfreight disputes or short-loading penalties.',
  },
  {
    term: 'Address Commission',
    abbr: 'ADDCOM',
    category: 'Pricing & Finance',
    definition:
      'A percentage deduction on gross freight (and sometimes demurrage/deadfreight) paid directly back to the Charterer. Effectively functions as a freight discount.',
    brokerTip:
      'Never quote gross freight without subtracting address commission and brokerage simultaneously: net freight = Gross × (1 - AddCom% - Brokerage%).',
  },
  {
    term: 'Worldscale',
    abbr: 'WS',
    category: 'Pricing & Finance',
    definition:
      'Standardised tanker freight index expressing negotiated voyage rates as a percentage of a published annual Flat Rate ($/mt) for each standard port pair.',
    brokerTip:
      'Example: WS 185 on a flat rate of $16.40/mt equals $30.34/mt gross freight before commissions.',
  },
  {
    term: 'More or Less in Owner’s / Charterer’s Option',
    abbr: 'MOLOO / MOLCO',
    category: 'Contract Clauses',
    definition:
      'Determines which party chooses the exact cargo quantity within the agreed percentage margin (e.g., 66,000 MT 10% MOLOO allows Owner to load between 59,400 and 72,600 MT).',
    brokerTip:
      'MOLOO protects the Owner from bunkers/draft shifts and lets Owners maximise intake when freight is high. Push back if Charterers request MOLCO in a weak market.',
  },
  {
    term: 'Sundays & Holidays Included',
    abbr: 'SHINC',
    category: 'Laytime & Ports',
    definition:
      'Laytime runs continuously through weekends and public holidays (24/7). Favours the Shipowner because the vessel turns around faster in port with fewer unpaid calendar days.',
    brokerTip:
      'Trading down from SHINC to SSHEX EIU on a 10-day discharge can easily add 2–4 extra uncompensated port days — worth $1.00–$1.50/mt on a Panamax.',
  },
  {
    term: 'Saturdays, Sundays & Holidays Excepted (Even If Used / Unless Used)',
    abbr: 'SSHEX EIU / UU',
    category: 'Laytime & Ports',
    definition:
      'Weekend and holiday periods do not count as laytime. Under EIU, time does not count even if cargo operations occur; under UU, actual working hours during excepted periods do count.',
    brokerTip:
      'Always distinguish EIU vs UU carefully in your voyage estimate; UU reduces port-time leakage when terminals run weekend shifts.',
  },
  {
    term: 'Demurrage & Despatch',
    abbr: 'DEM / HD / FD',
    category: 'Laytime & Ports',
    definition:
      'Demurrage is liquidated damages paid by Charterer to Owner for exceeding allowed laytime ($/day pro rata). Despatch is the reward paid by Owner to Charterer for finishing early — normally Half Despatch (HD = 50% of demurrage) or Free Despatch (FD = zero).',
    brokerTip:
      'Standard dry bulk practice: "Once on demurrage, always on demurrage" — excepted weekends no longer pause the clock once allowed laytime expires. Tankers generally have no despatch.',
  },
  {
    term: 'Notice of Readiness',
    abbr: 'NOR',
    category: 'Laytime & Ports',
    definition:
      'Formal written notice from the Master that the vessel has arrived at the agreed place, is physically ready to load/discharge, and legally permitted to commence operations.',
    brokerTip:
      'Include WIBON/WIFPON/WIPON (Whether in Berth/Free Pratique/Port Or Not) clauses in dry bulk port charters to protect Owners against anchorage congestion delays.',
  },
  {
    term: 'Laydays & Cancelling',
    abbr: 'LAYCAN',
    category: 'Contract Clauses',
    definition:
      'The agreed window during which the vessel must tender valid NOR at the load port. Before the first day, Charterers need not start laytime; after the cancelling date, Charterers gain the right to cancel.',
    brokerTip:
      'Always check your ballast sea days + weather margin against the cancelling date. Missing laycan puts the entire fixture at risk.',
  },
  {
    term: 'On Subjects / Clean Fixed',
    abbr: 'SUBS / FIXED CLEAN',
    category: 'Negotiation',
    definition:
      'When main terms are agreed, the fixture is "on subjects" (conditional upon contingencies like Stem, Receivers, Board Approval, or Vetting). Once all subjects are lifted within the deadline, the ship is "fully fixed" (clean).',
    brokerTip:
      'Time-limit every subject carefully (e.g., "Sub Stem latest 1700 hrs London time tomorrow") so Charterers cannot treat your vessel as a free market option.',
  },
  {
    term: 'Firm Offer & Without Guarantee',
    abbr: 'FIRM / WOG',
    category: 'Negotiation',
    definition:
      'A Firm Offer legally binds the proposing party if accepted cleanly before the stated expiry time. WOG ("without guarantee") is a non-binding market indication used during preliminary sounding.',
    brokerTip:
      'Never issue an open-ended firm offer without a reply-time deadline ("for reply firm within 30 mins London time").',
  },
];
