import { useEffect, useState } from 'react';
import { api } from '../api';

interface Assignment {
  id: string;
  title: string;
  type: string;
  prompt: string;
  rubric: string;
  created_at: string;
}

interface Props {
  courseId: string;
  onSelect: (a: { id: string; title: string; type: string }) => void;
}

export default function AssignmentList({ courseId, onSelect }: Props) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listData({ resource: 'assignments', course_id: courseId })
      .then(d => setAssignments(d.rows ?? []))
      .finally(() => setLoading(false));
  }, [courseId]);

  if (loading) return <div className="text-gray-400 py-8 text-center">Loading assignments…</div>;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-gray-800">Assignments</h2>
        <span className="text-sm text-gray-500">{assignments.length} assignment{assignments.length !== 1 ? 's' : ''}</span>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
        {assignments.map((a, i) => (
          <div key={a.id} className={`flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors cursor-pointer group ${i > 0 ? 'border-t border-gray-100' : ''}`}
            onClick={() => onSelect({ id: a.id, title: a.title, type: a.type })}>
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className={`w-8 h-8 rounded flex items-center justify-center text-white text-xs font-bold flex-shrink-0 ${a.type === 'code' ? 'bg-indigo-500' : 'bg-blue-500'}`}>
                {a.type === 'code' ? '</>' : 'A'}
              </div>
              <div className="min-w-0">
                <div className="font-medium text-gray-800 group-hover:text-orange-600 transition-colors truncate">{a.title}</div>
                <div className="text-xs text-gray-400 mt-0.5 capitalize">{a.type} assignment</div>
              </div>
            </div>
            <div className="flex items-center gap-3 ml-4 flex-shrink-0">
              <span className="text-xs text-gray-400">2 submissions</span>
              <span className="text-gray-300 group-hover:text-orange-400 transition-colors">›</span>
            </div>
          </div>
        ))}
      </div>

      {/* Explanation card */}
      <div className="mt-6 bg-orange-50 border border-orange-100 rounded-lg p-4">
        <div className="flex gap-3">
          <div className="text-orange-500 text-lg flex-shrink-0">💡</div>
          <div>
            <p className="text-sm font-medium text-orange-800">How Grasp works</p>
            <p className="text-sm text-orange-700 mt-0.5">
              Select an assignment to see submissions. Click <strong>"Verify Understanding"</strong> on any student to launch an adaptive reasoning probe — it tests whether they actually understand their own work, not just whether the work looks good.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
