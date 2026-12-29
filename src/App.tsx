import { simulatorRequest } from './utils/simulatorRequest';
import { useEffect, useMemo, useState, useRef } from 'react';
import { TopBar } from './components/TopBar';
import { BriefingView } from './components/BriefingView';
import { EstimatorView } from './components/EstimatorView';
import { NegotiationView } from './components/NegotiationView';
import { FixtureView } from './components/FixtureView';
import { GlossaryView } from './components/GlossaryView';
import { VOYAGE_SCENARIOS } from './data/scenarios';
import {
  ActiveView,
  DebriefReport,
  EstimateInputs,
  MentorHint,
  NegotiationMessage,
  NegotiationStatus,
  OfferTerms,
  SavedFixture,
  VoyageScenario,
} from './types/chartering';
import { buildDefaultEstimateInputs, calculateVoyageEstimate } from './utils/voyageMath';

const STORAGE_KEY = 'baltic_desk_saved_fixtures_v1';

function buildDefaultChecklist(scenario: VoyageScenario): { label: string; lifted: boolean }[] {
  if (scenario.segment === 'MR2 Tanker') {
    return [
      { label: 'Confirm cargo stem & terminal acceptance', lifted: false },
      { label: 'Clear vessel vetting & SIRE inspection status', lifted: false },
      { label: 'Charterer senior management / trading approval', lifted: false },
      { label: 'Confirm ASBATANKVOY rider clauses & laycan notice', lifted: false },
    ];
  }
  return [
    { label: 'Confirm stem availability at load port', lifted: false },
    { label: 'Confirm receivers & discharge berth acceptance', lifted: false },
    { label: 'Charterer Board / internal management approval', lifted: false },
    { label: 'Confirm final charterparty proforma & clean recap', lifted: false },
  ];
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' LDN';
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('briefing');
  const [selectedScenario, setSelectedScenario] = useState<VoyageScenario>(VOYAGE_SCENARIOS[0]);
  const [estimateInputs, setEstimateInputs] = useState<EstimateInputs>(() =>
    buildDefaultEstimateInputs(VOYAGE_SCENARIOS[0])
  );
  const [draftOffer, setDraftOffer] = useState<OfferTerms>(() => ({
    ...VOYAGE_SCENARIOS[0].defaultOffer,
  }));
  const [messages, setMessages] = useState<NegotiationMessage[]>([]);
  const [status, setStatus] = useState<NegotiationStatus>('draft');
  const [subjectsChecklist, setSubjectsChecklist] = useState<{ label: string; lifted: boolean }[]>(
    () => buildDefaultChecklist(VOYAGE_SCENARIOS[0])
  );

  // Async states for Gemini API endpoints
  const [isSending, setIsSending] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [mentorHint, setMentorHint] = useState<MentorHint | null>(null);
  const [isFetchingHint, setIsFetchingHint] = useState(false);
  const [debrief, setDebrief] = useState<DebriefReport | null>(null);
  const [isGeneratingDebrief, setIsGeneratingDebrief] = useState(false);
  const [debriefError, setDebriefError] = useState<string | null>(null);

  const [sessionNotice, setSessionNotice] = useState('');
  const importRef = useRef<HTMLInputElement>(null);
  const sessionKey = 'baltic_desk_current_session_v1';
  const session = { version: 1, scenarioId: selectedScenario.id, activeView, estimateInputs,
    draftOffer, messages, status, subjectsChecklist, mentorHint, debrief };

  useEffect(() => {
    try {
      const raw = localStorage.getItem(sessionKey);
      if (raw) restoreSession(JSON.parse(raw));
    } catch { setSessionNotice('Saved session could not be restored.'); }
  }, []);

  useEffect(() => {
    try { localStorage.setItem(sessionKey, JSON.stringify(session)); }
    catch { setSessionNotice('Browser storage unavailable. Export your session to keep it.'); }
  }, [selectedScenario, activeView, estimateInputs, draftOffer, messages, status, subjectsChecklist, mentorHint, debrief]);

  function restoreSession(data: typeof session) {
    const scenario = VOYAGE_SCENARIOS.find(s => s.id === data?.scenarioId);
    if (!scenario || data.version !== 1 || !data.estimateInputs || !data.draftOffer ||
        !Array.isArray(data.messages) || !Array.isArray(data.subjectsChecklist) ||
        !['draft','negotiating','on_subs','fixed_clean','walked_away'].includes(data.status) ||
        !['briefing','estimator','negotiation','fixture','glossary'].includes(data.activeView)) {
      throw new Error('Invalid or unsupported session file.');
    }
    const numericKeys = Object.entries(buildDefaultEstimateInputs(scenario)).filter(([,v]) => typeof v === 'number').map(([k]) => k);
    if (numericKeys.some(k => !Number.isFinite((data.estimateInputs as unknown as Record<string, number>)[k])) ||
        !Number.isFinite(data.draftOffer.freightRate) || !Number.isFinite(data.draftOffer.cargoQty) ||
        data.subjectsChecklist.some(x => typeof x?.label !== 'string' || typeof x?.lifted !== 'boolean') ||
        data.messages.some(x => !x || typeof x.message !== 'string' || !x.offer)) {
      throw new Error('Session contains invalid values.');
    }
    setSelectedScenario(scenario); setActiveView(data.activeView);
    setEstimateInputs(data.estimateInputs); setDraftOffer(data.draftOffer);
    setMessages(data.messages); setStatus(data.status); setSubjectsChecklist(data.subjectsChecklist);
    setMentorHint(data.mentorHint ?? null); setDebrief(data.debrief ?? null);
    setApiError(null); setDebriefError(null);
  }

  function exportSession() {
    const blob = new Blob([JSON.stringify(session, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = 'baltic-session-' + selectedScenario.id + '.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSessionNotice('Session exported.');
  }

  async function importSession(file?: File) {
    if (!file) return;
    try {
      if (file.size > 5_000_000) throw new Error('Session file is too large.');
      restoreSession(JSON.parse(await file.text()));
      setSessionNotice('Session imported successfully.');
    } catch (e) { setSessionNotice(e instanceof Error ? e.message : 'Unable to import session.'); }
  }

  // Saved fixtures persisted locally
  const [savedFixtures, setSavedFixtures] = useState<SavedFixture[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedFixture[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedFixtures));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [savedFixtures]);

  const estimateOutputs = useMemo(
    () => calculateVoyageEstimate(estimateInputs, selectedScenario),
    [estimateInputs, selectedScenario]
  );

  const computeOfferTce = (offer: OfferTerms, scenario = selectedScenario, base = estimateInputs) =>
    calculateVoyageEstimate(
      {
        ...base,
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

  const resetCaseState = (scenario: VoyageScenario) => {
    setSelectedScenario(scenario);
    setEstimateInputs(buildDefaultEstimateInputs(scenario));
    setDraftOffer({ ...scenario.defaultOffer });
    setMessages([]);
    setStatus('draft');
    setSubjectsChecklist(buildDefaultChecklist(scenario));
    setApiError(null);
    setMentorHint(null);
    setDebrief(null);
    setDebriefError(null);
  };

  const handleSelectScenario = (scenario: VoyageScenario) => {
    resetCaseState(scenario);
  };

  const handleCarryEstimateToNegotiation = () => {
    setDraftOffer((prev) => ({
      ...prev,
      freightRate: estimateInputs.freightRate,
      cargoQty: estimateInputs.cargoQty,
      loadRate: estimateInputs.loadRateMtPerDay,
      dischRate: estimateInputs.dischRateMtPerDay,
      laytimeTerms: estimateInputs.laytimeTerms,
      addressCommPct: estimateInputs.addressCommPct,
      brokeragePct: estimateInputs.brokeragePct,
    }));
    setActiveView('negotiation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const persistFixtureSnapshot = (
    nextStatus: NegotiationStatus,
    finalOfferTerms: OfferTerms,
    nextMessages: NegotiationMessage[],
    nextChecklist: { label: string; lifted: boolean }[],
    nextDebrief?: DebriefReport
  ) => {
    const achieved = computeOfferTce(finalOfferTerms);
    const entry: SavedFixture = {
      id: `${selectedScenario.id}-${Date.now()}`,
      savedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      scenarioId: selectedScenario.id,
      scenarioTitle: selectedScenario.title,
      vesselName: selectedScenario.vesselName,
      routeLabel: selectedScenario.routeLabel,
      status: nextStatus,
      finalOffer: finalOfferTerms,
      achievedTce: achieved,
      targetTce: selectedScenario.ownerTargetTce,
      marketTce: selectedScenario.marketTce,
      rounds: Math.ceil(nextMessages.length / 2),
      messages: nextMessages,
      debrief: nextDebrief ?? debrief ?? undefined,
      subjectsChecklist: nextChecklist,
    };
    setSavedFixtures((prev) => [entry, ...prev].slice(0, 20));
  };

  const handleSendOffer = async (messageText: string) => {
    setApiError(null);
    setIsSending(true);
    const ownerTce = computeOfferTce(draftOffer);
    const ownerMsg: NegotiationMessage = {
      id: `owner-${Date.now()}`,
      role: 'owner_broker',
      senderName: "Owner's Broker (You)",
      timestamp: nowTimeLabel(),
      message:
        messageText ||
        `We offer firm on behalf of Owners at $${draftOffer.freightRate.toFixed(2)}/mt basis ${draftOffer.laytimeTerms}.`,
      validityText: 'Reply firm within 30 mins London time.',
      offer: { ...draftOffer },
      impliedTce: ownerTce,
    };

    const nextHistory = [...messages, ownerMsg];
    setMessages(nextHistory);
    setStatus('negotiating');

    try {
      const response = await simulatorRequest('/api/negotiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: {
            title: selectedScenario.title,
            routeLabel: selectedScenario.routeLabel,
            vesselName: selectedScenario.vesselName,
            dwt: selectedScenario.dwt,
            type: selectedScenario.segment,
            cargoName: selectedScenario.cargoName,
            charterParty: selectedScenario.charterParty,
            chartererName: selectedScenario.chartererName,
            chartererInitialFreight: selectedScenario.chartererInitialFreight,
            chartererMaxFreight: selectedScenario.chartererMaxFreight,
            marketTce: selectedScenario.marketTce,
            freightUnit: selectedScenario.freightUnit,
          },
          history: nextHistory.map((m) => ({
            role: m.role,
            message: m.message,
            offer: m.offer,
          })),
          studentOffer: draftOffer,
          studentMessage: ownerMsg.message,
          studentTce: ownerTce,
          roundNumber: Math.ceil(nextHistory.length / 2),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to get counterparty response.');
      }

      const counterOffer: OfferTerms = {
        ...draftOffer,
        ...data.counterOffer,
      };
      const chartererTce = computeOfferTce(counterOffer);
      const chartererMsg: NegotiationMessage = {
        id: `chtr-${Date.now()}`,
        role: 'charterer_broker',
        senderName: `${selectedScenario.chartererName} Broker`,
        timestamp: nowTimeLabel(),
        message: data.brokerMessage,
        validityText: data.validityText,
        offer: counterOffer,
        impliedTce: chartererTce,
        teachingNote: data.teachingNote,
      };

      const updatedHistory = [...nextHistory, chartererMsg];
      setMessages(updatedHistory);
      setDraftOffer(counterOffer);

      if (data.status === 'accepted_on_subs') {
        setStatus('on_subs');
        persistFixtureSnapshot('on_subs', counterOffer, updatedHistory, subjectsChecklist);
      } else if (data.status === 'walked_away') {
        setStatus('walked_away');
        persistFixtureSnapshot('walked_away', counterOffer, updatedHistory, subjectsChecklist);
      } else {
        setStatus('negotiating');
      }
    } catch (err) {
      setApiError(
        err instanceof Error ? err.message : 'Unable to reach negotiation counterparty.'
      );
      setMessages(messages);
    } finally {
      setIsSending(false);
    }
  };

  const handleAcceptChartererCounter = () => {
    const lastChtr = [...messages].reverse().find((m) => m.role === 'charterer_broker');
    if (!lastChtr) return;
    setDraftOffer({ ...lastChtr.offer });
    setStatus('on_subs');
    persistFixtureSnapshot('on_subs', lastChtr.offer, messages, subjectsChecklist);
    setActiveView('fixture');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequestHint = async () => {
    setApiError(null);
    setIsFetchingHint(true);
    try {
      const response = await simulatorRequest('/api/hint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: {
            title: selectedScenario.title,
            vesselName: selectedScenario.vesselName,
            routeLabel: selectedScenario.routeLabel,
          },
          history: messages,
          currentOffer: draftOffer,
          studentTce: computeOfferTce(draftOffer),
          ownerTargetTce: selectedScenario.ownerTargetTce,
          ownerMinTce: selectedScenario.ownerMinTce,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not retrieve mentor hint.');
      setMentorHint(data);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to reach mentor service.');
    } finally {
      setIsFetchingHint(false);
    }
  };

  const handleToggleSubject = (idx: number) => {
    setSubjectsChecklist((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, lifted: !item.lifted } : item))
    );
  };

  const handleLiftAllSubjects = () => {
    const allLifted = subjectsChecklist.map((s) => ({ ...s, lifted: true }));
    setSubjectsChecklist(allLifted);
    setStatus('fixed_clean');
    persistFixtureSnapshot('fixed_clean', draftOffer, messages, allLifted);
  };

  const handleGenerateDebrief = async () => {
    setDebriefError(null);
    setIsGeneratingDebrief(true);
    try {
      const response = await simulatorRequest('/api/debrief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: {
            title: selectedScenario.title,
            vesselName: selectedScenario.vesselName,
            routeLabel: selectedScenario.routeLabel,
          },
          finalOffer: draftOffer,
          finalTce: computeOfferTce(draftOffer),
          targetTce: selectedScenario.ownerTargetTce,
          minTce: selectedScenario.ownerMinTce,
          marketTce: selectedScenario.marketTce,
          status,
          history: messages,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to generate academic debrief.');
      setDebrief(data);
      persistFixtureSnapshot(status, draftOffer, messages, subjectsChecklist, data);
    } catch (err) {
      setDebriefError(err instanceof Error ? err.message : 'Debrief generation failed.');
    } finally {
      setIsGeneratingDebrief(false);
    }
  };

  const handleLoadFixture = (fix: SavedFixture) => {
    const found = VOYAGE_SCENARIOS.find((s) => s.id === fix.scenarioId);
    if (!found) return;
    setSelectedScenario(found);
    setEstimateInputs(buildDefaultEstimateInputs(found));
    setDraftOffer(fix.finalOffer);
    setMessages(fix.messages);
    setStatus(fix.status);
    setSubjectsChecklist(fix.subjectsChecklist);
    setDebrief(fix.debrief ?? null);
    setActiveView('fixture');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteFixture = (id: string) => {
    setSavedFixtures((prev) => prev.filter((f) => f.id !== id));
  };

  const finalOfferTce = computeOfferTce(draftOffer);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#111827]">
      <TopBar
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNewVoyage={() => {
          resetCaseState(selectedScenario);
          setActiveView('briefing');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      <section className="no-print bg-white border-b border-[#E2E6EC] px-5 py-3">
        <div className="max-w-[1380px] mx-auto flex flex-wrap items-center gap-3 text-sm">
          <span>Session · saved automatically in this browser</span>
          <button className="border rounded px-3 py-1" onClick={exportSession}>Export session</button>
          <button className="border rounded px-3 py-1" onClick={() => importRef.current?.click()}>Import session</button>
          <input ref={importRef} type="file" accept=".json,application/json" hidden onChange={e => {
            void importSession(e.target.files?.[0]); e.target.value = '';
          }} />
          <span role="status">{sessionNotice}</span>
        </div>
      </section>
      <main className="flex-1">
        {activeView === 'briefing' && (
          <BriefingView
            scenarios={VOYAGE_SCENARIOS}
            selectedScenario={selectedScenario}
            onSelectScenario={handleSelectScenario}
            onStartEstimator={() => {
              setActiveView('estimator');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStartNegotiation={() => {
              setActiveView('negotiation');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'estimator' && (
          <EstimatorView
            scenario={selectedScenario}
            inputs={estimateInputs}
            outputs={estimateOutputs}
            onChangeInputs={setEstimateInputs}
            onResetInputs={() => setEstimateInputs(buildDefaultEstimateInputs(selectedScenario))}
            onProceedToNegotiation={handleCarryEstimateToNegotiation}
          />
        )}

        {activeView === 'negotiation' && (
          <NegotiationView
            scenario={selectedScenario}
            estimateInputs={estimateInputs}
            draftOffer={draftOffer}
            onChangeDraftOffer={setDraftOffer}
            messages={messages}
            status={status}
            onSendOffer={handleSendOffer}
            onAcceptChartererCounter={handleAcceptChartererCounter}
            onResetNegotiation={() => {
              setMessages([]);
              setStatus('draft');
              setDraftOffer({ ...selectedScenario.defaultOffer });
              setMentorHint(null);
              setApiError(null);
            }}
            onProceedToFixture={() => {
              setActiveView('fixture');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            isSending={isSending}
            apiError={apiError}
            mentorHint={mentorHint}
            isFetchingHint={isFetchingHint}
            onRequestHint={handleRequestHint}
          />
        )}

        {activeView === 'fixture' && (
          <FixtureView
            scenario={selectedScenario}
            finalOffer={draftOffer}
            achievedTce={finalOfferTce}
            status={status}
            messages={messages}
            subjectsChecklist={subjectsChecklist}
            onToggleSubject={handleToggleSubject}
            onLiftAllSubjects={handleLiftAllSubjects}
            debrief={debrief}
            isGeneratingDebrief={isGeneratingDebrief}
            debriefError={debriefError}
            onGenerateDebrief={handleGenerateDebrief}
            savedFixtures={savedFixtures}
            onLoadFixture={handleLoadFixture}
            onDeleteFixture={handleDeleteFixture}
            onGoToNegotiation={() => {
              setActiveView('negotiation');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'glossary' && <GlossaryView />}
      </main>

      <footer className="no-print border-t border-[#E2E6EC] bg-white mt-12">
        <div className="max-w-[1380px] mx-auto px-5 md:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B7280]">
          <p>Baltic Desk — UK Postgraduate Voyage Chartering &amp; Shipbroking Simulator</p>
          <p>Educational market scenarios · All freight calculations in USD</p>
        </div>
      </footer>
    </div>
  );
}
