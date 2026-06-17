import React, { useState } from 'react';
import { useAppContext } from '../store/AppContext';
import { cn } from '../lib/utils';
import { LayoutDashboard, Users, Briefcase, Bell, LogOut, ChevronLeft, ChevronRight, Building2, UserPlus, UserCircle } from 'lucide-react';
import { Logo } from './Logo';

const ROLE_LABEL: Record<string, string> = {
  MASTER_ADMIN: 'Master Admin',
  INSTITUTION_ADMIN: 'Institution Admin',
  PLACEMENT: 'Placement Team',
  FACULTY: 'Faculty',
  STUDENT: 'Student',
};

export const Layout: React.FC<{ children: React.ReactNode, activeTab: string, setActiveTab: (tab: string) => void }> = ({ children, activeTab, setActiveTab }) => {
  const { currentUser, logout } = useAppContext();
  const [collapsed, setCollapsed] = useState(false);

  if (!currentUser) return null;

  const navItems = [
    { name: 'Dashboard', icon: LayoutDashboard, roles: ['MASTER_ADMIN', 'INSTITUTION_ADMIN', 'PLACEMENT', 'FACULTY', 'STUDENT'] },
    { name: 'Students Directory', icon: Users, roles: ['MASTER_ADMIN', 'INSTITUTION_ADMIN', 'PLACEMENT', 'FACULTY'] },
    { name: 'Placement Drives', icon: Briefcase, roles: ['MASTER_ADMIN', 'INSTITUTION_ADMIN', 'PLACEMENT', 'FACULTY'] },
    { name: 'My Profile', icon: UserCircle, roles: ['STUDENT'] },
    { name: 'Notice Board', icon: Bell, roles: ['MASTER_ADMIN', 'INSTITUTION_ADMIN', 'PLACEMENT', 'FACULTY', 'STUDENT'] },
    { name: 'Team & Roster', icon: UserPlus, roles: ['MASTER_ADMIN', 'INSTITUTION_ADMIN'] },
    { name: 'Institutions', icon: Building2, roles: ['MASTER_ADMIN'] },
  ];

  const filteredNav = navItems.filter(i => i.roles.includes(currentUser.role));

  return (
    <div className="flex h-screen bg-stone-50 overflow-hidden font-sans text-stone-900">
      {/* Sidebar */}
      <aside className={cn(
        "bg-white border-r border-stone-200 transition-all duration-300 flex flex-col relative z-20",
        collapsed ? "w-20" : "w-64"
      )}>
        <div className="p-6 border-b border-stone-100 flex items-center justify-between">
          {!collapsed ? <Logo /> : <Logo hideText />}
          <button onClick={() => setCollapsed(!collapsed)} className="p-1 hover:bg-stone-100 rounded-md transition-colors text-stone-500">
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>

        <nav className="flex-1 px-4 py-8 space-y-1 overflow-y-auto">
          {filteredNav.map(item => (
            <button
              key={item.name}
              onClick={() => setActiveTab(item.name)}
              className={cn(
                "flex items-center w-full p-3 rounded-lg transition-colors group relative",
                activeTab === item.name
                  ? "bg-brand-50 text-brand-800 font-medium"
                  : "text-stone-600 hover:bg-stone-50 hover:text-stone-900"
              )}
            >
              <item.icon size={18} className={cn("shrink-0", activeTab === item.name ? "text-brand-700" : "text-stone-400")} />
              {!collapsed && <span className="ml-4 text-sm">{item.name}</span>}
              {collapsed && (
               <div className="absolute left-16 bg-stone-900 text-white text-xs font-medium px-3 py-2 rounded-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                  {item.name}
                </div>
              )}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-stone-100 flex flex-col space-y-2">
            <button
              onClick={logout}
              className={cn(
                "flex items-center w-full p-3 rounded-lg transition-colors group relative text-red-600 hover:bg-red-50",
                collapsed && "justify-center"
              )}
            >
              <LogOut size={18} className="shrink-0" />
              {!collapsed && <span className="ml-4 text-sm font-medium">Log out</span>}
              {collapsed && (
               <div className="absolute left-16 bg-stone-900 text-white text-xs font-medium px-3 py-2 rounded-md opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
                  Log out
                </div>
              )}
            </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-stone-50">
        <header className="h-20 bg-white border-b border-stone-200 px-8 flex items-center justify-between shrink-0 z-10 relative">
          <h1 className="text-xl font-serif font-semibold text-stone-900">
            {ROLE_LABEL[currentUser.role]} Overview
          </h1>
          <div className="flex items-center gap-4">
            <div className="text-right hidden md:block">
              <p className="text-sm font-medium text-stone-900">{currentUser.name}</p>
              <p className="text-xs text-stone-500">{ROLE_LABEL[currentUser.role]} &middot; {currentUser.email}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-brand-50 text-brand-700 flex items-center justify-center font-semibold text-lg overflow-hidden relative shadow-sm border border-brand-100">
              {currentUser.name.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-6 md:p-10 relative z-10">
          {children}
        </div>
      </main>
    </div>
  );
};
