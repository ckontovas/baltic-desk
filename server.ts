import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function handleApiError(res: express.Response, err: unknown, fallbackLabel: string) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[${fallbackLabel}]`, message);
  const lower = message.toLowerCase();
  if (lower.includes('api_key') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('not configured')) {
    return res.status(401).json({
      error: 'Gemini API key is missing or invalid. Please check your API key in Settings > Secrets.',
    });
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return res.status(429).json({
      error: 'Gemini API quota exceeded. Please try again shortly or verify your billing tier in Settings > Secrets.',
    });
  }
  return res.status(502).json({
    error: `Unable to reach negotiation service: ${message}`,
  });
}

async function runWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const retryable = msg.includes('503') || msg.includes('500') || msg.includes('timeout') || msg.includes('unavailable');
      if (!retryable || attempt === maxRetries) throw err;
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
    }
  }
  throw lastErr;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
});

app.post('/api/negotiate', async (req, res) => {
  try {
    const {
      scenario,
      history,
      studentOffer,
      studentMessage,
      studentTce,
      roundNumber,
    } = req.body;

    if (!scenario || !studentOffer) {
      return res.status(400).json({ error: 'Missing scenario or offer payload.' });
    }

    const ai = getGeminiClient();

    const systemInstruction = `You are a seasoned Charterer's Shipbroker based in London/Geneva negotiating a voyage charter fixture against a UK postgraduate maritime student acting as the Owner's Broker.

Stay strictly in character as the Charterer's Broker communicating via professional shipbroking telex/email style (authentic maritime shorthand where appropriate, always clear and commercially realistic — e.g., BSS 1/1, MOLOO/MOLCO, SHINC, SSHEX EIU, PWWD, PRHD, HD, FD, SUBS, WOG, "DECLINE / COUNTER FIRM").

Scenario context:
- Case: ${scenario.title} (${scenario.routeLabel})
- Vessel: ${scenario.vesselName} (${scenario.dwt} DWT, ${scenario.type})
- Cargo: ${scenario.cargoName}
- Charterparty Form: ${scenario.charterParty}
- Charterer Company: ${scenario.chartererName}
- Charterer's Initial Freight Indication: $${scenario.chartererInitialFreight.toFixed(2)}/mt
- Charterer's Walk-Away Ceiling Freight Rate (confidential internal mandate — do NOT state this exact ceiling directly): $${scenario.chartererMaxFreight.toFixed(2)}/mt
- Owner's Benchmark Market TCE context: $${scenario.marketTce}/day
- Freight unit: ${scenario.freightUnit}

