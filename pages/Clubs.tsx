
import React, { useState, useEffect, useRef } from 'react';
import { Club, ClubMessage, UserProfile } from '../types';
import { generateClubDiscussionTopic, checkSpoiler } from '../geminiService';

interface ClubsProps {
  user: UserProfile;
  onOpenBook?: (bookId: string) => void;
}

const Clubs: React.FC<ClubsProps> = ({ user, onOpenBook }) => {
  const [activeClub, setActiveClub] = useState<Club | null>(null);
  const [messages, setMessages] = useState<ClubMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [aiModSuggestion, setAiModSuggestion] = useState<string | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  // Mock Clubs Data (synced with Discover libraryData IDs)
  const availableClubs: Club[] = [
    { id: 'c1', name: 'The Nebula Readers', bookId: 'lib-0', bookTitle: 'The War of the Worlds', bookCover: 'https://images.unsplash.com/photo-1635334751988-14283b708b77?q=80&w=200', memberCount: 1240, currentChapter: 4, nextSession: '2024-05-20T18:00:00Z', type: 'VR', tags: ['Sci-Fi', 'VR Meetup'] },
    { id: 'c2', name: 'Gothic Whispers', bookId: 'lib-4', bookTitle: 'Dracula', bookCover: 'https://images.unsplash.com/photo-1629146522530-5b583f73315e?q=80&w=200', memberCount: 856, currentChapter: 12, nextSession: '2024-05-22T20:00:00Z', type: 'AR', tags: ['Horror', 'Live Reading'] },
    { id: 'c3', name: 'Austen\'s Circle', bookId: 'lib-12', bookTitle: 'Pride and Prejudice', bookCover: 'https://images.unsplash.com/photo-1516575150278-77136aed6920?q=80&w=200', memberCount: 3402, currentChapter: 25, nextSession: '2024-05-25T15:00:00Z', type: 'Text', tags: ['Romance', 'Debate'] },
  ];

  // Load History when club is active
  useEffect(() => {
    if (activeClub) {
        const savedMessages = localStorage.getItem(`storyverse_club_chat_${activeClub.id}`);
        if (savedMessages) {
            setMessages(JSON.parse(savedMessages));
        } else {
            // Default welcome msg
            setMessages([
                { id: 'm1', user: 'System', avatar: '', text: `Welcome to ${activeClub.name}! The AI Moderator is active.`, timestamp: new Date().toISOString(), isAI: true }
            ]);
        }
        
        // Trigger AI Mod
        handleAiModAction(activeClub);
    }
  }, [activeClub]);

  // Persist messages
  useEffect(() => {
    if (activeClub && messages.length > 0) {
        localStorage.setItem(`storyverse_club_chat_${activeClub.id}`, JSON.stringify(messages));
    }
    if(scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, activeClub]);

  const handleAiModAction = async (club: Club) => {
      try {
          const topic = await generateClubDiscussionTopic(club.bookTitle, club.currentChapter, "General excitement.");
          setAiModSuggestion(topic);
      } catch (e) { console.error(e); }
  };

  const handleSendMessage = async () => {
      if (!inputMessage.trim() || !activeClub) return;
      
      const newMsg: ClubMessage = {
          id: Date.now().toString(),
          user: user.name,
          avatar: user.avatar,
          text: inputMessage,
          timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, newMsg]);
      setInputMessage('');
      setIsTyping(true);

      // Check Spoiler
      try {
          const isSpoiler = await checkSpoiler(newMsg.text, activeClub.currentChapter, activeClub.bookTitle);
          if (isSpoiler) {
              setMessages(prev => prev.map(m => m.id === newMsg.id ? { ...m, isSpoiler: true } : m));
          }
      } catch(e) {}
      
      setIsTyping(false);
  };

  const joinSession = () => {
      alert("Launching AR/VR Session... (Mock)");
  };

  const renderClubList = () => (
      <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
              <i className="fa-solid fa-compass text-pink-500"></i> Discover Clubs
          </h2>
          {availableClubs.map(club => (
              <div 
                key={club.id}
                onClick={() => setActiveClub(club)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex gap-4 ${
                    activeClub?.id === club.id 
                    ? 'bg-white border-pink-500 shadow-lg shadow-pink-100 ring-1 ring-pink-500' 
                    : 'bg-white border-slate-100 hover:border-pink-200 hover:bg-pink-50/30'
                }`}
              >
                  <div className="w-16 h-20 rounded-lg overflow-hidden shadow-sm shrink-0">
                      <img src={club.bookCover} className="w-full h-full object-cover" alt="Book" />
                  </div>
                  <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                          <h3 className="font-bold text-slate-800 truncate">{club.name}</h3>
                          {club.type === 'VR' && <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded-full">VR</span>}
                          {club.type === 'AR' && <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-full">AR</span>}
                      </div>
                      <p className="text-xs text-slate-500 mb-2">Reading: {club.bookTitle}</p>
                      <div className="flex items-center gap-3 text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                          <span><i className="fa-solid fa-users"></i> {club.memberCount}</span>
                          <span><i className="fa-solid fa-bookmark"></i> Ch {club.currentChapter}</span>
                      </div>
                  </div>
              </div>
          ))}
      </div>
  );

  const renderActiveClub = () => {
      if (!activeClub) return null;
      
      // Calculate sync progress
      const userChapter = 3; // Mock
      const groupChapter = activeClub.currentChapter;
      const progressDiff = userChapter - groupChapter;
      
      return (
          <div className="h-full flex flex-col md:flex-row gap-6">
              {/* Chat Area */}
              <div className="flex-1 bg-white rounded-[2rem] border border-slate-200 shadow-xl overflow-hidden flex flex-col">
                  {/* Header */}
                  <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                      <div className="flex items-center gap-3">
                          <div 
                            className="w-10 h-12 rounded bg-slate-200 overflow-hidden cursor-pointer hover:ring-2 ring-pink-400 transition-all"
                            onClick={() => onOpenBook && onOpenBook(activeClub.bookId)}
                            title="Read Book"
                          >
                            <img src={activeClub.bookCover} className="w-full h-full object-cover" alt="Cover" />
                          </div>
                          <div>
                            <h2 className="font-bold text-slate-800 leading-tight">{activeClub.name}</h2>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                <span className="text-xs text-slate-400">24 Online</span>
                            </div>
                          </div>
                      </div>
                      <div className="flex gap-2">
                          <button 
                            onClick={() => onOpenBook && onOpenBook(activeClub.bookId)}
                            className="px-3 py-1.5 bg-white text-slate-600 border border-slate-200 rounded-lg text-xs font-bold hover:bg-slate-50"
                          >
                             <i className="fa-solid fa-book-open mr-2"></i> Read Book
                          </button>
                          <button onClick={joinSession} className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-colors">
                            <i className="fa-solid fa-headset mr-2"></i> Join VR
                          </button>
                      </div>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[#f8fafc]" ref={scrollRef}>
                      {/* AI Mod Suggestion */}
                      {aiModSuggestion && (
                          <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-xl mb-6 relative overflow-hidden animate-in fade-in slide-in-from-top-4">
                              <div className="absolute top-0 left-0 w-1 h-full bg-indigo-400"></div>
                              <div className="flex gap-3">
                                  <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                                      <i className="fa-solid fa-robot"></i>
                                  </div>
                                  <div>
                                      <h4 className="text-xs font-bold text-indigo-800 uppercase mb-1">AI Moderator Suggestion</h4>
                                      <p className="text-sm text-indigo-900 font-medium italic">"{aiModSuggestion}"</p>
                                  </div>
                              </div>
                          </div>
                      )}

                      {messages.map((msg) => (
                          <div key={msg.id} className={`flex gap-3 ${msg.user === user.name ? 'flex-row-reverse' : ''}`}>
                              {msg.user !== 'System' && (
                                  <img src={msg.avatar} className="w-8 h-8 rounded-full bg-slate-200" alt={msg.user} />
                              )}
                              <div className={`max-w-[80%] ${msg.user === 'System' ? 'w-full flex justify-center' : ''}`}>
                                  {msg.user === 'System' ? (
                                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100 px-3 py-1 rounded-full">{msg.text}</span>
                                  ) : (
                                      <div className={`p-3 rounded-2xl text-sm ${
                                          msg.user === user.name 
                                          ? 'bg-pink-500 text-white rounded-tr-none shadow-md shadow-pink-100' 
                                          : 'bg-white border border-slate-100 text-slate-700 rounded-tl-none shadow-sm'
                                      }`}>
                                          <div className="flex justify-between items-baseline mb-1 gap-4">
                                              <span className={`text-[10px] font-bold ${msg.user === user.name ? 'text-pink-100' : 'text-slate-400'}`}>{msg.user}</span>
                                              <span className={`text-[9px] ${msg.user === user.name ? 'text-pink-200' : 'text-slate-300'}`}>{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                          </div>
                                          {msg.isSpoiler ? (
                                              <div className="group cursor-pointer">
                                                  <p className="blur-sm group-hover:blur-none transition-all duration-300 select-none">{msg.text}</p>
                                                  <span className="text-[9px] font-bold text-red-300 uppercase block mt-1 group-hover:hidden"><i className="fa-solid fa-triangle-exclamation"></i> Potential Spoiler</span>
                                              </div>
                                          ) : (
                                              <p>{msg.text}</p>
                                          )}
                                      </div>
                                  )}
                              </div>
                          </div>
                      ))}
                  </div>

                  {/* Input */}
                  <div className="p-4 bg-white border-t border-slate-100">
                      <div className="relative">
                          <input 
                              value={inputMessage}
                              onChange={(e) => setInputMessage(e.target.value)}
                              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                              placeholder="Share your thoughts..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-full py-3 pl-5 pr-12 focus:outline-none focus:ring-2 focus:ring-pink-500 transition-all"
                          />
                          <button 
                            onClick={handleSendMessage}
                            disabled={!inputMessage.trim()}
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-pink-500 rounded-full text-white flex items-center justify-center hover:bg-pink-600 disabled:opacity-50 transition-colors"
                          >
                              <i className="fa-solid fa-paper-plane text-xs"></i>
                          </button>
                      </div>
                  </div>
              </div>

              {/* Sidebar: Stats & Events */}
              <div className="w-full md:w-80 flex flex-col gap-6">
                  {/* Sync Station */}
                  <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-lg">
                      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Sync Station</h3>
                      <div className="flex items-center gap-4 mb-4">
                          <div className="relative w-16 h-16">
                              <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                                  <path className="text-slate-100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3" />
                                  <path className="text-pink-500 drop-shadow-md" strokeDasharray="75, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3" />
                              </svg>
                              <div className="absolute inset-0 flex items-center justify-center font-bold text-slate-800">75%</div>
                          </div>
                          <div>
                              <p className="text-xs font-bold text-slate-800">You are on Ch {userChapter}</p>
                              <p className="text-xs text-slate-500">Group is on Ch {groupChapter}</p>
                              {progressDiff < 0 && <span className="text-[10px] font-bold text-red-500">You are behind!</span>}
                              {progressDiff > 0 && <span className="text-[10px] font-bold text-green-500">You are ahead!</span>}
                          </div>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                           <p className="text-[10px] text-slate-500 leading-tight">
                               <i className="fa-solid fa-circle-info mr-1 text-slate-400"></i>
                               Spoilers from Chapter {userChapter + 1} onward will be automatically blurred.
                           </p>
                      </div>
                  </div>

                  {/* Author Q&A */}
                  <div className="bg-gradient-to-br from-indigo-600 to-purple-600 p-6 rounded-[2rem] shadow-lg text-white relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
                      <div className="relative z-10">
                          <span className="bg-white/20 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider mb-2 inline-block">Upcoming Event</span>
                          <h3 className="font-serif font-bold text-xl mb-1">Q&A with H.G. Wells (AI)</h3>
                          <p className="text-indigo-200 text-xs mb-4">May 25th • 2:00 PM EST</p>
                          <button className="w-full py-2 bg-white text-indigo-700 rounded-xl text-xs font-bold uppercase tracking-wider shadow-md hover:bg-indigo-50 transition-colors">
                              RSVP Now
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      );
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pt-20 font-sans">
        <div className="max-w-7xl mx-auto px-6 h-[calc(100vh-140px)]">
            {activeClub ? (
                 <div className="h-full flex flex-col">
                     <button onClick={() => setActiveClub(null)} className="mb-4 text-sm font-bold text-slate-500 hover:text-slate-800 self-start flex items-center gap-2">
                         <i className="fa-solid fa-arrow-left"></i> Back to Clubs
                     </button>
                     <div className="flex-1 min-h-0">
                        {renderActiveClub()}
                     </div>
                 </div>
            ) : (
                <div className="h-full">
                     <div className="mb-8">
                         <h1 className="text-4xl font-serif font-bold text-slate-800">Social Hub</h1>
                         <p className="text-slate-500">Join a reading circle, sync your journey, and discuss in AR/VR.</p>
                     </div>
                     <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                         <div className="lg:col-span-2">{renderClubList()}</div>
                         <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-xl h-fit">
                             <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">My Schedule</h3>
                             <div className="space-y-4">
                                 <div className="flex gap-4 items-start">
                                     <div className="flex flex-col items-center bg-pink-50 px-3 py-2 rounded-xl text-pink-700 border border-pink-100">
                                         <span className="text-xs font-bold uppercase">May</span>
                                         <span className="text-lg font-bold">20</span>
                                     </div>
                                     <div>
                                         <h4 className="font-bold text-slate-800 text-sm">The Nebula Readers</h4>
                                         <p className="text-xs text-slate-500">VR Discussion: Ch 4-6</p>
                                         <span className="text-[10px] font-bold text-indigo-500 mt-1 block">18:00 UTC</span>
                                     </div>
                                 </div>
                                 <div className="w-full h-px bg-slate-100"></div>
                                 <div className="text-center py-4">
                                     <p className="text-xs text-slate-400">No other upcoming events.</p>
                                 </div>
                             </div>
                         </div>
                     </div>
                </div>
            )}
        </div>
    </div>
  );
};

export default Clubs;
