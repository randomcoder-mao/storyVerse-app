
import React, { useState, useEffect } from 'react';
import { DiscoveredWorld } from '../types';
import { generateExpedition, generateSceneImage, generateOracleProphecy } from '../geminiService';

interface ExpeditionsProps {
  onDiscoverWorld: (world: DiscoveredWorld) => void;
  discoveredWorlds: DiscoveredWorld[];
}

const Expeditions: React.FC<ExpeditionsProps> = ({ onDiscoverWorld, discoveredWorlds }) => {
  const [currentWorld, setCurrentWorld] = useState<DiscoveredWorld | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [oracleProphecy, setOracleProphecy] = useState<string>('');
  const [loadingProphecy, setLoadingProphecy] = useState(false);
  const [visualizing, setVisualizing] = useState(false);

  // Load daily prophecy on mount
  useEffect(() => {
    const fetchOracle = async () => {
        setLoadingProphecy(true);
        try {
            const prop = await generateOracleProphecy();
            setOracleProphecy(prop || "The stars are silent today.");
        } catch(e) { console.error(e); }
        finally { setLoadingProphecy(false); }
    };
    fetchOracle();
  }, []);

  const handleJump = async () => {
    setIsScanning(true);
    setCurrentWorld(null);
    try {
        // 1. Generate Concept
        const worldData = await generateExpedition();
        
        // 2. Start Visualizing (Parallel or Sequential)
        // We'll do sequential for better UI feedback
        setVisualizing(true);
        const imageBase64 = await generateSceneImage(
            worldData.name, 
            `${worldData.description}. Atmosphere: ${worldData.atmosphere}.`
        );
        
        const newWorld: DiscoveredWorld = {
            id: Date.now().toString(),
            name: worldData.name,
            description: worldData.description,
            atmosphere: worldData.atmosphere,
            inhabitants: worldData.inhabitants,
            image: imageBase64 || '', // Fallback or placeholder could be used
            discoveredDate: new Date().toISOString()
        };

        setCurrentWorld(newWorld);
    } catch (e) {
        console.error("Jump failed", e);
    } finally {
        setIsScanning(false);
        setVisualizing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white font-sans pb-20 md:pt-16 relative overflow-hidden">
      
      {/* Dynamic Background */}
      <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20 animate-pulse"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-600/10 rounded-full blur-[150px]"></div>
      </div>

      <div className="max-w-6xl mx-auto px-6 relative z-10 pt-8">
        
        {/* Header / Oracle */}
        <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-6">
            <div>
                <div className="flex items-center gap-2 text-cyan-400 font-bold uppercase tracking-[0.2em] text-xs mb-2">
                    <i className="fa-solid fa-satellite-dish"></i> Deep Space Scanner
                </div>
                <h1 className="text-4xl md:text-5xl font-serif font-bold leading-tight">Expeditions</h1>
                <p className="text-slate-400 mt-2">Chart the unknown sectors of the StoryVerse.</p>
            </div>

            <div className="bg-white/5 border border-white/10 p-4 rounded-xl max-w-md w-full backdrop-blur-md">
                <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">
                        <i className="fa-solid fa-eye mr-1"></i> The Oracle's Whisper
                    </span>
                    {loadingProphecy && <i className="fa-solid fa-spinner fa-spin text-slate-500"></i>}
                </div>
                <p className="font-serif italic text-lg text-slate-200 leading-relaxed">
                    "{oracleProphecy}"
                </p>
            </div>
        </div>

        {/* Main Interface */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[600px]">
            
            {/* Viewport (2 Cols) */}
            <div className="lg:col-span-2 relative bg-black/50 rounded-3xl border border-white/10 shadow-2xl overflow-hidden flex flex-col">
                {/* HUD Overlay */}
                <div className="absolute top-0 left-0 right-0 p-6 flex justify-between z-20 bg-gradient-to-b from-black/80 to-transparent">
                    <div className="flex gap-4">
                        <div className="px-3 py-1 rounded bg-red-500/20 text-red-400 border border-red-500/30 text-xs font-bold font-mono">
                            SECTOR: {Math.floor(Math.random() * 9000) + 1000}
                        </div>
                        {currentWorld && (
                            <div className="px-3 py-1 rounded bg-green-500/20 text-green-400 border border-green-500/30 text-xs font-bold font-mono animate-pulse">
                                SIGNAL LOCKED
                            </div>
                        )}
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 relative flex items-center justify-center">
                    {isScanning ? (
                        <div className="text-center space-y-4">
                            <div className="w-24 h-24 border-4 border-cyan-500/30 border-t-cyan-400 rounded-full animate-spin mx-auto"></div>
                            <h3 className="text-xl font-bold text-cyan-300 animate-pulse">
                                {visualizing ? "Visualizing Terrain..." : "Triangulating Coordinates..."}
                            </h3>
                        </div>
                    ) : currentWorld ? (
                        <div className="absolute inset-0">
                            {currentWorld.image ? (
                                <img src={currentWorld.image} className="w-full h-full object-cover animate-in fade-in duration-1000" alt="World" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-slate-800">
                                    <span className="text-slate-500">Visual Feed Corrupted</span>
                                </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent"></div>
                            
                            <div className="absolute bottom-0 left-0 right-0 p-8 pb-10">
                                <h2 className="text-4xl font-serif font-bold mb-2 text-white shadow-black drop-shadow-lg">{currentWorld.name}</h2>
                                <p className="text-lg text-slate-200 max-w-2xl leading-relaxed shadow-black drop-shadow-md mb-4">{currentWorld.description}</p>
                                <div className="flex flex-wrap gap-3">
                                    <span className="px-3 py-1 bg-white/10 backdrop-blur border border-white/20 rounded-full text-xs font-bold uppercase tracking-wider">
                                        Atmosphere: {currentWorld.atmosphere}
                                    </span>
                                    <span className="px-3 py-1 bg-white/10 backdrop-blur border border-white/20 rounded-full text-xs font-bold uppercase tracking-wider">
                                        Inhabitants: {currentWorld.inhabitants}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center opacity-50">
                            <i className="fa-solid fa-globe text-6xl mb-4 text-slate-600"></i>
                            <p className="font-mono text-sm">SYSTEM IDLE. AWAITING INPUT.</p>
                        </div>
                    )}
                </div>

                {/* Controls */}
                <div className="p-4 bg-slate-900/80 backdrop-blur border-t border-white/10 flex justify-center gap-4">
                    <button 
                        onClick={handleJump}
                        disabled={isScanning}
                        className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold text-sm tracking-wide shadow-lg shadow-cyan-500/30 transition-all hover:scale-105 disabled:opacity-50 disabled:scale-100"
                    >
                        {currentWorld ? "Jump to Next System" : "Initiate Jump"}
                    </button>
                    {currentWorld && (
                        <button 
                            onClick={() => onDiscoverWorld(currentWorld)}
                            className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm tracking-wide shadow-lg shadow-indigo-500/30 transition-all hover:scale-105"
                        >
                            <i className="fa-solid fa-flag mr-2"></i> Claim World
                        </button>
                    )}
                </div>
            </div>

            {/* Sidebar Stats */}
            <div className="bg-slate-800/50 rounded-3xl border border-white/5 p-6 flex flex-col">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Star Chart</h3>
                
                <div className="flex-1 overflow-y-auto space-y-4 custom-scrollbar pr-2">
                    {discoveredWorlds.length > 0 ? discoveredWorlds.slice().reverse().map(world => (
                        <div key={world.id} className="p-4 bg-white/5 rounded-xl border border-white/5 hover:bg-white/10 transition-colors cursor-pointer group">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="w-10 h-10 rounded-lg bg-slate-700 overflow-hidden">
                                    {world.image && <img src={world.image} className="w-full h-full object-cover" alt="Thumb" />}
                                </div>
                                <div>
                                    <h4 className="font-bold text-sm text-slate-200 group-hover:text-cyan-400 transition-colors">{world.name}</h4>
                                    <span className="text-[10px] text-slate-500">{new Date(world.discoveredDate).toLocaleDateString()}</span>
                                </div>
                            </div>
                        </div>
                    )) : (
                        <div className="text-center py-10 text-slate-600 text-sm">
                            No worlds charted yet.
                        </div>
                    )}
                </div>

                <div className="mt-6 pt-6 border-t border-white/5">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-xs text-slate-400">Total Discoveries</span>
                        <span className="text-xl font-bold text-white">{discoveredWorlds.length}</span>
                    </div>
                    <div className="w-full h-1 bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-cyan-500" style={{ width: `${Math.min(discoveredWorlds.length * 5, 100)}%` }}></div>
                    </div>
                </div>
            </div>

        </div>
      </div>
    </div>
  );
};

export default Expeditions;