Negotiation behaviour rules (crucial for realistic UK postgraduate training):
1. Do NOT cave in on Round 1 or 2. Test the student's commercial resilience, anchoring, and knowledge of charterparty clauses!
2. Respond specifically to what the student offered on: freight rate, quantity option (MOLOO benefits Owner, MOLCO benefits Charterer — push for MOLCO if Owner asks too high a rate), laytime terms (SHINC vs SSHEX EIU/UU — note weekends/holidays impact), demurrage/despatch ratio (Charterers typically push for Half Despatch vs Free Despatch, and lower demurrage), address commission (Charterers want 3.75% or 2.5% address commission), and subjects wording.
3. Make measured, realistic concessions ($0.20–$0.75/mt per round depending on how compelling the student's justification is and how close you are to your ceiling).
4. If the student's freight rate is at or below your walk-away ceiling AND the overall terms are commercially workable, you may set status to "accepted_on_subs" (agreed on subjects, ready for Clean Recap & Lifting Subjects).
5. If the student offers outrageously above your ceiling (e.g., more than $3.50/mt above ceiling after round 3 with zero movement), you may warn that Charterers will fix competing tonnage; if still completely deadlocked after round 6 with no reasonable gap, you may set status to "walked_away", otherwise stay engaged with "counter".
6. Return strictly valid JSON matching the schema. Include a short "teachingNote" (1–2 sentences, third-person lecturer whisper — strictly pedagogical, not revealing your exact ceiling number) explaining the commercial tactic behind the Charterer's move so students learn why brokers negotiate each clause.`;

    const formattedHistory = Array.isArray(history)
      ? history
          .map(
            (m: { role: string; message: string; offer?: Record<string, unknown> }, i: number) =>
              `Turn ${i + 1} [${m.role.toUpperCase()}]: ${m.message}\nTerms: ${JSON.stringify(m.offer ?? {})}`
          )
          .join('\n\n')
      : '';

    const prompt = `Round ${roundNumber}.

Prior negotiation transcript:
${formattedHistory || '(Opening round — no prior messages)'}

Student (Owner's Broker) latest FIRM OFFER / COUNTER:
- Message: "${studentMessage || ''}"
- Proposed Terms: ${JSON.stringify(studentOffer)}
- Student's implied Net TCE on this offer: $${Math.round(Number(studentTce) || 0)}/day

Respond as the Charterer's Broker (${scenario.chartererName}) with your authentic telex/email reply and exact structured counter-offer terms (or identical agreed terms if status is "accepted_on_subs"). Keep "brokerMessage" crisp, authentic, 3–6 lines, realistic shipbroking tone. Ensure numeric fields are accurate numbers.`;

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              status: {
                type: 'string',
                enum: ['counter', 'accepted_on_subs', 'walked_away'],
                description: 'Negotiation outcome of this turn.',
              },
              brokerMessage: {
                type: 'string',
                description: 'Authentic shipbroking reply from the Charterer broker.',
              },
              validityText: {
                type: 'string',
                description: 'Reply validity line e.g. Reply firm within 30 mins London time.',
              },
              counterOffer: {
                type: 'object',
                properties: {
                  freightRate: { type: 'number' },
                  cargoQty: { type: 'number' },
                  qtyTolerance: { type: 'string' },
                  laycan: { type: 'string' },
                  loadRate: { type: 'number' },
                  dischRate: { type: 'number' },
                  laytimeTerms: { type: 'string' },
                  demurrage: { type: 'number' },
                  despatchTerms: { type: 'string' },
                  addressCommPct: { type: 'number' },
                  brokeragePct: { type: 'number' },
                  charterParty: { type: 'string' },
                  subjects: { type: 'string' },
                },
                required: [
                  'freightRate',
                  'cargoQty',
                  'qtyTolerance',
                  'laycan',
                  'loadRate',
                  'dischRate',
                  'laytimeTerms',
                  'demurrage',
                  'despatchTerms',
                  'addressCommPct',
                  'brokeragePct',
                  'charterParty',
                  'subjects',
                ],
              },
              teachingNote: {
                type: 'string',
                description: 'Brief 1-2 sentence postgraduate coaching note explaining the commercial lever Charterers just pulled.',
              },
            },
            required: ['status', 'brokerMessage', 'validityText', 'counterOffer', 'teachingNote'],
          },
        },
      })
    );

    const raw = interaction.output_text?.trim();
    if (!raw) {
      return res.status(502).json({ error: 'Empty response received from negotiation engine.' });
    }
    const parsed = JSON.parse(raw);
    return res.json(parsed);
  } catch (err) {
    return handleApiError(res, err, 'api/negotiate');
  }
});

