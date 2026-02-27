
import React, { useState, useEffect } from 'react';
import { AppSection, UserProfile, Book, Quest, Character, DiscoveredWorld } from './types';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Creation from './pages/Creation';
import VirtualClub from './pages/VirtualClub';
import Clubs from './pages/Clubs';
import Profile from './pages/Profile';
import Discover from './pages/Discover';
import AIChatBot from './components/AIChatBot';

const App: React.FC = () => {
  const [currentSection, setCurrentSection] = useState<AppSection>(AppSection.HOME);
  const [musePrompt, setMusePrompt] = useState<string>(''); 
  const [activeBookId, setActiveBookId] = useState<string | null>(null); // Shared state for book navigation
  
  const [user, setUser] = useState<UserProfile>({
    name: 'Alex Verse',
    avatar: 'https://picsum.photos/seed/alex/200/200',
    readingXP: 450,
    creationXP: 320,
    level: 12,
    badges: ['Early Settler', 'First Forge', 'Star Navigator'],
    completedQuestIds: [],
    birthday: '',
    streak: 5,
    lastVisit: new Date().toISOString(),
    chartedWorlds: []
  });
  const [books, setBooks] = useState<Book[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  
  const [quests, setQuests] = useState<Quest[]>([
    { id: 'q-read', title: 'Read 15 minutes', description: 'Immerse yourself in a story', xpReward: 10, isCompleted: false, type: 'reading' },
    { id: 'q-create', title: 'Generate a chapter', description: 'Forge a new world seed', xpReward: 25, isCompleted: false, type: 'creation' },
    { id: 'q-social', title: 'Join a Discussion', description: 'Post in a Book Club', xpReward: 50, isCompleted: false, type: 'social' }
  ]);

  // Load saved data
  useEffect(() => {
    const savedBooks = localStorage.getItem('storyverse_books');
    if (savedBooks) {
      setBooks(JSON.parse(savedBooks));
    }
    const savedUser = localStorage.getItem('storyverse_user');
    if (savedUser) {
      const u = JSON.parse(savedUser);
      setUser(u);
    }
    const savedQuests = localStorage.getItem('storyverse_quests');
    if (savedQuests) {
      setQuests(JSON.parse(savedQuests));
    }
    const savedCharacters = localStorage.getItem('storyverse_characters');
    if (savedCharacters) {
      setCharacters(JSON.parse(savedCharacters));
    }
  }, []);

  // Persist user and quest data
  useEffect(() => {
    localStorage.setItem('storyverse_user', JSON.stringify(user));
    localStorage.setItem('storyverse_quests', JSON.stringify(quests));
    localStorage.setItem('storyverse_characters', JSON.stringify(characters));
  }, [user, quests, characters]);

  const handleUpdateUser = (updatedUser: UserProfile) => {
    setUser(updatedUser);
  };

  const handleUpdateBook = (updatedBook: Book) => {
    const updatedBooks = books.map(b => b.id === updatedBook.id ? updatedBook : b);
    setBooks(updatedBooks);
    localStorage.setItem('storyverse_books', JSON.stringify(updatedBooks));
  };

  const handleAddCharacter = (newCharacter: Character) => {
    setCharacters(prev => {
        const index = prev.findIndex(c => c.id === newCharacter.id);
        if (index >= 0) {
            const updated = [...prev];
            updated[index] = newCharacter;
            return updated;
        }
        return [...prev, newCharacter];
    });
    
    const exists = characters.some(c => c.id === newCharacter.id);
    if (!exists) {
        setUser(prev => ({
        ...prev,
        creationXP: prev.creationXP + 15
        }));
    }
  };

  const handleCompleteQuest = (questId: string) => {
    const quest = quests.find(q => q.id === questId);
    if (!quest || quest.isCompleted) return;

    setQuests(prev => prev.map(q => q.id === questId ? { ...q, isCompleted: true } : q));
    
    setUser(prev => {
      const isReading = quest.type === 'reading';
      const newReadingXP = isReading ? prev.readingXP + quest.xpReward : prev.readingXP;
      const newCreationXP = !isReading ? prev.creationXP + quest.xpReward : prev.creationXP;
      const totalXP = newReadingXP + newCreationXP;
      
      return {
        ...prev,
        readingXP: newReadingXP,
        creationXP: newCreationXP,
        level: Math.floor(totalXP / 100) + 1,
        completedQuestIds: [...prev.completedQuestIds, questId]
      };
    });
  };

  const handleBookCreated = (newBook: Book) => {
    const updatedBooks = [newBook, ...books];
    setBooks(updatedBooks);
    localStorage.setItem('storyverse_books', JSON.stringify(updatedBooks));
    
    setUser(prev => {
      const newXP = prev.creationXP + newBook.xpValue;
      return {
        ...prev,
        creationXP: newXP,
        level: Math.floor((prev.readingXP + newXP) / 100) + 1
      };
    });
    handleCompleteQuest('q-create');
    setCurrentSection(AppSection.HOME);
    setMusePrompt(''); 
  };

  const handleStartMuse = (prompt: string) => {
    setMusePrompt(prompt);
    setCurrentSection(AppSection.CREATION);
  };

  const handleOpenBook = (bookId: string) => {
    setActiveBookId(bookId);
    setCurrentSection(AppSection.DISCOVER);
  };

  const renderSection = () => {
    switch (currentSection) {
      case AppSection.HOME:
        return (
          <Home 
            user={user} 
            books={books} 
            onNavigate={setCurrentSection} 
            quests={quests} 
            onCompleteQuest={handleCompleteQuest}
            onStartMuse={handleStartMuse}
            onOpenBook={handleOpenBook}
          />
        );
      case AppSection.CREATION:
        return <Creation onBookCreated={handleBookCreated} initialPrompt={musePrompt} />;
      case AppSection.HOLODECK:
        return <VirtualClub books={books} user={user} characters={characters} />;
      case AppSection.CLUBS:
        return <Clubs user={user} onOpenBook={handleOpenBook} />;
      case AppSection.PROFILE:
        return <Profile 
          user={user} 
          books={books} 
          characters={characters}
          onNavigate={setCurrentSection} 
          onUpdateUser={handleUpdateUser} 
          onUpdateBook={handleUpdateBook}
          onAddCharacter={handleAddCharacter}
          onOpenBook={handleOpenBook}
        />;
      case AppSection.DISCOVER:
        return <Discover 
          books={books} 
          onNavigate={setCurrentSection} 
          activeBookId={activeBookId}
          onClearActiveBook={() => setActiveBookId(null)}
        />;
      default:
        return <Home user={user} books={books} onNavigate={setCurrentSection} quests={quests} onCompleteQuest={handleCompleteQuest} onStartMuse={handleStartMuse} onOpenBook={handleOpenBook} />;
    }
  };

  return (
    <div className="min-h-screen pb-16 md:pb-0 md:pt-4">
      <Navbar currentSection={currentSection} onNavigate={setCurrentSection} user={user} />
      <main className="transition-all duration-300">
        {renderSection()}
      </main>
      <AIChatBot />
    </div>
  );
};

export default App;
