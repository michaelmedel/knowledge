export type ExpertCredential = {
  label: string;
  detail: string;
};

export type Source = {
  title: string;
  publisher: string;
  date?: string;
  url: string;
  type: 'book' | 'interview' | 'publication' | 'speech';
};

export type Expert = {
  id: string;
  name: string;
  field: string;
  role: string;
  avatar: string;
  bio: string;
  credentials: ExpertCredential[];
  areas: string[];
  publishedWorks: Source[];
  interviews: Source[];
  questions: string[];
};

export type ExpertAnswer = {
  id: string;
  person: string;
  profession: string;
  answer: string;
  answerType: 'quotation' | 'paraphrase';
  workTitle?: string;
  workType?: 'article' | 'essay' | 'book' | 'interview' | 'research' | 'podcast' | 'video' | 'speech' | 'publication';
  creatorPortraitUrl?: string;
  relevanceContext?: string;
  completeAnswer?: {
    format: 'recipe' | 'instructions' | 'explanation' | 'recommendation' | 'experience' | 'general';
    summary: string;
    ingredients: { text: string; evidence: string }[];
    instructions: { text: string; evidence: string }[];
    tips: { text: string; evidence: string }[];
    cautions: { text: string; evidence: string }[];
    timing: { text: string; evidence: string }[];
    missingInformation: string[];
  };
  sourceDocument?: {
    title: string;
    content: string;
    truncated: boolean;
    limitation: string | null;
  };
  source: {
    title: string;
    publisher: string;
    url: string;
    publishedDate: string | null;
  };
};

export type SearchResponse = {
  query: string;
  provider: 'Tavily';
  answer: ExpertAnswer | null;
};

export type ResearchAction = 'more_info' | 'perspectives' | 'additional_sources';

export type SavedItem = {
  id: string;
  kind: 'search-result' | 'profile';
  title: string;
  subtitle: string;
  sourceUrl?: string;
  expertId?: string;
};

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  state?: 'loading' | 'complete' | 'error';
  query?: string;
  context?: string;
  expertAnswer?: ExpertAnswer;
};

export type Conversation = {
  id: string;
  title: string;
  messages: ChatMessage[];
  saved: boolean;
  updatedAt: number;
};
