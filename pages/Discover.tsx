
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Book, AppSection } from '../types';
import { getClassicBookContent, generateAudio, getBookRecommendation } from '../geminiService';

interface DiscoverProps {
  books: Book[];
  onNavigate: (section: AppSection) => void;
  activeBookId?: string | null;
  onClearActiveBook?: () => void;
}

// --- UTILS ---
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
  const byteLength = data.byteLength - (data.byteLength % 2);
  const buffer = data.buffer.slice(data.byteOffset, data.byteOffset + byteLength);
  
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

// --- CURATED LIBRARY DATA (Safe Public Domain) ---
const libraryData = [
    { id: 'lib-0', title: "The War of the Worlds", author: "H.G. Wells", genre: "Cosmic Horror", tags: ["Aliens", "Survival", "Classic"], cover: "https://images.unsplash.com/photo-1635334751988-14283b708b77?q=80&w=400" },
    { id: 'lib-1', title: "The Time Machine", author: "H.G. Wells", genre: "Sci-Fi", tags: ["Time Travel", "Dystopia", "Future"], cover: "https://images.unsplash.com/photo-1518176258769-f227c798150e?q=80&w=400" },
    { id: 'lib-2', title: "Frankenstein", author: "Mary Shelley", genre: "Sci-Fi", tags: ["Creation", "Monster", "Tragedy"], cover: "https://images.unsplash.com/photo-1509909756405-be0199881695?q=80&w=400" },
    { id: 'lib-3', title: "Twenty Thousand Leagues Under the Sea", author: "Jules Verne", genre: "Adventure", tags: ["Ocean", "Submarine", "Nemo"], cover: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=400" },
    
    { id: 'lib-4', title: "Dracula", author: "Bram Stoker", genre: "Horror", tags: ["Vampire", "Gothic", "Romance"], cover: "https://images.unsplash.com/photo-1629146522530-5b583f73315e?q=80&w=400" },
    { id: 'lib-5', title: "The Picture of Dorian Gray", author: "Oscar Wilde", genre: "Gothic", tags: ["Beauty", "Corruption", "Art"], cover: "https://images.unsplash.com/photo-1515516089376-88db1e26e9c0?q=80&w=400" },
    { id: 'lib-6', title: "The Tell-Tale Heart", author: "Edgar Allan Poe", genre: "Horror", tags: ["Short Story", "Madness", "Guilt"], cover: "https://images.unsplash.com/photo-1496568816309-51d7c20e3b21?q=80&w=400" },
    { id: 'lib-7', title: "Carmilla", author: "Sheridan Le Fanu", genre: "Horror", tags: ["Vampire", "Mystery", "Classic"], cover: "https://images.unsplash.com/photo-1519074069444-1ba4fff66d16?q=80&w=400" },

    { id: 'lib-8', title: "Moby Dick", author: "Herman Melville", genre: "Adventure", tags: ["Whale", "Obsession", "Sea"], cover: "https://images.unsplash.com/photo-1466057999886-9051d950c453?q=80&w=400" },
    { id: 'lib-9', title: "The Odyssey", author: "Homer", genre: "Epic", tags: ["Mythology", "Greek", "Hero"], cover: "https://images.unsplash.com/photo-1551726198-94f7962c0576?q=80&w=400" },
    { id: 'lib-10', title: "Alice's Adventures in Wonderland", author: "Lewis Carroll", genre: "Fantasy", tags: ["Surreal", "Magic", "Classic"], cover: "https://images.unsplash.com/photo-1550645612-83f5d594b671?q=80&w=400" },
    { id: 'lib-11', title: "Peter Pan", author: "J.M. Barrie", genre: "Fantasy", tags: ["Flying", "Pirates", "Youth"], cover: "https://images.unsplash.com/photo-1618588507085-c79565432917?q=80&w=400" },

    { id: 'lib-12', title: "Pride and Prejudice", author: "Jane Austen", genre: "Romance", tags: ["Society", "Love", "Sisters"], cover: "https://images.unsplash.com/photo-1516575150278-77136aed6920?q=80&w=400" },
    { id: 'lib-13', title: "Jane Eyre", author: "Charlotte Bronte", genre: "Romance", tags: ["Gothic", "Mystery", "Independence"], cover: "https://images.unsplash.com/photo-1506815444479-bfdb1e96c566?q=80&w=400" },
    { id: 'lib-14', title: "Little Women", author: "Louisa May Alcott", genre: "Drama", tags: ["Family", "Sisters", "War"], cover: "https://images.unsplash.com/photo-1491841550275-ad7854e35ca6?q=80&w=400" },
    { id: 'lib-15', title: "The Great Gatsby", author: "F. Scott Fitzgerald", genre: "Drama", tags: ["Jazz Age", "Wealth", "Tragedy"], cover: "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=400" }
];

const Discover: React.FC<DiscoverProps> = ({ books: userBooks, onNavigate, activeBookId, onClearActiveBook }) => {
  const [readingBook, setReadingBook] = useState<any>(null);
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [contentError, setContentError] = useState(false);
  const [isFullTextMode, setIsFullTextMode] = useState(true);
  
  // Curator Search
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [curatorRecommendation, setCuratorRecommendation] = useState<{recommendation: string, reason: string} | null>(null);

  // Audio Player State
  const [isPlaying, setIsPlaying] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const startTimeRef = useRef<number>(0);
  const progressIntervalRef = useRef<any>(null);

  // Merge Libraries
  const allBooks = useMemo(() => {
    // Map user books to match library format
    const mappedUserBooks = userBooks.map(b => ({
      ...b,
      cover: b.coverImage || "https://images.unsplash.com/photo-1543002588-bfa74002ed7e?q=80&w=400", // Fallback
      isUserBook: true
    }));
    
    // Map library books to include isUserBook flag for type safety
    const mappedLibraryBooks = libraryData.map(b => ({
        ...b,
        isUserBook: false
    }));

    return [...mappedUserBooks, ...mappedLibraryBooks];
  }, [userBooks]);

  // Handle Auto Open from Props
  useEffect(() => {
    if (activeBookId) {
      const target = allBooks.find(b => b.id === activeBookId);
      if (target) {
        handleOpenBook(target);
      }
    }
  }, [activeBookId, allBooks]);

  const handleOpenBook = async (book: any) => {
    setReadingBook({
      ...book,
      content: book.isUserBook ? book.content : undefined, // User books have content already
      currentChapter: 1,
      chapterTitle: book.isUserBook ? "Chapter 1" : undefined
    });
    stopAudio();

    if (!book.isUserBook) {
        await fetchChapter(book.title, book.author, 1);
    } else {
        // For user books, just set state ready
        setIsFullTextMode(true);
    }
  };

  const fetchChapter = async (title: string, author: string, chapter: number) => {
    setIsLoadingContent(true);
    setContentError(false);
    setAudioBuffer(null);
    setIsPlaying(false);
    setAudioProgress(0);

    try {
      const data = await getClassicBookContent(title, author, chapter);
      if (data && data.content) {
        setReadingBook(prev => ({
          ...prev,
          content: data.content,
          chapterTitle: data.chapterTitle || `Chapter ${chapter}`,
          summary: data.summary || prev?.summary,
          currentChapter: chapter
        }));
        setIsFullTextMode(data.isFullText ?? true);
      } else {
        throw new Error("No content received");
      }
    } catch (error) {
      console.error("Failed to load chapter", error);
      setContentError(true);
    } finally {
      setIsLoadingContent(false);
    }
  };

  const changeChapter = (direction: 'next' | 'prev') => {
    if (!readingBook) return;
    
    // For user books, we currently only have 1 chapter (concept)
    if (readingBook.isUserBook) {
        alert("This story currently has only one chapter generated.");
        return;
    }

    const newChapter = direction === 'next' ? readingBook.currentChapter + 1 : readingBook.currentChapter - 1;
    if (newChapter < 1) return;
    
    setReadingBook(prev => ({ ...prev, content: undefined })); 
    fetchChapter(readingBook.title!, readingBook.author!, newChapter);
  };

  const handleCloseBook = () => {
    setReadingBook(null);
    stopAudio();
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    if (onClearActiveBook) onClearActiveBook();
  };

  const handleCuratorSearch = async (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && searchQuery.trim()) {
          setIsSearching(true);
          setCuratorRecommendation(null);
          try {
              const rec = await getBookRecommendation(searchQuery, libraryData);
              setCuratorRecommendation(rec);
          } catch (e) {
              console.error(e);
          } finally {
              setIsSearching(false);
          }
      }
  }

  // Audio Logic
  const stopAudio = () => {
    if (sourceNodeRef.current) {
      try { sourceNodeRef.current.stop(); } catch (e) { /* ignore */ }
      sourceNodeRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
    setIsPlaying(false);
  };

  const toggleAudio = async () => {
    if (isPlaying) {
      stopAudio();
      return;
    }

    if (!readingBook?.content) return;

    if (!audioContextRef.current) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
    }
    
    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    if (audioBuffer) {
      playBuffer(audioBuffer);
      return;
    }

    // Use pre-generated audio for user books if available
    if (readingBook.isUserBook && readingBook.audioUrl) {
        try {
            const bytes = decode(readingBook.audioUrl);
            const buffer = await decodeAudioData(bytes, audioContextRef.current, 24000, 1);
            setAudioBuffer(buffer);
            playBuffer(buffer);
            return;
        } catch (e) {
            console.warn("Pre-generated audio invalid, falling back to live gen.");
        }
    }

    setIsAudioLoading(true);
    try {
      const base64Audio = await generateAudio(readingBook.content, 'Kore');
      if (!base64Audio) throw new Error("No audio generated");

      const bytes = decode(base64Audio);
      const buffer = await decodeAudioData(bytes, audioContextRef.current, 24000, 1);
      
      setAudioBuffer(buffer);
      playBuffer(buffer);

    } catch (e) {
      console.error("Audio failed", e);
      alert("The narrator is currently unavailable. Please try again later.");
    } finally {
      setIsAudioLoading(false);
    }
  };

  const playBuffer = (buffer: AudioBuffer) => {
    if (!audioContextRef.current) return;
    
    if (sourceNodeRef.current) {
       try { sourceNodeRef.current.stop(); } catch(e){}
    }
    
    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContextRef.current.destination);
    
    source.onended = () => {
      setIsPlaying(false);
      setAudioProgress(0);
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    };

    source.start();
    sourceNodeRef.current = source;
    startTimeRef.current = audioContextRef.current.currentTime;
    setIsPlaying(true);

    const duration = buffer.duration;
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    
    progressIntervalRef.current = setInterval(() => {
        if (!audioContextRef.current) return;
        const elapsed = audioContextRef.current.currentTime - startTimeRef.current;
        const p = Math.min((elapsed / duration) * 100, 100);
        setAudioProgress(p);
        if (p >= 100 && progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    }, 100);
  };

  // Filter books for UI shelves
  const userCreatedBooks = allBooks.filter(b => b.isUserBook);
  const sciFiBooks = allBooks.filter(b => !b.isUserBook && (b.genre === 'Sci-Fi' || b.genre === 'Cosmic Horror'));
  const gothicBooks = allBooks.filter(b => !b.isUserBook && (b.genre === 'Horror' || b.genre === 'Gothic'));
  const classicBooks = allBooks.filter(b => !b.isUserBook && (b.genre === 'Romance' || b.genre === 'Adventure' || b.genre === 'Epic'));

  return (
    <div className="min-h-screen bg-slate-50 pb-20 md:pt-20 font-sans">
      
      {/* --- HERO HEADER --- */}
      <div className="relative bg-slate-900 text-white overflow-hidden pb-12 pt-12 md:pt-0">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>
          <div className="absolute -top-40 -right-40 w-[600px] h-[600px] bg-indigo-500/30 rounded-full blur-[120px]"></div>
          
          <div className="max-w-7xl mx-auto px-6 relative z-10">
              <div className="flex flex-col md:flex-row items-end justify-between gap-6 mb-12">
                  <div>
                      <div className="flex items-center gap-2 mb-2 text-indigo-400 font-bold text-xs uppercase tracking-widest">
                          <i className="fa-solid fa-infinity"></i> The Infinity Archives
                      </div>
                      <h1 className="text-4xl md:text-6xl font-serif font-bold leading-tight">Literary Nexus</h1>
                      <p className="text-slate-400 mt-2 max-w-lg">Curated by AI. Preserved for Eternity. Dive into the world's most enduring stories.</p>
                  </div>
              </div>

              {/* CURATOR SEARCH */}
              <div className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 md:p-8 max-w-4xl shadow-2xl relative">
                  <div className="absolute -top-3 left-8 px-3 py-1 bg-indigo-600 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-lg">
                      Ask The Curator
                  </div>
                  <div className="flex flex-col md:flex-row gap-4">
                      <div className="flex-1 relative">
                          <input 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            onKeyDown={handleCuratorSearch}
                            placeholder="Describe your mood... e.g., 'I want a tragic romance in the fog'"
                            className="w-full bg-slate-800/50 border border-white/10 rounded-xl px-4 py-4 pl-12 text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                          />
                          <i className={`fa-solid ${isSearching ? 'fa-spinner fa-spin' : 'fa-magnifying-glass'} absolute left-4 top-1/2 -translate-y-1/2 text-slate-400`}></i>
                      </div>
                  </div>

                  {curatorRecommendation && (
                      <div className="mt-4 p-4 bg-indigo-600/20 border border-indigo-500/30 rounded-xl flex items-start gap-4 animate-in fade-in slide-in-from-top-2">
                          <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center shrink-0">
                              <i className="fa-solid fa-robot text-white"></i>
                          </div>
                          <div>
                              <h4 className="font-bold text-indigo-300 text-sm uppercase tracking-wide">Curator's Pick</h4>
                              <p className="text-lg font-serif font-bold text-white mt-1">{curatorRecommendation.recommendation}</p>
                              <p className="text-slate-300 text-sm mt-1">{curatorRecommendation.reason}</p>
                              <button 
                                onClick={() => {
                                    const book = libraryData.find(b => b.title === curatorRecommendation.recommendation);
                                    if(book) handleOpenBook(book);
                                }}
                                className="mt-3 text-xs font-bold bg-white text-indigo-900 px-3 py-1.5 rounded-lg hover:bg-indigo-50"
                              >
                                  Read Now
                              </button>
                          </div>
                      </div>
                  )}
              </div>
          </div>
      </div>

      {/* --- SHELVES --- */}
      <div className="max-w-7xl mx-auto px-6 space-y-16 pb-20 mt-12">
          
          {/* USER CREATIONS SHELF */}
          {userCreatedBooks.length > 0 && (
              <section>
                <h3 className="text-2xl font-serif font-bold text-slate-800 mb-6 flex items-center gap-3">
                    <i className="fa-solid fa-pen-nib text-rose-500"></i> From Your Quill
                </h3>
                <div className="flex overflow-x-auto pb-8 gap-6 no-scrollbar snap-x">
                    {userCreatedBooks.map((book, i) => (
                        <div key={i} onClick={() => handleOpenBook(book)} className="min-w-[200px] snap-start group cursor-pointer">
                            <div className="aspect-[2/3] rounded-2xl overflow-hidden shadow-md mb-4 relative bg-slate-200">
                                <img src={book.cover} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={book.title} loading="lazy" />
                                <div className="absolute inset-0 bg-rose-900/0 group-hover:bg-rose-900/20 transition-colors"></div>
                                <div className="absolute top-2 right-2 px-2 py-0.5 bg-rose-600 text-white text-[9px] font-bold rounded shadow-sm">YOU</div>
                            </div>
                            <h4 className="font-bold text-slate-800 group-hover:text-rose-600 transition-colors truncate">{book.title}</h4>
                            <p className="text-xs text-slate-400">{book.author}</p>
                        </div>
                    ))}
                </div>
              </section>
          )}

          {/* Shelf 1 */}
          <section>
              <h3 className="text-2xl font-serif font-bold text-slate-800 mb-6 flex items-center gap-3">
                  <i className="fa-solid fa-rocket text-indigo-500"></i> Cosmic Voyages
              </h3>
              <div className="flex overflow-x-auto pb-8 gap-6 no-scrollbar snap-x">
                  {sciFiBooks.map((book, i) => (
                      <div key={i} onClick={() => handleOpenBook(book)} className="min-w-[200px] snap-start group cursor-pointer">
                          <div className="aspect-[2/3] rounded-2xl overflow-hidden shadow-md mb-4 relative bg-slate-200">
                              <img src={book.cover} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={book.title} loading="lazy" />
                              <div className="absolute inset-0 bg-indigo-900/0 group-hover:bg-indigo-900/20 transition-colors"></div>
                          </div>
                          <h4 className="font-bold text-slate-800 group-hover:text-indigo-600 transition-colors truncate">{book.title}</h4>
                          <p className="text-xs text-slate-400">{book.author}</p>
                      </div>
                  ))}
              </div>
          </section>

          {/* Shelf 2 */}
          <section>
              <h3 className="text-2xl font-serif font-bold text-slate-800 mb-6 flex items-center gap-3">
                  <i className="fa-solid fa-ghost text-purple-500"></i> Gothic Whispers
              </h3>
              <div className="flex overflow-x-auto pb-8 gap-6 no-scrollbar snap-x">
                  {gothicBooks.map((book, i) => (
                      <div key={i} onClick={() => handleOpenBook(book)} className="min-w-[200px] snap-start group cursor-pointer">
                          <div className="aspect-[2/3] rounded-2xl overflow-hidden shadow-md mb-4 relative bg-slate-200">
                              <img src={book.cover} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={book.title} loading="lazy" />
                          </div>
                          <h4 className="font-bold text-slate-800 group-hover:text-purple-600 transition-colors truncate">{book.title}</h4>
                          <p className="text-xs text-slate-400">{book.author}</p>
                      </div>
                  ))}
              </div>
          </section>

          {/* Shelf 3 */}
          <section>
              <h3 className="text-2xl font-serif font-bold text-slate-800 mb-6 flex items-center gap-3">
                  <i className="fa-solid fa-feather-pointed text-amber-500"></i> Timeless Epics
              </h3>
              <div className="flex overflow-x-auto pb-8 gap-6 no-scrollbar snap-x">
                  {classicBooks.map((book, i) => (
                      <div key={i} onClick={() => handleOpenBook(book)} className="min-w-[200px] snap-start group cursor-pointer">
                          <div className="aspect-[2/3] rounded-2xl overflow-hidden shadow-md mb-4 relative bg-slate-200">
                              <img src={book.cover} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={book.title} loading="lazy" />
                          </div>
                          <h4 className="font-bold text-slate-800 group-hover:text-amber-600 transition-colors truncate">{book.title}</h4>
                          <p className="text-xs text-slate-400">{book.author}</p>
                      </div>
                  ))}
              </div>
          </section>
      </div>

      {/* --- READER MODAL --- */}
      {readingBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/90 backdrop-blur-xl p-4 md:p-6 animate-in fade-in duration-300">
          <div className="bg-[#fcfbf9] w-full h-full max-w-6xl rounded-[2rem] shadow-2xl flex flex-col md:flex-row overflow-hidden relative">
            
            <button 
              onClick={handleCloseBook}
              className="absolute top-4 right-4 z-20 w-10 h-10 bg-black/5 hover:bg-black/10 rounded-full flex items-center justify-center text-slate-600 transition-colors"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>

            {/* Reader Sidebar */}
            <div className="hidden md:flex w-[320px] bg-[#f2efe9] p-8 flex-col border-r border-black/5 shrink-0">
               <div className="w-40 aspect-[2/3] rounded shadow-xl mx-auto mb-6">
                  <img src={readingBook.cover} className="w-full h-full object-cover" alt="Cover" />
               </div>
               <h2 className="text-center font-serif font-bold text-xl text-slate-800 mb-1">{readingBook.title}</h2>
               <p className="text-center text-sm text-slate-500 mb-8">{readingBook.author}</p>

               <div className="mt-auto bg-white p-4 rounded-xl shadow-sm border border-black/5">
                   <div className="flex items-center justify-between mb-4">
                       <button onClick={toggleAudio} className="w-10 h-10 rounded-full bg-slate-800 text-white flex items-center justify-center hover:bg-slate-700 transition-colors">
                           <i className={`fa-solid ${isPlaying ? 'fa-pause' : isAudioLoading ? 'fa-spinner fa-spin' : 'fa-play ml-0.5'}`}></i>
                       </button>
                       <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">AI Narrator</span>
                   </div>
                   <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                       <div className="h-full bg-slate-800 transition-all duration-300" style={{ width: `${audioProgress}%` }}></div>
                   </div>
               </div>
            </div>

            {/* Reader Content */}
            <div className="flex-1 overflow-y-auto relative scroll-smooth bg-[#fcfbf9]">
               {isLoadingContent ? (
                   <div className="absolute inset-0 flex flex-col items-center justify-center">
                       <i className="fa-solid fa-circle-notch fa-spin text-4xl text-slate-300 mb-4"></i>
                       <p className="font-serif italic text-slate-500">Retrieving manuscript from deep storage...</p>
                   </div>
               ) : contentError ? (
                   <div className="absolute inset-0 flex flex-col items-center justify-center">
                       <i className="fa-solid fa-triangle-exclamation text-rose-400 text-4xl mb-4"></i>
                       <p className="text-slate-600">Archival Error. Please try a different chapter.</p>
                   </div>
               ) : (
                   <div className="max-w-3xl mx-auto py-16 px-8 md:px-12">
                       {!isFullTextMode && (
                           <div className="mb-8 p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-start gap-3">
                               <i className="fa-solid fa-circle-info text-amber-500 mt-0.5"></i>
                               <div>
                                   <h4 className="text-xs font-bold text-amber-800 uppercase">Curated Summary Mode</h4>
                                   <p className="text-xs text-amber-700">The full text is currently restricted. You are viewing a detailed AI-curated summary with key excerpts.</p>
                               </div>
                           </div>
                       )}

                       <div className="text-center mb-12">
                           <span className="text-xs font-bold text-slate-400 uppercase tracking-[0.3em]">Chapter {readingBook.currentChapter}</span>
                           <h1 className="text-4xl font-serif font-bold text-slate-900 mt-2 mb-6">{readingBook.chapterTitle || readingBook.title}</h1>
                           <div className="w-16 h-1 bg-slate-900 mx-auto rounded-full"></div>
                       </div>

                       <div className="prose prose-lg prose-slate font-serif max-w-none leading-loose">
                           {readingBook.content?.split('\n').map((para: string, i: number) => (
                               para.trim() && <p key={i} className="mb-6">{para}</p>
                           ))}
                       </div>

                       <div className="mt-16 flex items-center justify-between pt-8 border-t border-black/5">
                           <button 
                                onClick={() => changeChapter('prev')}
                                disabled={readingBook.currentChapter <= 1}
                                className="flex items-center gap-2 text-slate-500 hover:text-slate-900 disabled:opacity-30 disabled:cursor-not-allowed font-bold text-sm transition-colors"
                           >
                               <i className="fa-solid fa-arrow-left"></i> Previous
                           </button>
                           <button 
                                onClick={() => changeChapter('next')}
                                className="flex items-center gap-2 text-slate-900 hover:text-indigo-600 font-bold text-sm transition-colors"
                           >
                               Next Chapter <i className="fa-solid fa-arrow-right"></i>
                           </button>
                       </div>
                   </div>
               )}
            </div>

          </div>
        </div>
      )}
    </div>
  );
};

export default Discover;
