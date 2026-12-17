export interface PrepQuestion {
  id: string;
  track: 'Technical' | 'System Design' | 'HR & Behavioral';
  topic: string;
  difficulty: 'Core' | 'Intermediate' | 'Advanced';
  question: string;
  guidance: string;
}

export const INTERVIEW_PREP_BANK: PrepQuestion[] = [
  {
    id: 'prep-1',
    track: 'Technical',
    topic: 'React & State Architecture',
    difficulty: 'Intermediate',
    question: 'How do you prevent stale closures and race conditions when fetching data inside React hooks?',
    guidance:
      'Use an AbortController inside useEffect cleanup or track request sequence IDs so superseded responses cannot overwrite newer state.',
  },
  {
    id: 'prep-2',
    track: 'Technical',
    topic: 'Node.js & Event Loop',
    difficulty: 'Core',
    question: 'Explain the difference between process.nextTick(), microtasks (Promise.then), and setImmediate().',
    guidance:
      'process.nextTick drains before the microtask queue after the current operation, Promises run immediately before moving to the next event loop phase, and setImmediate runs in the check phase.',
  },
  {
    id: 'prep-3',
    track: 'Technical',
    topic: 'MongoDB Indexing',
    difficulty: 'Intermediate',
    question: 'When should you build a compound index in MongoDB, and how does the ESR (Equality, Sort, Range) rule apply?',
    guidance:
      'Order compound index fields with Equality predicates first, Sort keys second, and Range filters last to minimize scanned index entries.',
  },
  {
    id: 'prep-4',
    track: 'System Design',
    topic: 'Real-Time Video & Signaling',
    difficulty: 'Advanced',
    question: 'How does WebRTC establish a peer-to-peer connection behind NATs, and when is a TURN relay required?',
    guidance:
      'Peers exchange SDP offers/answers via signaling (Socket.IO), gather ICE candidates using STUN to discover public mappings, and fall back to TURN when symmetric NATs block direct UDP/TCP traversal.',
  },
  {
    id: 'prep-5',
    track: 'System Design',
    topic: 'Rate Limiting',
    difficulty: 'Intermediate',
    question: 'Compare Token Bucket and Sliding Window Log rate limiters for a multi-instance Express API.',
    guidance:
      'Token Bucket allows short bursts cleanly using an atomic Redis Lua script, while Sliding Window Log offers strict boundary accuracy at higher memory cost.',
  },
  {
    id: 'prep-6',
    track: 'HR & Behavioral',
    topic: 'Conflict Resolution',
    difficulty: 'Core',
    question: 'Tell me about a time you disagreed with a senior engineer or product lead on an architectural choice.',
    guidance:
      'Structure your answer with Situation, Task, Action, Result (STAR). Emphasize data-driven trade-offs, active listening, and alignment on measurable user outcomes.',
  },
  {
    id: 'prep-7',
    track: 'HR & Behavioral',
    topic: 'Ownership Under Pressure',
    difficulty: 'Core',
    question: 'Describe a production incident you owned from detection through post-mortem.',
    guidance:
      'Highlight rapid mitigation, clear stakeholder communication, root-cause analysis without blame, and automated safeguards added afterward.',
  },
];
