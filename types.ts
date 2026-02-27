
export interface Book {
  id: string;
  title: string;
  author: string;
  genre: string;
  summary: string;
  content: string;
  coverImage?: string;
  audioUrl?: string;
  creationDate: string;
  xpValue: number;
}

export interface Character {
  id: string;
  name: string;
  role: string; // e.g., Protagonist, Antagonist, Sidekick
  description: string; // Visual description
  traits: string[]; // e.g., Brave, Scarred, Witty
  avatar?: string;
}

export interface WorldConcept {
  name: string;
  geography: string;
  magicSystem: string;
  factions: string[];
}

export interface DiscoveredWorld {
    id: string;
    name: string;
    description: string;
    atmosphere: string; // e.g., "Toxic", "Magical", "Industrial"
    inhabitants: string;
    image: string;
    discoveredDate: string;
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  isCompleted: boolean;
  type: 'reading' | 'creation' | 'exploration' | 'social';
}

export interface UserProfile {
  name: string;
  avatar: string;
  readingXP: number;
  creationXP: number;
  level: number;
  badges: string[];
  completedQuestIds: string[];
  birthday?: string; // Format: YYYY-MM-DD
  streak: number;
  lastVisit: string;
  chartedWorlds?: DiscoveredWorld[];
}

export interface Club {
    id: string;
    name: string;
    bookId: string; // ID of the book being read
    bookTitle: string;
    bookCover: string;
    memberCount: number;
    currentChapter: number; // Group progress
    nextSession: string; // ISO Date
    type: 'VR' | 'AR' | 'Text';
    tags: string[];
}

export interface ClubMessage {
  id: string;
  user: string;
  avatar: string;
  text: string;
  timestamp: string;
  isAI?: boolean;
  isSpoiler?: boolean;
  chapterRef?: number;
}

export enum AppSection {
  HOME = 'home',
  CREATION = 'creation',
  HOLODECK = 'holodeck', // Renamed from VIRTUAL_CLUB to avoid confusion
  CLUBS = 'clubs',       // New Social Clubs
  PROFILE = 'profile',
  DISCOVER = 'discover'
}
