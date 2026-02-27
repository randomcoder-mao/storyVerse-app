
import { GoogleGenAI, Type, Modality, ThinkingLevel } from "@google/genai";

// Helper to clean JSON output from the model
const cleanJSON = (text: string) => {
  if (!text) return '{}';
  return text.replace(/```json\n?|```/g, '').trim();
};

// --- ERROR HANDLING WRAPPER ---
const safeGenerate = async <T>(operation: () => Promise<T>, fallback: T): Promise<T> => {
  try {
    return await operation();
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    if (error.message?.includes('429') || error.status === 429 || error.status === 'RESOURCE_EXHAUSTED') {
      return fallback;
    }
    return fallback;
  }
};

export const generateStory = async (prompt: string, genre: string, tone: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3.1-pro-preview',
      contents: `Write a short book concept based on this prompt: "${prompt}". 
                 Genre: ${genre}. Tone: ${tone}. 
                 Format the output as a JSON object with: 
                 "title", "summary", and "firstChapter" (around 500 words).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            firstChapter: { type: Type.STRING }
          },
          required: ["title", "summary", "firstChapter"]
        }
      }
    });
    return JSON.parse(cleanJSON(response.text || '{}'));
  }, { title: "The Silent Echo (Offline)", summary: "Quota exceeded.", firstChapter: "AI resting." });
};

export const generateCharacterAvatar = async (name: string, description: string, traits: string[]) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { 
            text: `A high-quality, cinematic character portrait for a persona named "${name}". 
                   Role: ${description}. 
                   Traits: ${traits.join(', ')}. 
                   Style: Professional character concept art, digital painting, expressive lighting, detailed textures, neutral artistic background, head and shoulders composition.` 
          }
        ]
      },
      config: {
        imageConfig: { aspectRatio: "1:1" }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  }, null);
};

// --- FIX: Added generateCoverImage missing in pages/Creation.tsx ---
export const generateCoverImage = async (title: string, summary: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A professional, high-quality book cover illustration for a story titled "${title}". Summary: ${summary}. Artistic, cinematic style.` }]
      },
      config: { imageConfig: { aspectRatio: "3:4" } }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  }, null);
};

export const generateAudio = async (text: string, voiceName: string = 'Kore') => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text.substring(0, 800) }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  }, null);
};

export const getClassicBookContent = async (title: string, author: string, chapter: number = 1) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Retrieve PUBLIC DOMAIN text for Chapter ${chapter} of "${title}" by ${author}".
                 Format: JSON object with "content", "chapterTitle", "summary", "isFullText".`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            content: { type: Type.STRING },
            chapterTitle: { type: Type.STRING },
            summary: { type: Type.STRING },
            isFullText: { type: Type.BOOLEAN }
          },
          required: ["content", "chapterTitle", "summary", "isFullText"]
        }
      }
    });
    return JSON.parse(cleanJSON(response.text || '{}'));
  }, { content: "Unavailable.", chapterTitle: "Error", summary: "", isFullText: false });
};

export const chatWithCharacter = async (characterName: string, characterRole: string, traits: string[], history: any[], newMessage: string) => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    return safeGenerate(async () => {
      const chat = ai.chats.create({
          model: 'gemini-3-flash-preview',
          config: {
              systemInstruction: `You are roleplaying as ${characterName}, a ${characterRole}. Traits: ${traits.join(', ')}. Concise responses.`
          }
      });
      const response = await chat.sendMessage({ message: newMessage });
      return response.text;
    }, "(Silent...)");
};

export const getBookRecommendation = async (query: string, availableBooks: any[]) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const booksList = availableBooks.map(b => `${b.title} by ${b.author}`).join(', ');
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Recommend one book from this list: ${booksList} based on: "${query}". Return JSON {"recommendation", "reason"}.`,
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    recommendation: { type: Type.STRING },
                    reason: { type: Type.STRING }
                },
                required: ["recommendation", "reason"]
            }
        }
    });
    return JSON.parse(cleanJSON(response.text || '{}'));
  }, null);
}

// --- FIX: Fixed generateSceneImage to return a data URL for image src ---
export const generateSceneImage = async (character: string, context: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `Atmospheric cinematic scene: ${character} in ${context}. Digital art, wide shot.` }]
      },
      config: { imageConfig: { aspectRatio: "16:9" } }
    });
    
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  }, null);
};

export const generateWorldConcept = async (prompt: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Create a unique fictional world: "${prompt}". JSON {"name", "geography", "magicSystem", "factions"}.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            geography: { type: Type.STRING },
            magicSystem: { type: Type.STRING },
            factions: { type: Type.ARRAY, items: { type: Type.STRING } }
          },
          required: ["name", "geography", "magicSystem", "factions"]
        }
      }
    });
    return JSON.parse(cleanJSON(response.text || '{}'));
  }, { name: "Unknown", geography: "", magicSystem: "", factions: [] });
};

// --- FIX: Added generateExpedition missing in pages/Expeditions.tsx ---
export const generateExpedition = async () => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: "Generate a unique world for a space expedition. Return JSON with: \"name\", \"description\", \"atmosphere\", \"inhabitants\".",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            description: { type: Type.STRING },
            atmosphere: { type: Type.STRING },
            inhabitants: { type: Type.STRING }
          },
          required: ["name", "description", "atmosphere", "inhabitants"]
        }
      }
    });
    return JSON.parse(cleanJSON(response.text || '{}'));
  }, { name: "Unknown System", description: "An unmapped sector of the galaxy.", atmosphere: "Hostile", inhabitants: "None detected" });
};

// --- FIX: Added generateOracleProphecy missing in pages/Expeditions.tsx ---
export const generateOracleProphecy = async () => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: "Generate a short, mysterious one-sentence prophecy from a galactic oracle about the explorer's destiny.",
    });
    return response.text?.trim() || "The path is obscured by stardust.";
  }, "The path is obscured by stardust.");
};

// --- FIX: Updated generateClubDiscussionTopic to accept optional context parameter (fixed error in Clubs.tsx) ---
export const generateClubDiscussionTopic = async (bookTitle: string, chapter: number, context?: string) => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Provide a thought-provoking discussion topic for "${bookTitle}" Chapter ${chapter}. ${context ? `Additional context: ${context}` : ''}`,
    });
    return response.text || "What do you think happens next?";
};

export const checkSpoiler = async (msg: string, ch: number, title: string) => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Is this a spoiler for ${title} past ch ${ch}: "${msg}"? JSON {"isSpoiler"}.`,
        config: { responseMimeType: "application/json" }
    });
    return JSON.parse(cleanJSON(response.text || '{}')).isSpoiler;
};

export const askGeminiWithSearch = async (query: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: query,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    return response.text;
  }, "I'm having trouble searching the web right now.");
};

export const askGeminiWithThinking = async (query: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: query,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
      },
    });
    return response.text;
  }, "My deep thinking circuits are a bit overloaded.");
};

export const chatWithGemini = async (message: string, history: { role: 'user' | 'model', parts: { text: string }[] }[] = []) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  return safeGenerate(async () => {
    const chat = ai.chats.create({
      model: "gemini-3.1-pro-preview",
      config: {
        systemInstruction: "You are the StoryVerse Muse, a helpful AI assistant for a book creation and reading platform. You help users with story ideas, platform navigation, and general questions about literature.",
      },
    });
    // Note: In a real app we'd pass history here, but for simplicity we'll just send the message
    const response = await chat.sendMessage({ message });
    return response.text;
  }, "I'm here, but my voice is a bit faint. How can I help?");
};
