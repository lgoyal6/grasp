import { useEffect, useRef, useState } from 'react';
import { api, DEMO, DEMO_RESPONSES } from '../api';
import type { ActiveSession } from '../App';

interface ProbeState {
  sessionId: string;
  probeType: string;
  probeText: string;
  turnNumber: number;
}

interface JudgmentResult {
  transferred: boolean;
  signal: number;
  evidence: string;
  reasoning: string;
  sessionScore: number;
  confidence: string;
  sessionComplete: boolean;
  verdict: string | null;
  nextProbe: ProbeState | null;
  memoryStored: boolean;
  memoryUpdate: string | null;
}

interface MemoryContext {
  provider: string;
  learner_id: string;
  summary: string;
  memories_found: number;
  reveal: string;
}

type Phase = 'loading' | 'probing' | 'judging' | 'complete' | 'error';

const PROBE_TYPE_LABELS: Record<string, string> = {
  boundary_case: 'Boundary Case',
  perturb_variable: 'Variable Perturbation',
  teach_back: 'Teach Back',
  predict_before_reveal: 'Predict & Derive',
};

function AnimatedGauge({ score, animating }: { score: number; animating: boolean }) {
  const color = score >= 70 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444';
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (score / 100) * circ;

  return (
    <div className="flex flex-col items-center">
      <svg width="130" height="130" viewBox="0 0 130 130">
        <circle cx="65" cy="65" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="12" />
        <circle
          cx="65" cy="65" r={radius} fill="none"
          stroke={color} strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform="rotate(-90 65 65)"
          style={{ transition: animating ? 'stroke-dashoffset 1.2s ease-in-out, stroke 0.5s' : 'none' }}
        />
        <text x="65" y="60" textAnchor="middle" fontSize="24" fontWeight="700" fill={color}>{score}</text>
        <text x="65" y="78" textAnchor="middle" fontSize="11" fill="#6b7280">/100</text>
      </svg>
      <div className="text-xs font-medium mt-1" style={{ color }}>
        {score >= 70 ? 'Understanding Supported' : score >= 50 ? 'Needs Review' : 'Not Demonstrated'}
      </div>
    </div>
  );
}

