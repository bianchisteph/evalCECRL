import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, GraduationCap, ClipboardList, User,
  Database, UserCheck, Moon, Sun, Menu, X, ChevronLeft,
  Shield, FileText
} from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext.jsx';
import { useCsvMapping } from '../../contexts/CsvMappingContext.jsx';

const navItems = [
  { to: '/',            icon: LayoutDashboard, label: 'Tableau de bord' },
  { to: '/classes',     icon: GraduationCap,   label: 'Classes' },
  { to: '/evaluation',  icon: ClipboardList,   label: 'Évaluations' },
  { to: '/students',    icon: User,            label: 'Élèves' },
  { to: '/data',        icon: Database,        label: 'Données' },
  { to: '/student-mode', icon: UserCheck,      label: 'Mode Élève' },
];

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { isLoaded: csvLoaded, fileName: csvFile, clearMapping } = useCsvMapping();
  const location = useLocation();

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`sidebar ${sidebarOpen ? 'open' : ''} ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[260px]'
        } flex flex-col border-r border-[var(--color-surface-border)] bg-[var(--color-surface-card)] transition-all duration-300 shrink-0 z-[100]`}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 p-4 border-b border-[var(--color-surface-border)]">
          <div className="w-9 h-9 rounded-lg gradient-primary flex items-center justify-center shrink-0">
            <FileText size={18} className="text-white" />
          </div>
          {!sidebarCollapsed && (
            <div className="animate-fade-in">
              <h1 className="text-sm font-bold gradient-text">EvalCECRL</h1>
              <p className="text-[10px] text-[var(--color-text-muted)]">Compétences Anglais</p>
            </div>
          )}
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="ml-auto btn-ghost p-1 rounded-md hidden md:flex"
            title={sidebarCollapsed ? 'Étendre' : 'Réduire'}
          >
            <ChevronLeft size={16} className={`transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `nav-link ${isActive ? 'active' : ''} ${sidebarCollapsed ? 'justify-center px-3' : ''}`
              }
              title={sidebarCollapsed ? item.label : undefined}
            >
              <item.icon size={18} />
              {!sidebarCollapsed && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* CSV Status + Theme Toggle */}
        <div className="p-3 border-t border-[var(--color-surface-border)] space-y-2">
          {csvLoaded && !sidebarCollapsed && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--color-success)]/10 border border-[var(--color-success)]/20 text-xs">
              <Shield size={14} className="text-[var(--color-success)] shrink-0" />
              <div className="min-w-0">
                <p className="text-[var(--color-success)] font-medium truncate">CSV chargé</p>
                <p className="text-[var(--color-text-muted)] truncate">{csvFile}</p>
              </div>
              <button
                onClick={clearMapping}
                className="text-[var(--color-text-muted)] hover:text-[var(--color-danger)] ml-auto shrink-0"
                title="Décharger le CSV"
              >
                <X size={12} />
              </button>
            </div>
          )}

          <button
            onClick={toggleTheme}
            className={`nav-link w-full ${sidebarCollapsed ? 'justify-center px-3' : ''}`}
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            {!sidebarCollapsed && (
              <span>{theme === 'dark' ? 'Mode clair' : 'Mode sombre'}</span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden">
        {/* Mobile Header */}
        <div className="md:hidden flex items-center gap-3 p-4 border-b border-[var(--color-surface-border)] bg-[var(--color-surface-card)] sticky top-0 z-50">
          <button
            onClick={() => setSidebarOpen(true)}
            className="btn-ghost p-2 rounded-md"
          >
            <Menu size={20} />
          </button>
          <h1 className="text-sm font-bold gradient-text">EvalCECRL</h1>
        </div>

        <div className="p-6 max-w-[1400px] mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
