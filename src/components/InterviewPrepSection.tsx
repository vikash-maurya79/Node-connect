import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { INTERVIEW_PREP_BANK } from '../utils/interviewPrepData';

export function InterviewPrepSection() {
  const [track, setTrack] = useState<'All' | 'Technical' | 'System Design' | 'HR & Behavioral'>('All');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(INTERVIEW_PREP_BANK[0]?.id || null);

  const filtered = INTERVIEW_PREP_BANK.filter((item) => {
    if (track !== 'All' && item.track !== track) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.question.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.guidance.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#2b6ad0]">
            <BookOpen className="h-4 w-4" />
            <span>Interview Preparation</span>
          </div>
          <h2 className="mt-1 text-xl font-bold text-[#061e47]">
            Technical & HR Question Bank
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Review high-signal questions and structured answering frameworks before your session.
          </p>
        </div>

        <div className="relative w-full md:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label="Search preparation questions"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search React, SQL, STAR..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
        {(['All', 'Technical', 'System Design', 'HR & Behavioral'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setTrack(tab)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              track === tab
                ? 'bg-white text-[#061e47] shadow-sm'
                : 'text-slate-600 hover:text-[#061e47]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="mt-5 divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            No preparation questions match your search.
          </p>
        ) : (
          filtered.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id} className="bg-white">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full px-5 py-4 flex items-start justify-between gap-4 text-left hover:bg-[#f4f8fe] transition-colors"
                >
                  <div>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-semibold text-[#1f4591]">{item.track}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.topic}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.difficulty}</span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-[#061e47]">{item.question}</p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-slate-500 shrink-0 mt-1" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-slate-500 shrink-0 mt-1" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-1 bg-[#f4f8fe]/70 text-sm text-slate-700 leading-relaxed border-t border-slate-100">
                    <span className="font-semibold text-[#061e47]">Expected Approach: </span>
                    {item.guidance}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
