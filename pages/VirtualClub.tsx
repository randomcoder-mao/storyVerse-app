
import React, { useState, useRef, useEffect } from 'react';
import { UserProfile, Character, Book } from '../types';
import { chatWithCharacter, generateAudio, generateSceneImage } from '../geminiService';

interface VirtualClubProps {
  books?: Book[];
  user?: UserProfile;
  characters?: Character[]; // Pass user's characters
}

// Audio helper
function decode(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

async function decodeAudioData(data: Uint8Array, ctx: AudioContext) {
    const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    const audioBuffer = await ctx.decodeAudioData(buffer);
    return audioBuffer;
}

const VirtualClub: React.FC<VirtualClubProps> = ({ books = [], user, characters = [] }) => {
  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [chatHistory, setChatHistory] = useState<{user: string, text: string, isAI?: boolean, image?: string}[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isListening, setIsListening] = useState(false);

  // Audio refs
  const audioContextRef = useRef<AudioContext | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // History Persistence Logic
  useEffect(() => {
    if (selectedChar) {
        const savedHistory = localStorage.getItem(`storyverse_chat_${selectedChar.id}`);
        if (savedHistory) {
            setChatHistory(JSON.parse(savedHistory));
        } else {
            setChatHistory([]);
        }
    }
  }, [selectedChar]);

  useEffect(() => {
    if (selectedChar) {
        localStorage.setItem(`storyverse_chat_${selectedChar.id}`, JSON.stringify(chatHistory));
    }
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [chatHistory, selectedChar]);

  // Default characters if user has none
  const defaultCharacters: Character[] = [
      { 
        id: 'd1', name: 'Sherlock Holmes', role: 'Detective', description: 'Sharp, logical, impatient', traits: ['Deductive', 'Arrogant', 'Brilliant'], 
        avatar: 'https://images.unsplash.com/photo-1509909756405-be0199881695?q=80&w=200&auto=format&fit=crop' 
      },
      { 
        id: 'd2', name: 'Elizabeth Bennet', role: 'Protagonist', description: 'Witty, independent, observational', traits: ['Intelligent', 'Quick-witted', 'Stubborn'], 
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?q=80&w=200&auto=format&fit=crop' 
      },
      { 
        id: 'd3', name: 'Frankenstein\'s Monster', role: 'Outcast', description: 'Large, scarred, seeking meaning', traits: ['Philosophical', 'Lonely', 'Powerful'], 
        avatar: 'https://images.unsplash.com/photo-1542178243-bc20204b769f?q=80&w=200&auto=format&fit=crop' 
      },
      { 
        id: 'd4', name: 'Count Dracula', role: 'Antagonist', description: 'Pale, charismatic, ancient vampire', traits: ['Charming', 'Manipulative', 'Immortal'], 
        avatar: 'https://images.unsplash.com/photo-1629146522530-5b583f73315e?q=80&w=200&auto=format&fit=crop' 
      },
      { 
        id: 'd5', name: 'Alice', role: 'Explorer', description: 'Young, curious, lost in wonderland', traits: ['Curious', 'Imaginative', 'Confused'], 
        avatar: 'https://images.unsplash.com/photo-1550645612-83f5d594b671?q=80&w=200&auto=format&fit=crop' 
      },
      { 
        id: 'd6', name: 'Captain Nemo', role: 'Anti-hero', description: 'Bearded, intense captain of the Nautilus', traits: ['Genius', 'Vengeful', 'Isolationist'], 
        avatar: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=200&auto=format&fit=crop' 
      },
      { 
        id: 'd7', name: 'Gandalf', role: 'Mentor', description: 'Grey wizard with a staff and hat', traits: ['Wise', 'Powerful', 'Mysterious'], 
        avatar: 'https://images.unsplash.com/photo-1535581652167-3d6b9353a91b?q=80&w=200&auto=format&fit=crop' 
      },
      { 
        id: 'd8', name: 'Jay Gatsby', role: 'Tragic Hero', description: 'Handsome, wealthy, longing for the past', traits: ['Hopeful', 'Obsessive', 'Charismatic'], 
        avatar: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=200&auto=format&fit=crop' 
      }
  ];

  const displayCharacters = characters.length > 0 ? [...characters, ...defaultCharacters] : defaultCharacters;

  const handleSendMessage = async () => {
      if (!inputText.trim() || !selectedChar) return;

      const userMsg = inputText;
      setInputText('');
      setChatHistory(prev => [...prev, { user: 'You', text: userMsg }]);
      setIsTyping(true);

      try {
          // 1. Get Text Response
          const responseText = await chatWithCharacter(
              selectedChar.name,
              selectedChar.role,
              selectedChar.traits,
              chatHistory,
              userMsg
          );

          if (responseText) {
              setChatHistory(prev => [...prev, { user: selectedChar.name, text: responseText, isAI: true }]);
              // 2. Generate Audio
              playResponseAudio(responseText);
          }
      } catch (e) {
          console.error("Chat error", e);
      } finally {
          setIsTyping(false);
      }
  };

  const startVoiceInput = () => {
      if ('webkitSpeechRecognition' in window) {
          setIsListening(true);
          const recognition = new (window as any).webkitSpeechRecognition();
          recognition.continuous = false;
          recognition.lang = 'en-US';
          
          recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setInputText(transcript);
            setIsListening(false);
          };

          recognition.onerror = (event: any) => {
              console.error("Voice error", event.error);
              setIsListening(false);
          };

          recognition.onend = () => {
              setIsListening(false);
          };

          recognition.start();
      } else {
          alert("Voice input is not supported in this browser.");
      }
  };

  const handleResetChat = () => {
      if (!selectedChar) return;
      if (window.confirm("Are you sure you want to erase this conversation memory?")) {
          setChatHistory([]);
          localStorage.removeItem(`storyverse_chat_${selectedChar.id}`);
      }
  };

  const handleGenerateImage = async () => {
      if (!selectedChar || chatHistory.length === 0) return;
      
      const lastMessage = chatHistory[chatHistory.length - 1];
      const context = lastMessage.text;
      
      setIsGeneratingImage(true);
      try {
          const imageBase64 = await generateSceneImage(selectedChar.name, context);
          if (imageBase64) {
              setChatHistory(prev => [...prev, { 
                  user: 'System', 
                  text: 'Visualizing scene...', 
                  isAI: true,
                  image: imageBase64 
              }]);
          }
      } catch (e) {
          console.error("Image gen failed", e);
      } finally {
          setIsGeneratingImage(false);
      }
  };

  const playResponseAudio = async (text: string) => {
      try {
          setIsSpeaking(true);
          const base64Audio = await generateAudio(text, 'Kore'); 
          if (!base64Audio) {
              setIsSpeaking(false);
              return;
          }

          if (!audioContextRef.current) {
              audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
          }

          const ctx = audioContextRef.current;
          if (ctx.state === 'suspended') await ctx.resume();

          const audioBuffer = await decodeAudioData(decode(base64Audio), ctx);
          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(ctx.destination);
          source.onended = () => setIsSpeaking(false);
          source.start();

      } catch (e) {
          console.error("Audio playback error", e);
          setIsSpeaking(false);
      }
  };

  return (
    <div className="fixed inset-0 pt-16 pb-20 md:pb-0 bg-slate-900 overflow-hidden flex flex-col md:flex-row">
        {/* Background Effects */}
        <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[120px]"></div>
        </div>

        {/* Left Panel: Character Selection */}
        <div className="w-full md:w-80 bg-slate-800/50 backdrop-blur-xl border-r border-white/10 p-6 flex flex-col z-10">
            <h2 className="text-xl font-serif font-bold text-white mb-2 flex items-center gap-2">
                <i className="fa-solid fa-vr-cardboard text-cyan-400"></i> The Holodeck
            </h2>
            <p className="text-xs text-slate-400 mb-6">Select a persona to initiate a simulation.</p>

            <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {displayCharacters.map(char => (
                    <div 
                        key={char.id}
                        onClick={() => { setSelectedChar(char); }}
                        className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                            selectedChar?.id === char.id 
                            ? 'bg-indigo-600/20 border-indigo-500 shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                            : 'bg-white/5 border-white/5 hover:bg-white/10'
                        }`}
                    >
                        <div className="w-12 h-12 rounded-lg bg-slate-700 overflow-hidden shrink-0 relative">
                            {char.avatar ? (
                                <img src={char.avatar} className="w-full h-full object-cover" loading="lazy" alt={char.name} />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-slate-500"><i className="fa-solid fa-user"></i></div>
                            )}
                        </div>
                        <div className="min-w-0">
                            <h4 className="text-sm font-bold text-white truncate">{char.name}</h4>
                            <p className="text-[10px] text-slate-400 truncate">{char.role}</p>
                        </div>
                    </div>
                ))}
            </div>
            
            <div className="mt-4 pt-4 border-t border-white/10 text-[10px] text-center text-slate-500 uppercase tracking-widest font-bold">
                Simulation Active
            </div>
        </div>

        {/* Right Panel: Interaction Area */}
        <div className="flex-1 flex flex-col relative z-10">
            {selectedChar ? (
                <>
                    {/* Header */}
                    <div className="h-20 border-b border-white/10 flex items-center px-4 md:px-8 justify-between bg-slate-900/50 backdrop-blur-md">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-indigo-500 p-0.5 shadow-lg shadow-indigo-500/30 hidden md:block">
                                <img src={selectedChar.avatar} className="w-full h-full rounded-full object-cover bg-slate-800" alt={selectedChar.name} />
                            </div>
                            <div>
                                <h3 className="text-white font-bold">{selectedChar.name}</h3>
                                <div className="flex items-center gap-2">
                                    <span className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-green-400 animate-pulse' : 'bg-cyan-400'}`}></span>
                                    <span className="text-xs text-cyan-400 uppercase tracking-wider">{isSpeaking ? 'Speaking...' : 'Online'}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                             <div className="hidden md:flex gap-2">
                                {selectedChar.traits.map((t, i) => (
                                    <span key={i} className="px-2 py-1 bg-white/5 rounded text-[10px] text-white/60 font-bold border border-white/10">{t}</span>
                                ))}
                             </div>
                             <button 
                                onClick={handleResetChat} 
                                className="text-slate-400 hover:text-red-400 transition-colors text-xs font-bold border border-white/10 px-3 py-1.5 rounded-lg bg-white/5"
                                title="Reset Memory"
                             >
                                <i className="fa-solid fa-rotate-left mr-1"></i> Reset
                             </button>
                        </div>
                    </div>

                    {/* Chat Area */}
                    <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6" ref={scrollRef}>
                        {chatHistory.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-full text-white/30 space-y-4">
                                <i className="fa-solid fa-fingerprint text-4xl opacity-50"></i>
                                <p>Initialize conversation with {selectedChar.name}...</p>
                            </div>
                        )}
                        {chatHistory.map((msg, idx) => (
                            <div key={idx} className={`flex ${msg.user === 'You' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] md:max-w-[80%] p-5 rounded-2xl text-sm leading-relaxed ${
                                    msg.user === 'You' 
                                    ? 'bg-indigo-600 text-white rounded-tr-none shadow-lg' 
                                    : 'bg-slate-800 text-slate-200 border border-white/10 rounded-tl-none shadow-lg'
                                }`}>
                                    {msg.image && (
                                        <div className="mb-3 rounded-lg overflow-hidden">
                                            <img src={msg.image} className="w-full h-auto" alt="AI Generated Scene" />
                                        </div>
                                    )}
                                    <p>{msg.text}</p>
                                </div>
                            </div>
                        ))}
                        {isTyping && (
                            <div className="flex justify-start">
                                <div className="bg-slate-800 border border-white/10 p-4 rounded-2xl rounded-tl-none flex gap-1">
                                    <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce"></span>
                                    <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></span>
                                    <span className="w-2 h-2 bg-white/50 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></span>
                                </div>
                            </div>
                        )}
                        {isGeneratingImage && (
                             <div className="flex justify-start">
                                <div className="bg-slate-800 border border-indigo-500/50 p-4 rounded-2xl rounded-tl-none flex items-center gap-2 text-indigo-400">
                                    <i className="fa-solid fa-paintbrush fa-spin"></i>
                                    <span className="text-xs font-bold uppercase tracking-wider">Visualizing Scene...</span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Input Area */}
                    <div className="p-4 md:p-6 bg-slate-900 border-t border-white/10">
                        <div className="max-w-4xl mx-auto relative flex gap-3">
                            <div className="relative flex-1">
                                <input 
                                    type="text"
                                    value={inputText}
                                    onChange={(e) => setInputText(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                    placeholder={`Ask ${selectedChar.name} something...`}
                                    className="w-full bg-slate-800 border border-white/10 rounded-full py-4 pl-6 pr-24 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-500"
                                />
                                <div className="absolute right-2 top-2 flex gap-1">
                                    <button 
                                        onClick={startVoiceInput}
                                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${isListening ? 'bg-red-500/20 text-red-500 animate-pulse' : 'text-slate-400 hover:text-white hover:bg-white/10'}`}
                                        title="Voice Input"
                                    >
                                        <i className={`fa-solid ${isListening ? 'fa-microphone-lines' : 'fa-microphone'}`}></i>
                                    </button>
                                    <button 
                                        onClick={handleSendMessage}
                                        disabled={!inputText.trim() || isTyping}
                                        className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-white hover:bg-indigo-500 transition-colors disabled:opacity-50"
                                    >
                                        <i className="fa-solid fa-paper-plane text-sm"></i>
                                    </button>
                                </div>
                            </div>
                            
                            <button
                                onClick={handleGenerateImage}
                                disabled={isGeneratingImage || chatHistory.length === 0}
                                title="Visualize Scene"
                                className="w-14 h-14 rounded-full bg-slate-800 border border-white/10 text-cyan-400 hover:bg-slate-700 hover:text-cyan-300 transition-colors flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed hidden md:flex"
                            >
                                <i className="fa-solid fa-camera"></i>
                            </button>
                        </div>
                    </div>
                </>
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                    <div className="w-20 h-20 rounded-full border-2 border-dashed border-slate-600 flex items-center justify-center mb-4">
                        <i className="fa-solid fa-arrow-left text-2xl"></i>
                    </div>
                    <h3 className="text-xl font-bold text-slate-300">Select a Persona</h3>
                    <p className="max-w-xs text-center mt-2">Choose a character from the left panel to begin your immersive session.</p>
                </div>
            )}
        </div>
    </div>
  );
};

export default VirtualClub;
