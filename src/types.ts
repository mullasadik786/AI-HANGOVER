export interface GraphNode {
  id: string;
  label: string;
  type: string; // 'person' | 'location' | 'event' | 'preference' | 'item' | 'date' | 'concept'
  x?: number;
  y?: number;
  isNew?: boolean;
}

export interface GraphEdge {
  source: string;
  target: string;
  relation: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  mode: "stateless" | "cognee";
  timestamp: string;
  retrievedFacts?: string[];
}

export interface Translation {
  title: string;
  tagline: string;
  problemTitle: string;
  problemDesc: string;
  solutionTitle: string;
  solutionDesc: string;
  learnMore: string;
  enterMemoryPlaceholder: string;
  extractButton: string;
  extracting: string;
  successMemory: string;
  simulatedTime: string;
  wakeUpButton: string;
  wakingUp: string;
  statsTitle: string;
  activeContext: string;
  persistentMemorySize: string;
  chatPlaceholder: string;
  sendButton: string;
  modeStateless: string;
  modeCognee: string;
  statelessDesc: string;
  cogneeDesc: string;
  graphHeader: string;
  explainCogneeSearch: string;
  nodataText: string;
  sampleMemoriesTitle: string;
  howItWorksTitle: string;
}

export type LanguageCode =
  | "en"
  | "as"
  | "bn"
  | "brx"
  | "doi"
  | "gu"
  | "hi"
  | "kn"
  | "ks"
  | "kok"
  | "mai"
  | "ml"
  | "mni"
  | "mr"
  | "ne"
  | "or"
  | "pa"
  | "sa"
  | "sat"
  | "sd"
  | "ta"
  | "te"
  | "ur";

export interface LanguageInfo {
  code: LanguageCode;
  name: string;
  nativeName: string;
}
