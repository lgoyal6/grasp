import { useEffect, useState } from 'react';
import { api } from '../api';

interface Submission {
  id: string;
  student_name: string;
  student_email: string;
  student_id: string;
  content: string;
  submitted_at: string;
  session_id: string | null;
  session_status: string | null;
  authenticity_score: number | null;
  verdict: string | null;
  confidence: string | null;
}

interface Props {
  assignment: { id: string; title: string; type: string };
  onVerify: (sub: { id: string; student_name: string; assignment_title: string; student_id: string }) => void;
  onViewProfile: (studentId: string) => void;
}

function ScoreBadge({ score, verdict, confidence }: { score: number | null; verdict: string | null; confidence: string | null }) {
  if (score === null) return null;
  const isGood = verdict === 'UNDERSTANDING_SUPPORTED';
  const color = isGood ? 'text-green-700 bg-green-50 border-green-200' : 'text-red-700 bg-red-50 border-red-200';
  return (
    <div className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${color}`}>
      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isGood ? 'bg-green-500' : 'bg-red-500'}`}></span>
      <span>{score}/100</span>
      {confidence && <span className="opacity-60">· {confidence} confidence</span>}
    </div>
  );
}

export default function SubmissionList({ assignment, onVerify, onViewProfile }: Props) {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api.listData({ resource: 'submissions', assignment_id: assignment.id })
      .then(d => setSubmissions(d.rows ?? []))
      .finally(() => setLoading(false));
  }, [assignment.id]);

  const refresh = () => {
    api.listData({ resource: 'submissions', assignment_id: assignment.id })
      .then(d => setSubmissions(d.rows ?? []));
  };

  if (loading) return <div className="text-gray-400 py-8 text-center">Loading submissions…</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-xl font-semibold text-gray-800">{assignment.title}</h2>
          <p className="text-sm text-gray-500 mt-0.5">{submissions.length} submissions · {assignment.type} assignment</p>
        </div>
        <button onClick={refresh} className="text-xs text-gray-400 hover:text-gray-600 transition-colors">↻ Refresh</button>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        <div className="grid grid-cols-5 gap-0 bg-gray-50 px-5 py-2.5 text-xs font-medium text-gray-500 border-b border-gray-200 uppercase tracking-wide">
          <span className="col-span-2">Student</span>
          <span>Submitted</span>
          <span>Understanding Signal</span>
          <span className="text-right">Actions</span>
        </div>

        {submissions.map(sub => (
          <div key={sub.id}>
            <div className="grid grid-cols-5 gap-0 items-center px-5 py-4 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
              <div className="col-span-2 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center text-sm font-semibold flex-shrink-0">
                  {sub.student_name.charAt(0)}
                </div>
                <div>
                  <div className="font-medium text-gray-800 text-sm">{sub.student_name}</div>
                  <div className="text-xs text-gray-400">{sub.student_email}</div>
                </div>
              </div>
              <div className="text-sm text-gray-500">
                {new Date(sub.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
              </div>
              <div>
                {sub.session_status === 'complete' ? (
                  <ScoreBadge score={sub.authenticity_score} verdict={sub.verdict} confidence={sub.confidence} />
                ) : sub.session_status === 'active' ? (
                  <span className="text-xs text-orange-600 font-medium">Probe in progress…</span>
                ) : (
                  <span className="text-xs text-gray-400">Not yet probed</span>
                )}
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => setExpanded(expanded === sub.id ? null : sub.id)}
                  className="text-xs text-gray-400 hover:text-gray-600 transition-colors px-2 py-1 rounded hover:bg-gray-100"
                >
                  {expanded === sub.id ? 'Hide' : 'Preview'}
                </button>
                {sub.session_status === 'complete' ? (
                  <button
                    onClick={() => onViewProfile(sub.student_id)}
                    className="text-xs font-medium px-3 py-1.5 rounded-md bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors"
                  >
                    View Profile
                  </button>
                ) : (
                  <button
                    onClick={() => onVerify({ id: sub.id, student_name: sub.student_name, assignment_title: assignment.title, student_id: sub.student_id })}
                    className="text-xs font-medium px-3 py-1.5 rounded-md text-white transition-colors"
                    style={{ background: '#E66000' }}
                  >
                    Verify Understanding
                  </button>
                )}
              </div>
            </div>

            {/* Submission preview */}
            {expanded === sub.id && (
              <div className="bg-gray-50 border-b border-gray-200 px-5 py-4">
                <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Submitted Work</p>
                <div className={`text-sm text-gray-700 leading-relaxed max-h-48 overflow-y-auto ${assignment.type === 'code' ? 'font-mono bg-gray-800 text-green-300 p-3 rounded text-xs' : ''}`}>
                  {sub.content.substring(0, 600)}{sub.content.length > 600 ? '…' : ''}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 text-xs text-gray-400 text-center">
        Both submissions are grade A quality — indistinguishable by plagiarism detection. Click "Verify Understanding" to see who actually knows the material.
      </div>
    </div>
  );
}