function ProbeBadge({ type }: { type: string }) {
  const colors: Record<string, string> = {
    boundary_case: 'bg-purple-50 text-purple-700 border-purple-200',
    perturb_variable: 'bg-blue-50 text-blue-700 border-blue-200',
    teach_back: 'bg-green-50 text-green-700 border-green-200',
    predict_before_reveal: 'bg-orange-50 text-orange-700 border-orange-200',
  };
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded border ${colors[type] || 'bg-gray-50 text-gray-600 border-gray-200'}`}>
      {PROBE_TYPE_LABELS[type] || type}
    </span>
  );
}

interface Props {
  session: ActiveSession;
  onClose: () => void;
  onViewProfile: () => void;
}

export default function ProbeModal({ session, onClose, onViewProfile }: Props) {
  const [phase, setPhase] = useState<Phase>('loading');
  const [probe, setProbe] = useState<ProbeState | null>(null);
  const [response, setResponse] = useState('');
  const [score, setScore] = useState(50);
  const [gaugeAnimating, setGaugeAnimating] = useState(false);
  const [judgment, setJudgment] = useState<JudgmentResult | null>(null);
  const [memoryContext, setMemoryContext] = useState<MemoryContext | null>(null);
  const [turns, setTurns] = useState<Array<{ probe: ProbeState; response: string; judgment: JudgmentResult }>>([]);
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const demoResponses = DEMO_RESPONSES[session.submissionId] || [];
  const isGenuineDemo =
    session.submissionId === DEMO.MAYA_ESSAY_SUB ||
    session.submissionId === DEMO.MAYA_CODE_SUB;
  const demoButtonLabel = isGenuineDemo ? '✓ Genuine Response' : '✗ Bluffer Response';
  const demoButtonClass = isGenuineDemo
    ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100'
    : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100';

  useEffect(() => {
    api.startProbe(session.submissionId).then(data => {
      if (data.error) { setPhase('error'); return; }
      setMemoryContext(data.memory_context ?? null);
      setProbe({ sessionId: data.session_id, probeType: data.probe_type, probeText: data.probe_text, turnNumber: data.turn_number });
      setPhase('probing');
    }).catch(() => setPhase('error'));
  }, [session.submissionId]);

  const fillDemo = (idx: number) => {
    setResponse(demoResponses[idx] ?? '');
    textareaRef.current?.focus();
  };

  const handleSubmit = async () => {
    if (!probe || !response.trim() || submitting) return;
    setSubmitting(true);
    setPhase('judging');

    const data = await api.respondToProbe(probe.sessionId, response.trim());
    setSubmitting(false);

    if (data.error) { setPhase('error'); return; }

    const result: JudgmentResult = {
      transferred: data.transferred,
      signal: data.signal,
      evidence: data.evidence,
      reasoning: data.reasoning,
      sessionScore: data.session_score,
      confidence: data.confidence,
      sessionComplete: data.session_complete,
      verdict: data.verdict,
      nextProbe: data.next_probe ? {
        sessionId: probe.sessionId,
        probeType: data.next_probe.probe_type,
        probeText: data.next_probe.probe_text,
        turnNumber: data.next_probe.turn_number,
      } : null,
      memoryStored: Boolean(data.memory_stored),
      memoryUpdate: data.memory_update ?? null,
    };

    setTurns(prev => [...prev, { probe, response: response.trim(), judgment: result }]);
    setJudgment(result);

    // Animate gauge
    setGaugeAnimating(true);
    setScore(result.sessionScore);
    setTimeout(() => setGaugeAnimating(false), 1400);

    if (data.session_complete) {
      setPhase('complete');
    } else if (result.nextProbe) {
      setProbe(result.nextProbe);
      setResponse('');
      setJudgment(null);
      setPhase('probing');
    }
  };

  const isComplete = phase === 'complete';
  const finalVerdict = isComplete && turns.length > 0 ? turns[turns.length - 1].judgment.verdict : null;
  const isSupported = finalVerdict === 'UNDERSTANDING_SUPPORTED';

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">Verify Understanding</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            <span className="font-medium text-gray-700">{session.studentName}</span>
            <span className="mx-1.5 text-gray-300">·</span>
            {session.assignmentTitle}
          </p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none mt-0.5">×</button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Left: probe + response */}
        <div className="col-span-2 space-y-4">

          {/* Prior turns */}
          {turns.map((t, i) => (
            <div key={i} className={`rounded-lg border p-4 ${t.judgment.transferred ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
              <div className="flex items-center gap-2 mb-2">
                <ProbeBadge type={t.probe.probeType} />
                <span className="text-xs text-gray-500">Turn {i + 1}</span>
                <span className={`ml-auto text-xs font-bold ${t.judgment.transferred ? 'text-green-700' : 'text-red-700'}`}>
                  {t.judgment.transferred ? '✓ TRANSFER' : '✗ COLLAPSE'}
                </span>
              </div>
              <p className="text-sm font-medium text-gray-700 mb-2">{t.probe.probeText}</p>
              <p className="text-sm text-gray-600 italic mb-2">"{t.response.substring(0, 150)}{t.response.length > 150 ? '…' : ''}"</p>
              {t.judgment.evidence && (
                <div className="text-xs text-gray-500 bg-white/70 rounded p-2 border border-gray-200">
                  <span className="font-medium">Evidence: </span>"{t.judgment.evidence.substring(0, 120)}…"
                </div>
              )}
            </div>
          ))}

          {/* Current probe */}
          {(phase === 'probing' || phase === 'judging') && probe && (
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-3">
                <ProbeBadge type={probe.probeType} />
                <span className="text-xs text-gray-400">Turn {probe.turnNumber}</span>
              </div>
              <p className="text-base font-medium text-gray-800 mb-4 leading-relaxed">{probe.probeText}</p>

              {/* Demo fill buttons */}
              {demoResponses.length > 0 && (
                <div className="flex gap-2 mb-3">
                  <span className="text-xs text-gray-400 self-center">Demo fill:</span>
                  <button onClick={() => fillDemo((probe.turnNumber - 1) % demoResponses.length)}
                    className={`text-xs px-2.5 py-1 rounded border transition-colors font-medium ${demoButtonClass}`}>
                    {demoButtonLabel}
                  </button>
                </div>
              )}

              <textarea
                ref={textareaRef}
                value={response}
                onChange={e => setResponse(e.target.value)}
                rows={5}
                placeholder="Type or use demo fill above, then click Submit…"
                disabled={phase === 'judging'}
                className="w-full border border-gray-300 rounded-lg px-3 py-2.5 text-sm text-gray-700 resize-none focus:outline-none focus:ring-2 focus:ring-orange-300 focus:border-orange-400 disabled:bg-gray-50 disabled:text-gray-400"
              />

              <div className="flex items-center justify-between mt-3">
                <span className="text-xs text-gray-400">{response.length} chars</span>
                <button
                  onClick={handleSubmit}
                  disabled={!response.trim() || phase === 'judging'}
                  className="text-sm font-medium px-5 py-2 rounded-lg text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: '#E66000' }}
                >
                  {phase === 'judging' ? (
                    <span className="flex items-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                      Judging…
                    </span>
                  ) : 'Submit Response'}
                </button>
              </div>
            </div>
          )}

          {/* Loading */}
          {phase === 'loading' && (
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
              <div className="w-6 h-6 border-2 border-orange-300 border-t-orange-500 rounded-full animate-spin mx-auto mb-3"></div>
              <p className="text-sm text-gray-500">Generating adaptive probe…</p>
            </div>
          )}

          {/* Error */}
          {phase === 'error' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-5 text-center">
              <p className="text-sm text-red-700 font-medium">Probe engine error</p>
              <p className="text-xs text-red-500 mt-1">Check Butterbase AI credits / BYOK configuration</p>
            </div>
          )}

          {/* Complete */}
          {isComplete && (
            <div className={`rounded-lg border p-5 ${isSupported ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">{isSupported ? '✅' : '⚠️'}</span>
                <span className={`font-semibold ${isSupported ? 'text-green-800' : 'text-red-800'}`}>
                  {isSupported ? 'Understanding Supported' : 'Understanding Not Demonstrated'}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-3">
                {isSupported
                  ? 'This student demonstrated reasoning transfer across both probes — genuine understanding is evidenced.'
                  : 'This student\'s responses suggest surface fluency rather than genuine reasoning. Probes collapsed under perturbation.'}
              </p>
              <div className="flex gap-2">
                <button onClick={onViewProfile}
                  className="text-sm font-medium px-4 py-2 rounded-lg bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors">
                  View Full Profile &amp; Evidence Trail
                </button>
                <button onClick={onClose}
                  className="text-sm text-gray-400 hover:text-gray-600 px-4 py-2 transition-colors">
                  Back to Submissions
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: live score gauge */}
        <div className="space-y-4">
          {memoryContext && (
            <div className="bg-violet-50 rounded-lg border border-violet-200 p-4 text-left">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-xs font-semibold text-violet-800 uppercase tracking-wide">Why this question?</p>
                <span className="text-[10px] font-medium text-violet-700 bg-white border border-violet-200 rounded px-1.5 py-0.5">
                  {memoryContext.provider}
                </span>
              </div>
              <p className="text-xs text-violet-900 leading-relaxed">{memoryContext.reveal}</p>
              <details className="mt-2">
                <summary className="text-xs text-violet-700 cursor-pointer">Open recalled memory ({memoryContext.memories_found})</summary>
                <p className="text-xs text-violet-700 leading-relaxed mt-2 border-t border-violet-200 pt-2">{memoryContext.summary}</p>
              </details>
            </div>
          )}

          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5 text-center">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-4">Understanding Signal</p>
            <AnimatedGauge score={score} animating={gaugeAnimating} />
            {judgment && (
              <div className={`mt-4 text-xs font-bold px-3 py-1.5 rounded-full inline-block ${judgment.transferred ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {judgment.transferred ? 'TRANSFER ↑' : 'COLLAPSE ↓'}
              </div>
            )}
          </div>

          {/* Evidence quote */}
          {judgment?.evidence && (
            <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Evidence</p>
              <p className="text-xs text-gray-600 italic leading-relaxed">"{judgment.evidence}"</p>
              {judgment.reasoning && (
                <p className="text-xs text-gray-400 mt-2 border-t border-gray-200 pt-2">{judgment.reasoning}</p>
              )}
            </div>
          )}

          {judgment?.memoryStored && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-left">
              <p className="text-xs text-emerald-800 font-semibold mb-1">New memory stored</p>
              <p className="text-xs text-emerald-700">{judgment.memoryUpdate}</p>
            </div>
          )}

          {/* Fairness note */}
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-3">
            <p className="text-xs text-blue-700 font-medium mb-1">Assistive, not punitive</p>
            <p className="text-xs text-blue-600">This signal surfaces evidence of understanding. Low-confidence results route to human review. Timing disabled for accommodated students.</p>
          </div>

          {/* Probe type legend */}
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">Probe Types</p>
            <div className="space-y-1.5">
              {Object.entries(PROBE_TYPE_LABELS).map(([k, v]) => (
                <div key={k} className="flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${k === 'boundary_case' ? 'bg-purple-400' : k === 'perturb_variable' ? 'bg-blue-400' : k === 'teach_back' ? 'bg-green-400' : 'bg-orange-400'}`}></span>
                  <span className="text-xs text-gray-500">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
