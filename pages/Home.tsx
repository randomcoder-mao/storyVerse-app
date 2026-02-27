
import React, { useState, useEffect } from 'react';
import { Book, AppSection, UserProfile, Quest } from '../types';

interface HomeProps {
  user: UserProfile;
  books: Book[];
  onNavigate: (section: AppSection) => void;
  quests: Quest[];
  onCompleteQuest: (id: string) => void;
  onStartMuse: (prompt: string) => void;
  onOpenBook: (bookId: string) => void;
}

const Home: React.FC<HomeProps> = ({ user, books, onNavigate, quests, onCompleteQuest, onStartMuse, onOpenBook }) => {
  // Birthday logic
  const today = new Date();
  const isBirthday = user.birthday ? (
    today.getMonth() === new Date(user.birthday).getMonth() &&
    today.getDate() === new Date(user.birthday).getDate()
  ) : false;

  // --- DYNAMIC CONTENT: Time Greeting ---
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";

  // --- DYNAMIC CONTENT: Neural Transmissions (Daily Notifications) ---
  const transmissions = [
    { id: 't1', type: 'fact', title: 'Literary Echo', content: "Did you know? Mary Shelley wrote 'Frankenstein' when she was only 18 years old during a rainy summer in Switzerland.", icon: 'fa-shuttle-space' },
    { id: 't2', type: 'fact', title: 'Author Insight', content: "H.G. Wells was nominated for the Nobel Prize in Literature four times, but never won. He is now the 'Father of Science Fiction'.", icon: 'fa-user-pen' },
    { id: 't3', type: 'stat', title: 'Verse Milestone', content: "Over 50,000 chapters have been forged in the StoryVerse this week. The 'Cyberpunk' genre is currently trending!", icon: 'fa-chart-line' },
    { id: 't4', type: 'tip', title: 'Forge Pro-Tip', content: "Try setting the tone to 'Dark' and the genre to 'Noir' in the Forge for a gritty detective story aesthetic.", icon: 'fa-lightbulb' },
    { id: 't5', type: 'fact', title: 'Did You Know?', content: "'The Great Gatsby' sold fewer than 20,000 copies in its first year. It only became a classic after WWII.", icon: 'fa-star' },
    { id: 't6', type: 'social', title: 'Club Spotlight', content: "'Austen's Circle' is having a live VR debate on Chapter 12 tonight. Don't miss the tea!", icon: 'fa-users' }
  ];

  // Select a notification based on the day of the year
  const dayOfYear = Math.floor((new Date().getTime() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  const dailyTransmission = transmissions[dayOfYear % transmissions.length];
  
  const [showTransmission, setShowTransmission] = useState(() => {
    return !sessionStorage.getItem(`transmission_dismissed_${dailyTransmission.id}`);
  });

  const dismissTransmission = () => {
    setShowTransmission(false);
    sessionStorage.setItem(`transmission_dismissed_${dailyTransmission.id}`, 'true');
  };

  // --- DYNAMIC CONTENT: Live Ticker ---
  const [tickerIndex, setTickerIndex] = useState(0);
  const tickers = [
      "🚀 User 'Nova' just charted a new world: 'The Obsidian Expanse'",
      "📚 'Austen's Circle' is discussing Chapter 25 live in VR",
      "🔥 Trend Alert: Cyberpunk Noir stories are up 150% today",
      "💎 Daily Bounty: 'The Lost Archives' - +50 XP",
      "✍️ 450 new chapters generated in the last hour",
      "🪐 System Update: New 'Solar Punk' visualization model online"
  ];

  useEffect(() => {
      const interval = setInterval(() => {
          setTickerIndex(prev => (prev + 1) % tickers.length);
      }, 5000);
      return () => clearInterval(interval);
  }, [tickers.length]);

  // --- DYNAMIC CONTENT: Muse Reroll ---
  const [dailyMuse, setDailyMuse] = useState(() => {
    const prompts = [
      "What if the wind whispered secrets that came true?",
      "Describe a color that doesn't exist.",
      "A map to a city that only appears during a eclipse.",
      "The last clockmaker in a world where time has stopped.",
      "A library where every book is a portal to the author's mind.",
      "Write from the perspective of a house watching its owners grow.",
      "A detective story where the detective is the ghost."
    ];
    return prompts[Math.floor(Math.random() * prompts.length)];
  });

  const refreshMuse = (e: React.MouseEvent) => {
      e.stopPropagation();
      const prompts = [
        "A robot learning to paint emotions.",
        "The first flower to bloom on Mars.",
        "A train that travels through memories.",
        "A chef who cooks with ingredients from dreams.",
        "Someone discovers their reflection has a life of its own."
      ];
      setDailyMuse(prompts[Math.floor(Math.random() * prompts.length)]);
  };

  // --- LOGIC: Quest Linking ---
  const handleQuestClick = (quest: Quest) => {
      if (quest.isCompleted) return;
      
      switch(quest.type) {
          case 'reading': onNavigate(AppSection.DISCOVER); break;
          case 'creation': onNavigate(AppSection.CREATION); break;
          case 'social': onNavigate(AppSection.CLUBS); break;
          default: break;
      }
  };

  const nextLevelXP = 100;
  const currentLevelProgress = (user.readingXP + user.creationXP) % nextLevelXP;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 pb-24 md:pt-12 font-sans">
        
        {/* --- DYNAMIC NEURAL TRANSMISSION --- */}
        {showTransmission && (
            <div className="mb-8 animate-in slide-in-from-top-4 fade-in duration-500 relative group">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 to-cyan-500 rounded-3xl blur opacity-20 group-hover:opacity-40 transition-opacity"></div>
                <div className="relative bg-white/80 backdrop-blur-xl border border-indigo-100 rounded-3xl p-5 md:p-6 flex items-center gap-6 shadow-xl shadow-indigo-100/50">
                    <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-800 flex items-center justify-center text-white text-xl shadow-lg shadow-indigo-200">
                        <i className={`fa-solid ${dailyTransmission.icon}`}></i>
                    </div>
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-[0.2em]">{dailyTransmission.title}</span>
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span>
                        </div>
                        <p className="text-sm md:text-base text-slate-700 font-medium leading-relaxed">
                            {dailyTransmission.content}
                        </p>
                    </div>
                    <button 
                        onClick={dismissTransmission}
                        className="w-10 h-10 rounded-full flex items-center justify-center text-slate-300 hover:text-slate-500 hover:bg-slate-50 transition-all"
                        title="Dismiss Transmission"
                    >
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>
            </div>
        )}

        {/* --- WELCOME HEADER --- */}
        <div className="relative rounded-[2.5rem] overflow-hidden bg-[#0f172a] text-white p-8 md:p-12 mb-10 shadow-2xl">
            {/* Background FX */}
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-30"></div>
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-500/30 rounded-full blur-[100px]"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-[80px]"></div>

            <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
                {/* Avatar Ring */}
                <div className="relative group">
                    <div className="w-28 h-28 rounded-full p-[3px] bg-gradient-to-tr from-amber-400 via-indigo-500 to-cyan-500 shadow-lg shadow-indigo-500/20 group-hover:shadow-indigo-500/40 transition-shadow">
                        <img src={user.avatar} className="w-full h-full rounded-full object-cover border-4 border-[#0f172a]" alt="User" />
                    </div>
                    <div className="absolute bottom-1 right-1 bg-[#0f172a] text-white text-[10px] font-bold px-3 py-1 rounded-full border border-slate-700 flex items-center gap-1 shadow-sm">
                        <i className="fa-solid fa-crown text-amber-400"></i> Lvl {user.level}
                    </div>
                </div>

                {/* Text & Stats */}
                <div className="text-center md:text-left flex-1 w-full">
                    {/* Activity Ticker */}
                    <div className="hidden md:flex items-center gap-3 bg-white/5 border border-white/10 rounded-full px-4 py-1.5 w-fit mb-4">
                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                        <span className="text-[10px] font-mono text-indigo-200 tracking-wide animate-in fade-in duration-500 key={tickerIndex}">{tickers[tickerIndex]}</span>
                    </div>

                    <h1 className="text-3xl md:text-5xl font-serif font-bold mb-3 tracking-tight">
                        {isBirthday ? `Happy Birthday, ${user.name}!` : `${timeGreeting}, ${user.name}.`}
                    </h1>
                    <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 md:gap-8 text-sm text-slate-400 font-medium">
                        <span className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">
                            <i className="fa-solid fa-fire text-amber-500"></i> {user.streak} Day Streak
                        </span>
                        <span className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5">
                            <i className="fa-solid fa-scroll text-cyan-400"></i> {books.length} Chronicles
                        </span>
                    </div>
                </div>

                {/* XP Bar */}
                <div className="w-full md:w-64 bg-white/5 p-4 rounded-2xl border border-white/10 backdrop-blur-sm">
                    <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-2">
                        <span>Progress</span>
                        <span>{currentLevelProgress}%</span>
                    </div>
                    <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div 
                            className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.5)]" 
                            style={{width: `${currentLevelProgress}%`}}
                        ></div>
                    </div>
                    <div className="mt-2 text-[10px] text-slate-500 text-center">
                        {nextLevelXP - currentLevelProgress} XP to Level {user.level + 1}
                    </div>
                </div>
            </div>
        </div>

        {/* --- ACTION GRID --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            {/* Daily Muse */}
            <div 
                onClick={() => onStartMuse(dailyMuse)}
                className="group bg-white rounded-[2rem] p-6 border border-slate-100 shadow-xl shadow-slate-200/50 hover:shadow-2xl hover:scale-[1.02] transition-all cursor-pointer relative overflow-hidden flex flex-col"
            >
                <div className="absolute top-0 right-0 p-6 opacity-[0.03] text-9xl font-serif select-none transform translate-x-4 -translate-y-4">"</div>
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-sm">
                            <i className="fa-solid fa-lightbulb"></i>
                        </div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Daily Muse</span>
                    </div>
                    <button onClick={refreshMuse} className="w-6 h-6 flex items-center justify-center rounded-full text-slate-300 hover:bg-slate-100 hover:text-slate-500 transition-colors" title="Reroll Muse">
                        <i className="fa-solid fa-rotate"></i>
                    </button>
                </div>
                <p className="font-serif text-lg text-slate-700 italic leading-relaxed mb-6 relative z-10 animate-in fade-in duration-300">
                    "{dailyMuse}"
                </p>
                <div className="mt-auto flex items-center justify-between border-t border-slate-50 pt-4">
                    <span className="text-xs font-bold text-slate-500 group-hover:text-amber-600 transition-colors">Start Draft</span>
                    <i className="fa-solid fa-pen-nib text-slate-300 group-hover:text-amber-500 transition-colors"></i>
                </div>
            </div>

            {/* Clubs (Featured) */}
            <div 
                onClick={() => onNavigate(AppSection.CLUBS)}
                className="group bg-[#0f172a] rounded-[2rem] p-6 shadow-xl hover:shadow-2xl hover:scale-[1.02] transition-all cursor-pointer relative overflow-hidden flex flex-col text-white"
            >
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>
                <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-pink-500/20 rounded-full blur-[50px] group-hover:bg-pink-500/30 transition-colors"></div>
                
                <div className="flex items-center gap-2 mb-4 relative z-10">
                    <div className="w-8 h-8 rounded-full bg-pink-500/20 text-pink-400 border border-pink-500/30 flex items-center justify-center text-sm">
                        <i className="fa-solid fa-users"></i>
                    </div>
                    <span className="text-xs font-bold text-pink-200/50 uppercase tracking-widest">Social Hub</span>
                </div>
                
                <h3 className="text-2xl font-serif font-bold mb-1 relative z-10">Book Clubs</h3>
                <p className="text-slate-400 text-sm mb-6 relative z-10">Join VR meetups, sync reading progress, and discuss with AI moderators.</p>
                
                <div className="mt-auto relative z-10">
                    <button className="w-full py-2 bg-pink-600/20 hover:bg-pink-600/40 border border-pink-500/50 rounded-xl text-xs font-bold uppercase tracking-wider text-pink-300 transition-colors">
                        Enter Lounge
                    </button>
                </div>
            </div>

            {/* Holodeck */}
            <div 
                onClick={() => onNavigate(AppSection.HOLODECK)}
                className="group bg-indigo-600 rounded-[2rem] p-6 shadow-xl shadow-indigo-200 hover:shadow-2xl hover:scale-[1.02] transition-all cursor-pointer relative overflow-hidden flex flex-col text-white"
            >
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
                <div className="absolute -top-10 -left-10 w-40 h-40 bg-white/20 rounded-full blur-[50px]"></div>

                <div className="flex items-center gap-2 mb-4 relative z-10">
                    <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm">
                        <i className="fa-solid fa-vr-cardboard"></i>
                    </div>
                    <span className="text-xs font-bold text-indigo-200 uppercase tracking-widest">Simulation</span>
                </div>
                
                <h3 className="text-2xl font-serif font-bold mb-1 relative z-10">The Holodeck</h3>
                <p className="text-indigo-100 text-sm mb-6 relative z-10">Interact with your characters in real-time VR.</p>
                
                <div className="mt-auto relative z-10">
                    <button className="w-full py-2 bg-white/20 hover:bg-white/30 border border-white/30 rounded-xl text-xs font-bold uppercase tracking-wider text-white transition-colors">
                        Enter Simulation
                    </button>
                </div>
            </div>
        </div>

        {/* --- MAIN CONTENT SPLIT --- */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Recent Chronicles (8 cols) */}
            <div className="lg:col-span-8 space-y-6">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                        <i className="fa-solid fa-clock-rotate-left text-slate-400"></i> Recent Chronicles
                    </h2>
                    <button 
                        onClick={() => onNavigate(AppSection.DISCOVER)} 
                        className="text-xs font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors flex items-center gap-1"
                    >
                        View Library <i className="fa-solid fa-arrow-right"></i>
                    </button>
                </div>

                {books.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                        {books.slice(0, 3).map(book => (
                             <div 
                                key={book.id} 
                                onClick={() => onOpenBook(book.id)} 
                                className="group bg-white p-4 rounded-3xl border border-slate-100 flex gap-6 hover:shadow-xl hover:shadow-indigo-100/50 transition-all cursor-pointer relative overflow-hidden"
                             >
                                <div className="w-28 h-36 bg-slate-100 rounded-2xl flex-shrink-0 overflow-hidden shadow-md relative">
                                    {book.coverImage ? (
                                        <img src={book.coverImage} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={book.title} />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                                            <i className="fa-solid fa-book-open text-2xl"></i>
                                        </div>
                                    )}
                                </div>
                                <div className="flex flex-col justify-center py-2 pr-4 flex-1">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-2 py-1 rounded-md uppercase tracking-wider">{book.genre}</span>
                                        <span className="text-[10px] font-bold text-slate-400">{new Date(book.creationDate).toLocaleDateString()}</span>
                                    </div>
                                    <h3 className="text-xl font-bold text-slate-800 leading-tight mb-2 font-serif group-hover:text-indigo-700 transition-colors">{book.title}</h3>
                                    <p className="text-sm text-slate-500 line-clamp-2 mb-4">{book.summary}</p>
                                    
                                    <div className="flex items-center gap-4 mt-auto">
                                        <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                            <div className="h-full bg-indigo-500 w-[10%] rounded-full"></div>
                                        </div>
                                        <span className="text-[10px] font-bold text-indigo-600 group-hover:underline">Continue Reading <i className="fa-solid fa-arrow-right ml-1"></i></span>
                                    </div>
                                </div>
                             </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] p-12 text-center">
                        <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm text-slate-300">
                            <i className="fa-solid fa-feather text-2xl"></i>
                        </div>
                        <h3 className="text-slate-700 font-bold text-lg mb-1">Your chronicle is empty</h3>
                        <p className="text-slate-400 text-sm mb-6">The universe is waiting for your first story.</p>
                        <button onClick={() => onNavigate(AppSection.CREATION)} className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all">
                            Forge a Story
                        </button>
                    </div>
                )}
            </div>

            {/* Mission Log (4 cols) */}
            <div className="lg:col-span-4 space-y-6">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <i className="fa-solid fa-clipboard-check text-slate-400"></i> Mission Log
                </h2>

                <div className="bg-white rounded-[2rem] shadow-lg shadow-slate-200/50 border border-slate-100 overflow-hidden">
                    <div className="p-6 pb-0">
                         <div className="flex items-center justify-between mb-4">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Active Bounties</span>
                            <span className="text-[10px] font-bold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">3 Active</span>
                        </div>
                    </div>
                    
                    <div className="divide-y divide-slate-50">
                         {quests.map(quest => (
                           <div 
                             key={quest.id}
                             onClick={() => handleQuestClick(quest)}
                             className={`p-6 transition-colors cursor-pointer group ${
                               quest.isCompleted ? 'bg-slate-50 opacity-60' : 'hover:bg-slate-50'
                             }`}
                           >
                             <div className="flex items-start gap-3">
                                <div className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                                    quest.isCompleted ? 'bg-green-500 border-green-500 text-white' : 'border-slate-300 group-hover:border-indigo-400'
                                }`}>
                                    {quest.isCompleted && <i className="fa-solid fa-check text-[10px]"></i>}
                                </div>
                                <div className="flex-1">
                                    <h4 className={`text-sm font-bold mb-1 ${quest.isCompleted ? 'text-slate-500 line-through' : 'text-slate-800 group-hover:text-indigo-600'}`}>
                                        {quest.title}
                                        {!quest.isCompleted && <i className="fa-solid fa-arrow-right text-[10px] ml-2 opacity-0 group-hover:opacity-100 transition-opacity"></i>}
                                    </h4>
                                    <p className="text-xs text-slate-400 mb-2">{quest.description}</p>
                                    <div className="flex justify-between items-center">
                                        <span className={`text-[10px] font-bold px-2 py-1 rounded-md inline-block ${
                                            quest.isCompleted ? 'bg-slate-200 text-slate-500' : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
                                        }`}>
                                            +{quest.xpReward} XP
                                        </span>
                                        {!quest.isCompleted && (
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); onCompleteQuest(quest.id); }}
                                                className="text-[10px] font-bold text-slate-400 hover:text-green-600 px-2 py-1 hover:bg-green-50 rounded"
                                            >
                                                Mark Done
                                            </button>
                                        )}
                                    </div>
                                </div>
                             </div>
                           </div>
                         ))}
                    </div>
                    
                    <div className="p-4 bg-slate-50 text-center border-t border-slate-100">
                        <button className="text-xs font-bold text-slate-500 hover:text-slate-800">View All Achievements</button>
                    </div>
                </div>
            </div>

        </div>

    </div>
  );
};

export default Home;
