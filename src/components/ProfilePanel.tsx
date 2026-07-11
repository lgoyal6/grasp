import { useEffect, useState } from 'react';
import { api } from '../api';

interface LedgerEntry {
  id: string;
  session_id: string;
  payload: {
    verdict?: string;
    score?: number;
    probe_count?: number;
    timestamp?: string;
    [key: string]: unknown;
  };
  hash: string;
  prev_hash: string;
  created_at: string;
}

interface ProbeSession {
  id: string;
  verdict: string | null;
  authenticity_score: number | null;
  confidence: string | null;
  started_at: string;
  completed_at: string | null;
  assignment_title: string;
  assignment_type: string;
}

interface Profile {
  student: { id: string; name: string; email: string };
  competency: { aggregate_signal: number | null; skills: Record<string, number> | null; updated_at: string | null };
  sessions: ProbeSession[];
  ledger_integrity: { valid: boolean; chain_length: number; root_hash: string | null };
  evidence_trail: LedgerEntry[];
}

interface Props {
  studentId: string;
  onBack: () => void;
}

function SignalBar({ score }: { score: number }) {
  const color = score >= 70 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444';
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, background: color }} />
      </div>
      <span className="text-sm font-bold w-10 text-right" style={{ color }}>{score}</span>
    </div>
  );
}

function HashPill({ hash, valid }: { hash: string; valid: boolean }) {
  const short = hash.substring(0, 8) + '…' + hash.substring(hash.length - 4);
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded ${valid ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
      <span>{valid ? '🔒' : '⚠️'}</span>{short}
    </span>
  );
}

