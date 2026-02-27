
import React, { useState, useEffect } from 'react';
import { generateStory, generateCoverImage, generateAudio, generateWorldConcept, askGeminiWithSearch, askGeminiWithThinking } from '../geminiService';
import { Book, WorldConcept } from '../types';
import { Search, Brain, Sparkles, Wand2, Loader2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CreationProps {
  onBookCreated: (book: Book) => void;
  initialPrompt?: string; // New Prop
}

const DRAFT_KEY = 'storyverse_creation_draft';

const VOICES = [
  { id: 'Kore', name: 'Kore', desc: 'Calm & Soothing' },
  { id: 'Puck', name: 'Puck', desc: 'Playful & Energetic' },
  { id: 'Charon', name: 'Charon', desc: 'Deep & Serious' },
  { id: 'Fenrir', name: 'Fenrir', desc: 'Strong & Intense' },
  { id: 'Zephyr', name: 'Zephyr', desc: 'Soft & Gentle' }
];

// Helper functions for raw PCM audio playback
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  const dataInt16 = new Int16Array(buffer);
  const frameCount = dataInt16.length / numChannels;
  const audioBuffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = audioBuffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return audioBuffer;
}

const Creation: React.FC<CreationProps> = ({ onBookCreated, initialPrompt }) => {
  const [activeMode, setActiveMode] = useState<'story' | 'world'>('story');
  
  // Story State
  const [prompt, setPrompt] = useState('');
  const [genre, setGenre] = useState('Fantasy');
  const [tone, setTone] = useState('Epic');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [step, setStep] = useState(1);
  const [previewBook, setPreviewBook] = useState<Partial<Book> | null>(null);
  const [status, setStatus] = useState('');
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [selectedVoice, setSelectedVoice] = useState('Kore');
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  // World State
  const [worldPrompt, setWorldPrompt] = useState('');
  const [generatedWorld, setGeneratedWorld] = useState<WorldConcept | null>(null);
  const [isGeneratingWorld, setIsGeneratingWorld] = useState(false);
  const [isResearching, setIsResearching] = useState(false);
  const [isDeepThinking, setIsDeepThinking] = useState(false);
  const [aiInsight, setAiInsight] = useState<string | null>(null);

  // Handle Initial Prompt (Muse)
  useEffect(() => {
    if (initialPrompt) {
      setPrompt(initialPrompt);
    }
  }, [initialPrompt]);

  // Load draft on mount
  useEffect(() => {
    const savedDraft = localStorage.getItem(DRAFT_KEY);
    if (savedDraft) {
      try {
        const draft = JSON.parse(savedDraft);
        // Only load draft prompt if no initialPrompt was passed
        if (!initialPrompt) {
            setPrompt(draft.prompt || '');
        }
        setGenre(draft.genre || 'Fantasy');
        setTone(draft.tone || 'Epic');
        setStep(draft.step || 1);
        setPreviewBook(draft.previewBook || null);
        setLastSaved(new Date().toLocaleTimeString());
      } catch (e) {
        console.error("Failed to load draft", e);
      }
    }
  }, [initialPrompt]);

  // Auto-save draft
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (activeMode === 'story') {
        const draft = { prompt, genre, tone, step, previewBook };
        localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        setLastSaved(new Date().toLocaleTimeString());
      }
    }, 1500);
    return () => clearTimeout(timeout);
  }, [prompt, genre, tone, step, previewBook, activeMode]);

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsGenerating(true);
    setStatus('Crafting story concepts...');
    try {
      const storyData = await generateStory(prompt, genre, tone);
      const newPreview: Partial<Book> = {
        title: storyData.title,
        summary: storyData.summary,
        content: storyData.firstChapter,
        author: 'You & AI',
        genre: genre,
        creationDate: new Date().toISOString()
      };
      setPreviewBook(newPreview);
      setStatus('Visualizing the world...');
      const cover = await generateCoverImage(storyData.title, storyData.summary);
      setPreviewBook(prev => ({ ...prev, coverImage: cover || undefined }));
      setStep(2);
    } catch (error) {
      console.error(error);
      alert('Generation failed or quota exceeded. Please try again later.');
    } finally {
      setIsGenerating(false);
      setStatus('');
    }
  };

  const handleGenerateWorld = async () => {
    if (!worldPrompt) return;
    setIsGeneratingWorld(true);
    try {
        const world = await generateWorldConcept(worldPrompt);
        setGeneratedWorld(world);
    } catch (e) {
        console.error(e);
    } finally {
        setIsGeneratingWorld(false);
    }
  };

  const handleResearch = async () => {
    if (!prompt) return;
    setIsResearching(true);
    setAiInsight(null);
    try {
      const result = await askGeminiWithSearch(`Research and provide interesting facts or inspiration related to this story idea: "${prompt}"`);
      setAiInsight(result || "I couldn't find specific research for this idea.");
    } catch (e) {
      console.error(e);
    } finally {
      setIsResearching(false);
    }
  };

  const handleDeepBrainstorm = async () => {
    if (!prompt) return;
    setIsDeepThinking(true);
    setAiInsight(null);
    try {
      const result = await askGeminiWithThinking(`Deeply analyze and expand on this story seed, suggesting complex themes, character arcs, and plot twists: "${prompt}"`);
      setAiInsight(result || "My deep thinking circuits are a bit quiet today.");
    } catch (e) {
      console.error(e);
    } finally {
      setIsDeepThinking(false);
    }
  };

  const handleGenerateAudiobook = async () => {
    if (!previewBook?.content) return;
    setIsGeneratingAudio(true);
    setStatus(`Recording AI Narration (${selectedVoice})...`);
    try {
      const base64Audio = await generateAudio(previewBook.content, selectedVoice);
      if (base64Audio) {
        setPreviewBook(prev => ({ ...prev, audioUrl: base64Audio }));
      } else {
        alert("Narration unavailable due to quota or network issues.");
      }
    } catch (error) {
      console.error("Audio generation failed", error);
      alert("Failed to generate narration.");
    } finally {
      setIsGeneratingAudio(false);
      setStatus('');
    }
  };

  const playNarration = async () => {
    if (!previewBook?.audioUrl || isPlaying) return;
    setIsPlaying(true);
    setAudioProgress(0);
    try {
      const outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
      const audioBuffer = await decodeAudioData(decode(previewBook.audioUrl), outputAudioContext, 24000, 1);
      const source = outputAudioContext.createBufferSource();
      source.buffer = audioBuffer;
      source.playbackRate.value = playbackSpeed;
      source.connect(outputAudioContext.destination);
      const startTime = outputAudioContext.currentTime;
      const duration = audioBuffer.duration / playbackSpeed;
      
      const progressInterval = setInterval(() => {
        const elapsed = outputAudioContext.currentTime - startTime;
        const progress = Math.min((elapsed / duration) * 100, 100);
        setAudioProgress(progress);
        if (progress >= 100) clearInterval(progressInterval);
      }, 100);

      source.onended = () => {
        setIsPlaying(false);
        setAudioProgress(0);
        clearInterval(progressInterval);
      };
      source.start();
    } catch (e) {
      console.error("Playback failed", e);
      setIsPlaying(false);
    }
  };

  const saveBook = () => {
    if (!previewBook) return;
    const finalBook: Book = {
      id: Math.random().toString(36).substr(2, 9),
      title: previewBook.title || 'Untitled',
      author: previewBook.author || 'Anonymous',
      genre: previewBook.genre || 'General',
      summary: previewBook.summary || '',
      content: previewBook.content || '',
      coverImage: previewBook.coverImage,
      audioUrl: previewBook.audioUrl,
      creationDate: previewBook.creationDate || new Date().toISOString(),
      xpValue: 50
    };
    onBookCreated(finalBook);
    localStorage.removeItem(DRAFT_KEY);
    setStep(1);
    setPrompt('');
    setPreviewBook(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 pb-24 md:pt-24 min-h-screen">
      <header className="mb-8 text-center relative">
        <h1 className="text-4xl font-serif font-bold text-slate-800">The Forge</h1>
        <p className="text-slate-500 mt-2 italic">Where dreams take form and ink.</p>
        
        {/* Toggle Modes */}
        <div className="flex justify-center mt-6 gap-2">
            <button 
                onClick={() => setActiveMode('story')}
                className={`px-6 py-2 rounded-full font-bold text-sm transition-all ${activeMode === 'story' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-slate-500 hover:bg-slate-100'}`}
            >
                Story Weaver
            </button>
            <button 
                onClick={() => setActiveMode('world')}
                className={`px-6 py-2 rounded-full font-bold text-sm transition-all ${activeMode === 'world' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-slate-500 hover:bg-slate-100'}`}
            >
                World Forge
            </button>
        </div>
      </header>

      {activeMode === 'story' ? (
        step === 1 ? (
            <div className="max-w-3xl mx-auto bg-white rounded-3xl p-8 shadow-sm border border-slate-100 animate-in fade-in zoom-in duration-300">
            <div className="space-y-6">
                <div>
                <label className="block text-sm font-bold text-slate-700 uppercase tracking-wide">Story Seed</label>
                <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="A lonely robot finds a forgotten garden on a dying planet..."
                    className="w-full h-32 p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all resize-none mt-2"
                />
                <div className="flex gap-2 mt-2">
                    <button 
                        onClick={handleResearch}
                        disabled={isResearching || !prompt}
                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-emerald-50 text-emerald-700 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors disabled:opacity-50"
                    >
                        {isResearching ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
                        AI Research
                    </button>
                    <button 
                        onClick={handleDeepBrainstorm}
                        disabled={isDeepThinking || !prompt}
                        className="flex-1 flex items-center justify-center gap-2 py-2 bg-amber-50 text-amber-700 rounded-xl text-xs font-bold hover:bg-amber-100 transition-colors disabled:opacity-50"
                    >
                        {isDeepThinking ? <Loader2 size={14} className="animate-spin" /> : <Brain size={14} />}
                        Deep Brainstorm
                    </button>
                </div>

                <AnimatePresence>
                    {aiInsight && (
                        <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="bg-indigo-50 border border-indigo-100 p-4 rounded-2xl text-sm text-indigo-900 relative"
                        >
                            <button onClick={() => setAiInsight(null)} className="absolute top-2 right-2 text-indigo-400 hover:text-indigo-600">
                                <X size={16} />
                            </button>
                            <div className="flex items-center gap-2 mb-2 font-bold text-indigo-600">
                                <Sparkles size={16} />
                                {isResearching ? "Research Findings" : "Deep Insights"}
                            </div>
                            <div className="max-h-40 overflow-y-auto pr-2 whitespace-pre-wrap leading-relaxed">
                                {aiInsight}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
                </div>

                <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">Genre</label>
                    <select 
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                    <option>Fantasy</option>
                    <option>Sci-Fi</option>
                    <option>Mystery</option>
                    <option>Romance</option>
                    <option>Cyberpunk</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2 uppercase tracking-wide">Tone</label>
                    <select 
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                    <option>Epic</option>
                    <option>Humorous</option>
                    <option>Dark</option>
                    <option>Whimsical</option>
                    <option>Minimalist</option>
                    </select>
                </div>
                </div>

                <button
                onClick={handleGenerate}
                disabled={isGenerating || !prompt}
                className={`w-full py-4 rounded-2xl font-bold text-white shadow-xl flex items-center justify-center gap-3 transition-all ${
                    isGenerating || !prompt ? 'bg-slate-300' : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:scale-[1.02] shadow-indigo-100'
                }`}
                >
                {isGenerating ? (
                    <>
                    <i className="fa-solid fa-spinner animate-spin"></i>
                    <span>{status}</span>
                    </>
                ) : (
                    <>
                    <i className="fa-solid fa-sparkles"></i>
                    <span>Ignite the AI</span>
                    </>
                )}
                </button>
            </div>
            </div>
        ) : (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
                {/* Same Preview UI as before but optimized */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="md:col-span-1 space-y-4">
                        <div className="aspect-[3/4] bg-slate-200 rounded-2xl shadow-2xl overflow-hidden border-4 border-white">
                            {previewBook?.coverImage ? (
                                <img src={previewBook.coverImage} className="w-full h-full object-cover" alt="Cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-indigo-50"><i className="fa-solid fa-image text-4xl text-indigo-100"></i></div>
                            )}
                        </div>
                        
                        {/* Audio Controls */}
                        <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">AI Audio Experience</h4>
                            {previewBook?.audioUrl ? (
                                <div className="space-y-3">
                                    <button onClick={playNarration} disabled={isPlaying} className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all border ${isPlaying ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg' : 'bg-white text-indigo-600 border-indigo-100'}`}>
                                        <i className={`fa-solid ${isPlaying ? 'fa-volume-high animate-pulse' : 'fa-play'}`}></i>
                                        {isPlaying ? 'Playing...' : 'Listen'}
                                    </button>
                                </div>
                            ) : (
                                <button onClick={handleGenerateAudiobook} disabled={isGeneratingAudio} className="w-full py-3 bg-indigo-50 text-indigo-600 rounded-xl font-bold text-sm">
                                    {isGeneratingAudio ? 'Generating...' : 'Generate Narration'}
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="md:col-span-2 space-y-6">
                        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                            <h2 className="text-3xl font-serif font-bold text-slate-800 mb-2">{previewBook?.title}</h2>
                            <p className="text-slate-500 italic mb-6">by {previewBook?.author}</p>
                            <div className="prose prose-indigo prose-lg max-w-none text-slate-700 leading-relaxed font-serif">
                                {previewBook?.content?.split('\n').map((para, i) => <p key={i} className="mb-4">{para}</p>)}
                            </div>
                        </div>
                        <div className="flex gap-4">
                            <button onClick={() => setStep(1)} className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold">Back to Seeds</button>
                            <button onClick={saveBook} className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg">Finalize & Publish</button>
                        </div>
                    </div>
                </div>
            </div>
        )
      ) : (
          // WORLD FORGE UI
          <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-right-8 duration-500">
              <div className="bg-white rounded-3xl p-8 shadow-sm border border-slate-100">
                  <label className="block text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">World Concept</label>
                  <div className="flex gap-2">
                      <input 
                        value={worldPrompt}
                        onChange={(e) => setWorldPrompt(e.target.value)}
                        placeholder="e.g. A steampunk city floating in gas giant clouds..."
                        className="flex-1 p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                      <button 
                        onClick={handleGenerateWorld}
                        disabled={!worldPrompt || isGeneratingWorld}
                        className="px-8 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg hover:bg-indigo-700 disabled:opacity-50"
                      >
                          {isGeneratingWorld ? <i className="fa-solid fa-spinner fa-spin"></i> : 'Forge'}
                      </button>
                  </div>
              </div>

              {generatedWorld && (
                  <div className="bg-white rounded-[2.5rem] p-8 shadow-xl border border-indigo-100 relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-bl-[4rem]"></div>
                      <h2 className="text-3xl font-serif font-bold text-indigo-900 mb-6">{generatedWorld.name}</h2>
                      
                      <div className="space-y-6">
                          <div>
                              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Geography & Climate</h3>
                              <p className="text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl">{generatedWorld.geography}</p>
                          </div>
                          <div>
                              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Magic & Technology</h3>
                              <p className="text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl">{generatedWorld.magicSystem}</p>
                          </div>
                          <div>
                              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Major Factions</h3>
                              <div className="flex flex-wrap gap-2">
                                  {generatedWorld.factions.map((f, i) => (
                                      <span key={i} className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-lg font-bold text-sm border border-indigo-100">{f}</span>
                                  ))}
                              </div>
                          </div>
                      </div>
                  </div>
              )}
          </div>
      )}
    </div>
  );
};

export default Creation;
