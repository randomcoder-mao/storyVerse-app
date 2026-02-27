
import React from 'react';
import { AppSection, UserProfile } from '../types';

interface NavbarProps {
  currentSection: AppSection;
  onNavigate: (section: AppSection) => void;
  user: UserProfile;
}

const Navbar: React.FC<NavbarProps> = ({ currentSection, onNavigate, user }) => {
  const sections = [
    { id: AppSection.HOME, label: 'Home', icon: 'fa-house' },
    { id: AppSection.CREATION, label: 'Create', icon: 'fa-pen-nib' },
    { id: AppSection.HOLODECK, label: 'Holodeck', icon: 'fa-vr-cardboard' },
    { id: AppSection.CLUBS, label: 'Clubs', icon: 'fa-users-rectangle' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 md:top-0 md:bottom-auto glass z-50 border-t md:border-t-0 md:border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <div className="hidden md:flex items-center gap-2" onClick={() => onNavigate(AppSection.HOME)}>
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 cursor-pointer">
            <i className="fa-solid fa-book-sparkles text-xl"></i>
          </div>
          <span className="text-xl font-bold text-slate-800 tracking-tight cursor-pointer">StoryVerse</span>
        </div>

        <div className="flex flex-1 md:flex-none justify-around md:justify-center gap-2 md:gap-8">
          {sections.map((s) => (
            <button
              key={s.id}
              onClick={() => onNavigate(s.id)}
              className={`flex flex-col md:flex-row items-center gap-1 md:gap-2 px-3 py-1 rounded-xl transition-all ${
                currentSection === s.id 
                  ? 'text-indigo-600 bg-indigo-50' 
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <i className={`fa-solid ${s.icon} text-lg md:text-base`}></i>
              <span className="text-xs md:text-sm font-medium">{s.label}</span>
            </button>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-4">
          <div className="flex flex-col items-end">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Level {user.level}</span>
            <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-500" 
                style={{ width: `${(user.readingXP + user.creationXP) % 100}%` }}
              ></div>
            </div>
          </div>
          <div 
            onClick={() => onNavigate(AppSection.PROFILE)}
            className="w-10 h-10 rounded-full bg-slate-200 border-2 border-white shadow-sm overflow-hidden cursor-pointer hover:ring-2 ring-indigo-300 transition-all"
          >
            <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
