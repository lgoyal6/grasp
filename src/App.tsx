import { useState } from 'react';
import AssignmentList from './components/AssignmentList';
import SubmissionList from './components/SubmissionList';
import ProbeModal from './components/ProbeModal';
import ProfilePanel from './components/ProfilePanel';
import { DEMO } from './api';
import './index.css';

export type View = 'assignments' | 'submissions' | 'probe' | 'profile';

export interface ActiveSession {
  submissionId: string;
  studentName: string;
  assignmentTitle: string;
  studentId: string;
}

export default function App() {
  const [view, setView] = useState<View>('assignments');
  const [selectedAssignment, setSelectedAssignment] = useState<{ id: string; title: string; type: string } | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [profileStudentId, setProfileStudentId] = useState<string | null>(null);

  const handleSelectAssignment = (a: { id: string; title: string; type: string }) => {
    setSelectedAssignment(a);
    setView('submissions');
  };

  const handleVerify = (sub: { id: string; student_name: string; assignment_title: string; student_id: string }) => {
    setActiveSession({ submissionId: sub.id, studentName: sub.student_name, assignmentTitle: sub.assignment_title, studentId: sub.student_id });
    setView('probe');
  };

  const handleViewProfile = (studentId: string) => {
    setProfileStudentId(studentId);
    setView('profile');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Canvas-style top nav */}
      <header style={{ background: '#E66000' }} className="shadow-md">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-white/20 flex items-center justify-center text-white text-sm font-bold">G</div>
            <span className="font-semibold text-lg text-white">Grasp</span>
            <span className="text-white/60 text-sm">— Understanding Verification</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="bg-white/20 text-white text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-green-300 rounded-full inline-block"></span>
              LTI Connected · Canvas
            </span>
            <span className="text-white/80">Ms. Taylor</span>
          </div>
        </div>
      </header>

      {/* Breadcrumb */}
      <div className="bg-white border-b border-gray-200 px-4">
        <div className="max-w-6xl mx-auto flex items-center gap-2 text-sm text-gray-500 h-10">
          <button onClick={() => setView('assignments')} className="hover:text-orange-600 transition-colors">
            AP English &amp; CS — Period 3
          </button>
          {(view === 'submissions' || view === 'probe') && selectedAssignment && (
            <>
              <span className="text-gray-300">›</span>
              <button onClick={() => setView('submissions')} className="hover:text-orange-600 transition-colors">
                {selectedAssignment.title}
              </button>
            </>
          )}
          {view === 'probe' && activeSession && (
            <>
              <span className="text-gray-300">›</span>
              <span className="text-orange-600 font-medium">Verify · {activeSession.studentName}</span>
            </>
          )}
          {view === 'profile' && (
            <>
              <span className="text-gray-300">›</span>
              <span className="text-orange-600 font-medium">Competency Profile</span>
            </>
          )}
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {view === 'assignments' && (
          <AssignmentList courseId={DEMO.COURSE_ID} onSelect={handleSelectAssignment} />
        )}
        {view === 'submissions' && selectedAssignment && (
          <SubmissionList
            assignment={selectedAssignment}
            onVerify={handleVerify}
            onViewProfile={handleViewProfile}
          />
        )}
        {view === 'probe' && activeSession && (
          <ProbeModal
            session={activeSession}
            onClose={() => { setView('submissions'); setActiveSession(null); }}
            onViewProfile={() => handleViewProfile(activeSession.studentId)}
          />
        )}
        {view === 'profile' && profileStudentId && (
          <ProfilePanel
            studentId={profileStudentId}
            onBack={() => setView('submissions')}
          />
        )}
      </main>
    </div>
  );
}