export default function ProfilePanel({ studentId, onBack }: Props) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exported, setExported] = useState(false);

  useEffect(() => {
    api.getProfile(studentId)
      .then(d => setProfile(d))
      .finally(() => setLoading(false));
  }, [studentId]);

  const handleExport = async () => {
    setExporting(true);
    const passport = await api.exportCredential(studentId);
    setExporting(false);
    setExported(true);
    // Download as JSON file
    const blob = new Blob([JSON.stringify(passport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `grasp-passport-${studentId.substring(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-6 h-6 border-2 border-orange-300 border-t-orange-500 rounded-full animate-spin mr-3"></div>
      <span className="text-gray-500 text-sm">Loading competency profile…</span>
    </div>
  );

  if (!profile) return (
    <div className="text-center py-20 text-gray-400 text-sm">Profile not found</div>
  );

  const { student, competency, sessions, ledger_integrity, evidence_trail } = profile;
  const agg = competency?.aggregate_signal ?? 50;
  const skills = competency?.skills ?? {};
  const completedSessions = sessions.filter(s => s.verdict !== null);

  return (
    <div>
      {/* Back */}
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-orange-600 transition-colors mb-5">
        <span>←</span> Back to submissions
      </button>

      {/* Student header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-xl font-bold">
            {student.name.charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-semibold text-gray-800">{student.name}</h2>
            <p className="text-sm text-gray-500">{student.email}</p>
          </div>
        </div>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-60"
        >
          {exporting ? (
            <><span className="w-3.5 h-3.5 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin"></span>Exporting…</>
          ) : exported ? (
            <><span className="text-green-600">✓</span>Passport Downloaded</>
          ) : (
            <><span>⬇</span>Export Competency Passport</>
          )}
        </button>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Left: aggregate signal + skills */}
        <div className="col-span-1 space-y-4">
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-4">Aggregate Signal</p>
            <div className="text-center mb-4">
              <span className="text-4xl font-bold" style={{ color: agg >= 70 ? '#22c55e' : agg >= 50 ? '#f59e0b' : '#ef4444' }}>{agg}</span>
              <span className="text-gray-400 text-sm">/100</span>
            </div>
            <SignalBar score={agg} />
            <p className="text-xs text-gray-400 mt-3 text-center">
              Across {completedSessions.length} completed probe session{completedSessions.length !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Skills breakdown */}
          {Object.keys(skills).length > 0 && (
            <div className="bg-white rounded-lg border border-gray-200 shadow-sm p-5">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-3">Skill Evidence</p>
              <div className="space-y-3">
                {Object.entries(skills).map(([skill, score]) => (
                  <div key={skill}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-600 capitalize">{skill.replace(/_/g, ' ')}</span>
                      <span className="font-medium text-gray-700">{score}</span>
                    </div>
                    <SignalBar score={typeof score === 'number' ? score : 50} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Ledger integrity */}
          <div className={`rounded-lg border p-4 ${ledger_integrity.valid ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-base">{ledger_integrity.valid ? '🔒' : '⚠️'}</span>
              <p className={`text-xs font-semibold ${ledger_integrity.valid ? 'text-green-800' : 'text-red-800'}`}>
                {ledger_integrity.valid ? 'Hash chain intact' : 'Chain integrity error'}
              </p>
            </div>
            <p className="text-xs text-gray-600 mb-2">{ledger_integrity.chain_length} evidence entries verified</p>
            {ledger_integrity.root_hash && (
              <div>
                <p className="text-xs text-gray-400 mb-1">Root hash:</p>
                <code className="text-xs text-gray-600 break-all">{ledger_integrity.root_hash.substring(0, 16)}…</code>
              </div>
            )}
          </div>
        </div>

        {/* Right: sessions + evidence trail */}
        <div className="col-span-2 space-y-4">
          {/* Session history */}
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
            <div className="px-5 py-3.5 border-b border-gray-100">
              <p className="text-sm font-medium text-gray-700">Probe Sessions</p>
            </div>
            {sessions.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No sessions yet</p>
            ) : (
              sessions.map(s => (
                <div key={s.id} className="flex items-center px-5 py-3.5 border-b border-gray-100 last:border-0">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{s.assignment_title}</p>
                    <p className="text-xs text-gray-400 capitalize">{s.assignment_type} assignment · {new Date(s.started_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <div className="ml-4 flex-shrink-0">
                    {s.verdict === null ? (
                      <span className="text-xs text-orange-500 font-medium">In progress…</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        {s.authenticity_score !== null && (
                          <span className="text-sm font-bold" style={{ color: (s.authenticity_score ?? 0) >= 70 ? '#22c55e' : '#ef4444' }}>
                            {s.authenticity_score}/100
                          </span>
                        )}
                        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${s.verdict === 'UNDERSTANDING_SUPPORTED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {s.verdict === 'UNDERSTANDING_SUPPORTED' ? 'Supported' : 'Not Demonstrated'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Evidence trail */}
          <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
            <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
              <p className="text-sm font-medium text-gray-700">Tamper-Evident Evidence Trail</p>
              <span className="text-xs text-gray-400">SHA-256 hash chain</span>
            </div>
            {evidence_trail.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-6">No evidence recorded yet</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {evidence_trail.map((entry, i) => (
                  <div key={entry.id} className="px-5 py-4">
                    <div className="flex items-start gap-3">
                      <div className="flex flex-col items-center mt-1 flex-shrink-0">
                        <div className="w-5 h-5 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs font-bold">
                          {evidence_trail.length - i}
                        </div>
                        {i < evidence_trail.length - 1 && (
                          <div className="w-px h-6 bg-gray-200 mt-1"></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                          <HashPill hash={entry.hash} valid={ledger_integrity.valid} />
                          {entry.prev_hash && (
                            <span className="text-xs text-gray-400">← prev: {entry.prev_hash.substring(0, 8)}…</span>
                          )}
                          <span className="text-xs text-gray-400 ml-auto">
                            {new Date(entry.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <div className="text-xs text-gray-600 space-y-0.5">
                          {entry.payload.verdict && (
                            <span className={`inline-block font-medium px-2 py-0.5 rounded-full text-xs ${entry.payload.verdict === 'UNDERSTANDING_SUPPORTED' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                              {entry.payload.verdict === 'UNDERSTANDING_SUPPORTED' ? 'Understanding Supported' : 'Not Demonstrated'}
                            </span>
                          )}
                          {entry.payload.score !== undefined && (
                            <p className="text-gray-500">Score: <span className="font-medium text-gray-700">{entry.payload.score}/100</span></p>
                          )}
                          {entry.payload.probe_count !== undefined && (
                            <p className="text-gray-500">Probes: {entry.payload.probe_count}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Passport preview */}
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-base">📜</span>
              <p className="text-sm font-medium text-gray-700">Competency Passport</p>
            </div>
            <p className="text-xs text-gray-500 mb-3">
              A portable, verifiable competency signal exportable to admissions platforms, employers, or district systems. Backed by the tamper-evident hash chain above.
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
              <div className="bg-white border border-gray-200 rounded p-2">
                <p className="font-medium text-gray-700 mb-0.5">Student-owned</p>
                <p>The credential travels with the student across platforms</p>
              </div>
              <div className="bg-white border border-gray-200 rounded p-2">
                <p className="font-medium text-gray-700 mb-0.5">Auditable</p>
                <p>Any verifier can re-derive the hash chain independently</p>
              </div>
              <div className="bg-white border border-gray-200 rounded p-2">
                <p className="font-medium text-gray-700 mb-0.5">Assistive framing</p>
                <p>Surfaces evidence of understanding, never accusation</p>
              </div>
              <div className="bg-white border border-gray-200 rounded p-2">
                <p className="font-medium text-gray-700 mb-0.5">Canvas → Classroom</p>
                <p>Same adapter interface ports to Google Classroom MCP</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
