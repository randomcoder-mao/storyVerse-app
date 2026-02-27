
import React, { useState } from 'react';
import { UserProfile, Book, AppSection, Character } from '../types';
import { generateCharacterAvatar } from '../geminiService';

interface ProfileProps {
  user: UserProfile;
  books: Book[];
  characters?: Character[];
  onNavigate: (section: AppSection) => void;
  onUpdateUser: (updatedUser: UserProfile) => void;
  onUpdateBook: (updatedBook: Book) => void;
  onAddCharacter?: (character: Character) => void;
  onOpenBook?: (bookId: string) => void;
}

const Profile: React.FC<ProfileProps> = ({ user, books, characters = [], onNavigate, onUpdateUser, onUpdateBook, onAddCharacter, onOpenBook }) => {
  const [activeTab, setActiveTab] = useState<'chronicle' | 'cast'>('chronicle');
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [editName, setEditName] = useState(user.name);
  const [editBirthday, setEditBirthday] = useState(user.birthday || '');

  // Character Creation/Editing State
  const [isCreatingChar, setIsCreatingChar] = useState(false);
  const [editingCharId, setEditingCharId] = useState<string | null>(null);
  const [charName, setCharName] = useState('');
  const [charRole, setCharRole] = useState('Protagonist');
  const [charDesc, setCharDesc] = useState('');
  const [currentTrait, setCurrentTrait] = useState('');
  const [charTraits, setCharTraits] = useState<string[]>([]);
  const [isGeneratingAvatar, setIsGeneratingAvatar] = useState(false);
  const [generatedAvatar, setGeneratedAvatar] = useState<string | null>(null);

  const totalXP = user.readingXP + user.creationXP;
  const progress = (totalXP % 100);

  const handleSaveUser = () => {
    onUpdateUser({ ...user, name: editName, birthday: editBirthday });
    setIsEditingUser(false);
  };

  const handleEditCharacter = (char: Character) => {
    setEditingCharId(char.id);
    setCharName(char.name);
    setCharRole(char.role);
    setCharDesc(char.description);
    setCharTraits(char.traits);
    setGeneratedAvatar(char.avatar || null);
    setIsCreatingChar(true);
  };

  const addTrait = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ((e.type === 'click' || (e as React.KeyboardEvent).key === 'Enter') && currentTrait.trim()) {
      if (charTraits.length < 5) {
        setCharTraits([...charTraits, currentTrait.trim()]);
        setCurrentTrait('');
      }
    }
  };

  const removeTrait = (index: number) => {
    setCharTraits(charTraits.filter((_, i) => i !== index));
  };

  const handleGenerateAvatar = async () => {
    if (!charName || !charDesc) return;
    setIsGeneratingAvatar(true);
    try {
        const avatar = await generateCharacterAvatar(charName, charDesc, charTraits);
        if (avatar) setGeneratedAvatar(avatar);
    } catch (e) {
        console.error("Failed to generate avatar", e);
    } finally {
        setIsGeneratingAvatar(false);
    }
  };

  const saveCharacter = () => {
    if (!charName || !onAddCharacter) return;
    const idToUse = editingCharId || Date.now().toString();
    const newChar: Character = {
        id: idToUse,
        name: charName,
        role: charRole,
        description: charDesc,
        traits: charTraits,
        avatar: generatedAvatar || undefined
    };
    onAddCharacter(newChar);
    setIsCreatingChar(false);
    resetCharForm();
  };

  const resetCharForm = () => {
    setEditingCharId(null);
    setCharName('');
    setCharRole('Protagonist');
    setCharDesc('');
    setCharTraits([]);
    setGeneratedAvatar(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 pb-24 md:pt-24 min-h-screen font-sans">
      {/* Profile Header Hero */}
      <section className="relative mb-12">
        <div className="h-48 md:h-64 rounded-[3rem] overflow-hidden relative shadow-2xl bg-gradient-to-r from-indigo-900 via-purple-900 to-slate-900">
          <div className="absolute inset-0 opacity-30 stars"></div>
          <div className="absolute -bottom-24 -left-24 w-64 h-64 rounded-full blur-3xl bg-cyan-500/20"></div>
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl"></div>
        </div>
        
        <div className="flex flex-col md:flex-row items-center gap-8 px-8 -mt-20 relative z-10">
          <div className="relative group">
            <div className="w-40 h-40 rounded-full border-8 border-white shadow-2xl p-1 bg-white overflow-hidden transition-transform hover:scale-105">
              <img src={user.avatar} className="w-full h-full rounded-full object-cover" alt="Avatar" />
            </div>
            <div className="absolute bottom-2 right-2 w-10 h-10 rounded-full border-4 border-white flex items-center justify-center text-white shadow-lg bg-indigo-600">
              <i className="fa-solid fa-feather-pointed text-xs"></i>
            </div>
          </div>
          
          <div className="text-center md:text-left pt-4 md:pt-20 flex-1">
            {isEditingUser ? (
              <div className="space-y-3">
                <input 
                  type="text" 
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="text-3xl font-serif font-bold text-slate-800 bg-white border-b-2 border-indigo-500 focus:outline-none px-2 w-full max-w-md"
                />
              </div>
            ) : (
              <>
                <div className="flex items-center justify-center md:justify-start gap-3">
                  <h1 className="text-4xl font-serif font-bold text-slate-800">{user.name}</h1>
                  <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border bg-indigo-100 text-indigo-600 border-indigo-200">
                    Lvl {user.level} Voyager
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="md:ml-auto pt-4 md:pt-20">
             <button 
               onClick={() => setIsEditingUser(!isEditingUser)}
               className="px-6 py-2 bg-white border border-slate-200 rounded-xl font-bold text-sm shadow-sm hover:bg-slate-50 transition-all"
             >
                {isEditingUser ? 'Discard' : 'Edit Persona'}
             </button>
             {isEditingUser && (
                 <button onClick={handleSaveUser} className="ml-2 px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold text-sm">Save</button>
             )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Stats */}
        <div className="space-y-8">
          <div className="glass p-8 rounded-[2.5rem] border border-white/40 shadow-xl shadow-indigo-50/50">
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6 flex items-center gap-2">
              <i className="fa-solid fa-chart-line text-indigo-500"></i>
              Neural Progress
            </h3>
            <div className="space-y-4">
                <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <span className="text-xs font-bold text-slate-500">Level {user.level}</span>
                    <span className="text-xs font-bold text-indigo-600">{progress}%</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-600 transition-all duration-1000" style={{ width: `${progress}%` }}></div>
                </div>
            </div>
          </div>
        </div>

        {/* Right Column: Library & Cast */}
        <div className="lg:col-span-2">
          <section className="glass p-8 rounded-[2.5rem] border border-white/40 shadow-xl min-h-[500px]">
            {!isCreatingChar ? (
                <>
                    <div className="flex gap-4 mb-8">
                        <button onClick={() => setActiveTab('chronicle')} className={`pb-2 px-1 text-sm font-bold uppercase tracking-widest transition-all ${activeTab === 'chronicle' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400'}`}>Chronicle</button>
                        <button onClick={() => setActiveTab('cast')} className={`pb-2 px-1 text-sm font-bold uppercase tracking-widest transition-all ${activeTab === 'cast' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-400'}`}>Character Vault</button>
                    </div>

                    {activeTab === 'chronicle' ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {books.map(book => (
                                <div key={book.id} onClick={() => onOpenBook?.(book.id)} className="p-4 bg-white rounded-2xl border border-slate-100 flex gap-4 cursor-pointer hover:shadow-lg transition-all">
                                    <div className="w-16 h-20 bg-indigo-50 rounded flex-shrink-0">
                                        {book.coverImage && <img src={book.coverImage} className="w-full h-full object-cover rounded" alt="Cover" />}
                                    </div>
                                    <div className="flex-1">
                                        <h4 className="font-bold text-slate-800 text-sm">{book.title}</h4>
                                        <span className="text-[10px] text-slate-400">{book.genre}</span>
                                    </div>
                                </div>
                            ))}
                            <button onClick={() => onNavigate(AppSection.CREATION)} className="p-4 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:bg-slate-50">
                                <i className="fa-solid fa-plus mb-1"></i>
                                <span className="text-xs font-bold">Forge New Story</span>
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {characters.map(char => (
                                <div key={char.id} onClick={() => handleEditCharacter(char)} className="group bg-white p-3 rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition-all relative overflow-hidden cursor-pointer">
                                    <div className="aspect-square rounded-xl bg-slate-100 mb-2 overflow-hidden">
                                        {char.avatar ? <img src={char.avatar} className="w-full h-full object-cover" alt={char.name} /> : <div className="w-full h-full flex items-center justify-center text-slate-300"><i className="fa-solid fa-user text-2xl"></i></div>}
                                    </div>
                                    <h4 className="font-bold text-slate-800 text-sm truncate">{char.name}</h4>
                                    <span className="text-[9px] font-bold text-indigo-400 uppercase">{char.role}</span>
                                </div>
                            ))}
                            <button onClick={() => { resetCharForm(); setIsCreatingChar(true); }} className="aspect-square border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-400 hover:bg-slate-50">
                                <i className="fa-solid fa-plus text-xl mb-1"></i>
                                <span className="text-xs font-bold">New Persona</span>
                            </button>
                        </div>
                    )}
                </>
            ) : (
                <div className="animate-in slide-in-from-right-4 duration-300">
                    <div className="flex items-center justify-between mb-8">
                        <h3 className="text-xl font-serif font-bold text-slate-800 flex items-center gap-3">
                            <i className="fa-solid fa-mask text-indigo-500"></i>
                            {editingCharId ? 'Modify Character' : 'Forge New Persona'}
                        </h3>
                        <button onClick={() => setIsCreatingChar(false)} className="text-slate-400 hover:text-slate-600"><i className="fa-solid fa-xmark text-xl"></i></button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Identity Name</label>
                                <input value={charName} onChange={(e) => setCharName(e.target.value)} placeholder="e.g., Lyra" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Role Description</label>
                                <textarea value={charDesc} onChange={(e) => setCharDesc(e.target.value)} placeholder="Describe their role and visual vibe..." className="w-full h-24 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none" />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 ml-1">Core Traits</label>
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {charTraits.map((t, i) => (
                                        <span key={i} className="px-2 py-1 bg-indigo-50 text-indigo-600 rounded-lg text-[10px] font-bold flex items-center gap-1">
                                            {t} <button onClick={() => removeTrait(i)}><i className="fa-solid fa-xmark"></i></button>
                                        </span>
                                    ))}
                                </div>
                                <input value={currentTrait} onChange={(e) => setCurrentTrait(e.target.value)} onKeyDown={addTrait} placeholder="Type trait & enter (e.g., Brave)" disabled={charTraits.length >= 5} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
                            </div>
                        </div>

                        <div className="flex flex-col items-center">
                            <div className="w-full aspect-square bg-slate-100 rounded-2xl border-2 border-dashed border-slate-200 mb-6 overflow-hidden relative group">
                                {generatedAvatar ? (
                                    <img src={generatedAvatar} className="w-full h-full object-cover transition-transform group-hover:scale-110" alt="Persona" />
                                ) : (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                                        <i className="fa-solid fa-user-astronaut text-4xl mb-2"></i>
                                        <span className="text-[10px] font-bold uppercase tracking-widest">No Visual Seed</span>
                                    </div>
                                )}
                                {isGeneratingAvatar && (
                                    <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center text-indigo-600">
                                        <i className="fa-solid fa-dna fa-spin text-3xl mb-2"></i>
                                        <span className="text-xs font-bold animate-pulse">Rendering Persona...</span>
                                    </div>
                                )}
                            </div>
                            
                            <button 
                                onClick={handleGenerateAvatar} 
                                disabled={!charName || !charDesc || isGeneratingAvatar} 
                                className="w-full py-4 bg-indigo-50 text-indigo-600 rounded-2xl font-bold text-sm hover:bg-indigo-100 disabled:opacity-50 mb-4 transition-all"
                            >
                                <i className="fa-solid fa-sparkles mr-2"></i> 
                                {generatedAvatar ? 'Regenerate Visual' : 'Forge AI Visual'}
                            </button>

                            <button 
                                onClick={saveCharacter} 
                                disabled={!charName || isGeneratingAvatar} 
                                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50"
                            >
                                <i className="fa-solid fa-check-double mr-2"></i> Save to Vault
                            </button>
                        </div>
                    </div>
                </div>
            )}
          </section>
        </div>
      </div>
      
      <style>{`
        .stars { background: transparent url('https://s3-us-west-2.amazonaws.com/s.cdpn.io/123163/stars.png') repeat top center; background-size: 400px; }
      `}</style>
    </div>
  );
};

export default Profile;
