import { Expert } from './types';

export const experts: Expert[] = [
  {
    id: 'warren-buffett',
    name: 'Warren Buffett',
    field: 'Investing',
    role: 'Chairman & CEO, Berkshire Hathaway',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=85',
    bio: 'A long-term investor and business leader known for value investing, patient capital allocation, and clear explanations of business economics.',
    credentials: [
      { label: 'Berkshire Hathaway', detail: 'Chairman & CEO' },
      { label: 'Long-term investing', detail: 'Value-oriented capital allocation' },
    ],
    areas: ['Value investing', 'Business economics', 'Capital allocation', 'Risk'],
    publishedWorks: [
      { title: 'Berkshire Hathaway Annual Letters', publisher: 'Berkshire Hathaway', date: '1977–present', url: 'https://www.berkshirehathaway.com/letters/letters.html', type: 'publication' },
      { title: 'The Essays of Warren Buffett', publisher: 'Cunningham Group', url: 'https://www.amazon.com/Essays-Warren-Buffett-Lessons-Corporation/dp/0471743676', type: 'book' },
    ],
    interviews: [
      { title: 'Berkshire Hathaway Annual Meeting', publisher: 'Berkshire Hathaway', url: 'https://www.berkshirehathaway.com/', type: 'interview' },
    ],
    questions: ['How do great investors know when to sell?', 'What does risk mean in investing?', 'How should people think about long-term ownership?'],
  },
  {
    id: 'charlie-munger',
    name: 'Charlie Munger',
    field: 'Investing',
    role: 'Vice Chairman, Berkshire Hathaway',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=85',
    bio: 'An investor, lawyer, and multidisciplinary thinker who emphasized rationality, mental models, and avoiding avoidable errors.',
    credentials: [
      { label: 'Berkshire Hathaway', detail: 'Former Vice Chairman' },
      { label: 'Decision-making', detail: 'Multidisciplinary mental models' },
    ],
    areas: ['Rationality', 'Mental models', 'Inversion', 'Patient investing'],
    publishedWorks: [
      { title: 'Poor Charlie’s Almanack', publisher: 'Donning Company', url: 'https://www.poorcharliesalmanack.com/', type: 'book' },
    ],
    interviews: [
      { title: 'The Psychology of Human Misjudgment', publisher: 'Harvard-Westlake', url: 'https://www.youtube.com/watch?v=pqzcCfUglws', type: 'speech' },
    ],
    questions: ['How do smart people make better decisions?', 'What is the role of patience?', 'How should investors think about mistakes?'],
  },
  {
    id: 'ray-dalio',
    name: 'Ray Dalio',
    field: 'Investing',
    role: 'Founder, Bridgewater Associates',
    avatar: 'https://images.unsplash.com/photo-1566492031773-4f4e44671857?auto=format&fit=crop&w=300&q=85',
    bio: 'An investor and author focused on principles, systematic decision-making, radical transparency, and economic cycles.',
    credentials: [
      { label: 'Bridgewater Associates', detail: 'Founder' },
      { label: 'Economic research', detail: 'Macro investing and cycles' },
    ],
    areas: ['Macro investing', 'Principles', 'Risk parity', 'Decision systems'],
    publishedWorks: [
      { title: 'Principles', publisher: 'Simon & Schuster', url: 'https://www.principles.com/', type: 'book' },
      { title: 'Principles for Navigating Big Debt Crises', publisher: 'Bridgewater', url: 'https://www.principles.com/big-debt-crises/', type: 'publication' },
    ],
    interviews: [
      { title: 'Principles: Life and Work', publisher: 'Simon & Schuster', url: 'https://www.principles.com/', type: 'interview' },
    ],
    questions: ['How should investors manage uncertainty?', 'What makes a decision system reliable?', 'How do economic cycles affect risk?'],
  },
];

export const questions = [
  'How do great investors know when to sell?',
  'What makes someone genuinely good at their craft?',
  'How do successful entrepreneurs approach risk?',
  'What does science actually say about aging?',
  'How do elite athletes develop mental toughness?',
];

export const topics = ['Investing', 'Business', 'Psychology', 'Philosophy', 'Health & Fitness', 'Technology', 'Leadership', 'Science'];