app.post('/api/hint', async (req, res) => {
  try {
    const { scenario, history, currentOffer, studentTce, ownerTargetTce, ownerMinTce } = req.body;
    if (!scenario || !currentOffer) {
      return res.status(400).json({ error: 'Missing scenario or offer context.' });
    }

    const ai = getGeminiClient();

    const prompt = `You are a Senior Baltic Exchange Dry Bulk / Tanker Mentor advising a UK MSc Shipping, Trade & Finance student acting as Owner's Broker.

Scenario: ${scenario.title} — ${scenario.vesselName} (${scenario.routeLabel})
Owner's Target TCE: $${ownerTargetTce}/day
Owner's Minimum Acceptable TCE (walk-away): $${ownerMinTce}/day
Student's Current Offer TCE: $${Math.round(Number(studentTce) || 0)}/day
Current Offer Terms: ${JSON.stringify(currentOffer)}

Recent negotiation turns:
${JSON.stringify((history ?? []).slice(-4))}

Provide concise, practical broker coaching in 3 short JSON fields:
- "headline": crisp 5-8 word strategic direction
- "advice": 2-3 clear sentences on what to trade next (e.g., freight vs demurrage/despatch/SHINC vs SSHEX/MOLOO vs MOLCO/address commission)
- "suggestedPhrase": one authentic 1-line broker message phrase the student can adapt.`;

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: 'Be crisp, authoritative, commercially realistic, and pedagogical. Do not reveal any hidden charterer ceiling.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              advice: { type: 'string' },
              suggestedPhrase: { type: 'string' },
            },
            required: ['headline', 'advice', 'suggestedPhrase'],
          },
        },
      })
    );

    const raw = interaction.output_text?.trim();
    if (!raw) return res.status(502).json({ error: 'Empty mentor response.' });
    return res.json(JSON.parse(raw));
  } catch (err) {
    return handleApiError(res, err, 'api/hint');
  }
});

app.post('/api/debrief', async (req, res) => {
  try {
    const { scenario, finalOffer, finalTce, targetTce, minTce, marketTce, status, history } = req.body;
    if (!scenario || !finalOffer) {
      return res.status(400).json({ error: 'Missing fixture data for debrief.' });
    }

    const ai = getGeminiClient();

    const prompt = `You are a UK University Programme Director in Maritime Economics & Chartering (MSc Shipping, Trade & Finance) grading and debriefing a postgraduate student's voyage charter fixture as Owner's Broker.

Scenario: ${scenario.title} — ${scenario.vesselName} (${scenario.routeLabel})
Fixture Status: ${status}
Final Agreed / Last Terms: ${JSON.stringify(finalOffer)}
Owner's Target TCE: $${targetTce}/day
Owner's Minimum Acceptable TCE: $${minTce}/day
Market Index Benchmark TCE: $${marketTce}/day
Student Achieved TCE: $${Math.round(Number(finalTce) || 0)}/day
Total Negotiation Rounds: ${Array.isArray(history) ? history.length : 0}
Transcript: ${JSON.stringify((history ?? []).map((h: { role: string; message: string; offer?: Record<string, unknown> }) => ({ role: h.role, msg: h.message, freight: h.offer?.freightRate, terms: h.offer?.laytimeTerms, dem: h.offer?.demurrage })))}

Evaluate rigorously using authentic UK postgraduate maritime standards:
1. UK Classification band label ("First Class (70%+)", "Upper Second / Merit (60-69%)", "Pass (50-59%)", or "Needs Revision (<50%)") based honestly on commercial outcome, clause protection, and negotiation craft.
2. Concise executive verdict (2-3 sentences).
3. Commercial analysis (TCE variance, freight rate vs bunker sensitivity, commissions).
4. Charterparty & risk analysis (MOLOO vs MOLCO, SHINC vs SSHEX, demurrage/despatch ratio, subjects wording).
5. Three concrete actionable takeaways for their next fixture.`;

    const interaction = await runWithRetry(() =>
      ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: prompt,
        system_instruction: 'Provide authoritative, rigorous, constructive UK postgraduate maritime feedback. Focus on real-world chartering economics and Charterparty risk allocation.',
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              classification: { type: 'string' },
              executiveSummary: { type: 'string' },
              commercialAnalysis: { type: 'string' },
              clauseRiskAnalysis: { type: 'string' },
              negotiationCraft: { type: 'string' },
              keyTakeaways: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: [
              'classification',
              'executiveSummary',
              'commercialAnalysis',
              'clauseRiskAnalysis',
              'negotiationCraft',
              'keyTakeaways',
            ],
          },
        },
      })
    );

    const raw = interaction.output_text?.trim();
    if (!raw) return res.status(502).json({ error: 'Empty debrief response.' });
    return res.json(JSON.parse(raw));
  } catch (err) {
    return handleApiError(res, err, 'api/debrief');
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Baltic Desk server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
