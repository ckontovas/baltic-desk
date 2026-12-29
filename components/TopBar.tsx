import React from 'react';
import { ActiveView } from '../types/chartering';

interface TopBarProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onNewVoyage: () => void;
}

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: 'briefing', label: 'Briefing' },
  { id: 'estimator', label: 'Estimator' },
  { id: 'negotiation', label: 'Negotiation' },
  { id: 'fixture', label: 'Fixture' },
  { id: 'glossary', label: 'Glossary' },
];

export const TopBar: React.FC<TopBarProps> = ({ activeView, onNavigate, onNewVoyage }) => {
  return (
    <header className="no-print sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#E2E6EC]">
      <div className="max-w-[1380px] mx-auto px-5 md:px-8 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => onNavigate('briefing')}
          className="font-display text-[21px] font-semibold tracking-tight text-[#0F3D5E] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D5E]/40 rounded-sm"
        >
          Baltic Desk
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D5E]/40 rounded-sm ${
                  isActive
                    ? 'text-[#0F3D5E]'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#0F3D5E]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onNewVoyage}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F3D5E] rounded-md hover:bg-[#0B2E47] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F3D5E]"
          >
            New Voyage
          </button>
        </div>
      </div>

      {/* Compact mobile tab strip */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden flex items-center gap-4 px-5 overflow-x-auto border-t border-[#E2E6EC] bg-[#FFFFFF]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`py-2.5 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#0F3D5E] text-[#0F3D5E]'
                  : 'border-transparent text-[#4B5563]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
