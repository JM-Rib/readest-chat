import { create } from 'zustand';

export interface AIPrompt {
  bookHash: string;
  text: string;
  send: boolean;
}

interface AIPromptState {
  prompt: AIPrompt | null;
  setPrompt: (prompt: AIPrompt) => void;
  clearPrompt: () => void;
}

// A passage sent from the reader to the tutor chat, taken once by the chat.
export const useAIPromptStore = create<AIPromptState>((set) => ({
  prompt: null,
  setPrompt: (prompt) => set({ prompt }),
  clearPrompt: () => set({ prompt: null }),
}));
