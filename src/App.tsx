import React, { useState } from 'react';
import { AppProvider, useAppContext } from './store/AppContext';
import { Layout } from './components/Layout';
import { AdminDashboard } from './components/roles/AdminDashboard';
import { PlacementDashboard } from './components/roles/PlacementDashboard';
import { FacultyDashboard } from './components/roles/FacultyDashboard';
import { StudentDashboard } from './components/roles/StudentDashboard';
import { NoticeBoard } from './components/NoticeBoard';
import { Institutions } from './components/roles/Institutions';
import { TeamRoster } from './components/roles/TeamRoster';
import { MyProfile } from './components/MyProfile';
import Login from './components/Login';
import { Logo } from './components/Logo';
import { ShieldAlert, Hourglass } from 'lucide-react';

const StatusScreen: React.FC<{ icon: React.ReactNode; title: string; message: string }> = ({ icon, title, message }) => {
  const { logout } = useAppContext();
  return (
    <div className="min-h-screen bg-stone-50 flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl shadow-sm p-8 text-center">
        <div className="flex justify-center mb-5"><Logo hideText /></div>
        <div className="w-12 h-12 mx-auto rounded-full bg-brand-50 text-brand-700 flex items-center justify-center mb-4">{icon}</div>
        <h2 className="text-lg font-semibold text-stone-900 mb-2">{title}</h2>
        <p className="text-sm text-stone-500 leading-relaxed mb-6">{message}</p>
        <button onClick={logout} className="text-sm font-medium text-stone-500 hover:text-stone-700 transition-colors">
          Sign out and try a different account
        </button>
      </div>
    </div>
  );
};

const DashboardRouter: React.FC = () => {
  const { currentUser, loading, bootstrapError } = useAppContext();
  const [activeTab, setActiveTab] = useState('Dashboard');

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center">
        <p className="text-stone-400 text-sm font-medium">Authenticating securely…</p>
      </div>
    );
  }

  if (bootstrapError) {
    return <StatusScreen icon={<ShieldAlert size={22} />} title="We couldn't set up your account" message={bootstrapError} />;
  }

  if (!currentUser) {
    return <Login />;
  }

  if (currentUser.role === 'STUDENT' && !currentUser.institutionId) {
    return (
      <StatusScreen
        icon={<Hourglass size={22} />}
        title="Almost there"
        message="Your account hasn't been linked to an institution yet. Ask your placement office or faculty to add your roll number to the student roster, then sign in again."
      />
    );
  }

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'Dashboard' && (() => {
        switch (currentUser.role) {
          case 'MASTER_ADMIN':
          case 'INSTITUTION_ADMIN': return <AdminDashboard />;
          case 'PLACEMENT': return <PlacementDashboard />;
          case 'FACULTY': return <FacultyDashboard />;
          case 'STUDENT': return <StudentDashboard />;
          default: return <div>Access Denied.</div>;
        }
      })()}

      {activeTab === 'Placement Drives' && currentUser.role !== 'STUDENT' && <PlacementDashboard />}
      {activeTab === 'Students Directory' && currentUser.role !== 'STUDENT' && <FacultyDashboard />}
      {activeTab === 'Notice Board' && <NoticeBoard />}
      {activeTab === 'My Profile' && currentUser.role === 'STUDENT' && <MyProfile />}
      {activeTab === 'Institutions' && <Institutions />}
      {activeTab === 'Team & Roster' && <TeamRoster />}
    </Layout>
  );
};

export default function App() {
  return (
    <AppProvider>
      <DashboardRouter />
    </AppProvider>
  );
}
