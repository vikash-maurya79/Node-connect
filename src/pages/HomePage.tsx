import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Image as ImageIcon,
  MessageSquare,
  MonitorUp,
  ShieldCheck,
  Users,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MainLayout } from '../layouts/MainLayout';

export function HomePage() {
  const { user } = useAuth();

  return (
    <MainLayout>
      {/* Hero Section */}
      <section className="bg-[#061e47] text-white border-b border-[#1f4591]/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-semibold text-[#68a4f1] tracking-wide mb-4">
                Connecting Talent with Opportunities.
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] text-balance">
                Connect. Interview. Grow.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-200 leading-relaxed max-w-xl">
                Node-Connect brings interviewers and aspiring professionals together through seamless video interviews and a collaborative community.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-6 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Start Connecting</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/community"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#68a4f1]/50 hover:border-[#68a4f1] hover:bg-[#1f4591]/40 px-6 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Community</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] sm:min-h-[340px] rounded-xl overflow-hidden border border-[#2b6ad0]/40 bg-[#1f4591]/20">
                <img
                  src="/src/assets/images/hero_video_interview_1797481023705.jpg"
                  alt="Senior engineer conducting a remote technical video interview on Node-Connect"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#061e47]/90 via-[#061e47]/40 to-transparent p-6">
                  <p className="text-sm font-medium text-white">
                    Peer-to-peer WebRTC interviews paired with persistent room messaging
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: How Node-Connect Works */}
      <section className="bg-white py-16 lg:py-20 border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#061e47] tracking-tight">
              How Node-Connect Works
            </h2>
            <p className="mt-2.5 text-base text-slate-600">
              Three direct steps from account creation to structured live video interviews.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="rounded-xl border border-slate-200 bg-[#f4f8fe] p-6">
              <span className="font-mono text-sm font-semibold text-[#2b6ad0]">01</span>
              <h3 className="mt-3 text-lg font-semibold text-[#061e47]">
                Choose Your Role & Profile
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Register as an Interviewer or Interviewee. Build your technical profile with skills, work history, areas of expertise, or a downloadable resume.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#f4f8fe] p-6">
              <span className="font-mono text-sm font-semibold text-[#2b6ad0]">02</span>
              <h3 className="mt-3 text-lg font-semibold text-[#061e47]">
                Schedule & Share Room IDs
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Interviewers create sessions with required skills, date, and duration. Every interview automatically receives a unique authorized room ID.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#f4f8fe] p-6">
              <span className="font-mono text-sm font-semibold text-[#2b6ad0]">03</span>
              <h3 className="mt-3 text-lg font-semibold text-[#061e47]">
                Interview Live & Collaborate
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Join the WebRTC video room with screen sharing and real-time text and image messaging, then share insights with the wider community.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 & 3: Video Interview Features & Real-Time Messaging */}
      <section className="bg-[#f4f8fe] py-16 lg:py-20 border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-7 sm:p-8">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#1f4591] text-white mb-5">
              <Video className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#061e47]">
              Video Interview Features
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              Engineered on WebRTC peer-to-peer streams and Socket.IO signaling so interviewers and candidates connect directly with low latency.
            </p>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-slate-100">
              <div className="flex items-start gap-3">
                <MonitorUp className="h-5 w-5 text-[#2b6ad0] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[#061e47]">Instant Screen Sharing</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Walk through codebases, architecture diagrams, or system designs live.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <CalendarClock className="h-5 w-5 text-[#2b6ad0] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-[#061e47]">Session Timer & Controls</h3>
                  <p className="mt-1 text-xs text-slate-600">
                    Toggle microphone, camera, and full-screen view while tracking elapsed interview time.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#1f4591] bg-[#061e47] text-white p-7 sm:p-8">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#2b6ad0] text-white mb-5">
              <MessageSquare className="h-5 w-5" />
            </div>
            <h2 className="font-display text-2xl font-bold">Real-Time Messaging</h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed">
              A persistent side messaging window stays open beside your video feed throughout the interview.
            </p>
            <ul className="mt-6 space-y-3 text-sm text-slate-200 pt-6 border-t border-[#1f4591]">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#68a4f1] shrink-0" />
                <span>Send coding prompts, links, and follow-up notes without leaving the call</span>
              </li>
              <li className="flex items-center gap-2.5">
                <ImageIcon className="h-4 w-4 text-[#68a4f1] shrink-0" />
                <span>Preview and share architecture diagrams or whiteboard images inline</span>
              </li>
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#68a4f1] shrink-0" />
                <span>Room-authorized history synced cleanly with delivery indicators</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Section 4: Community Discussions */}
      <section className="bg-white py-16 lg:py-20 border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/feature_community_collab_1797481024366.jpg"
                  alt="Software professionals discussing technical interview notes together"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#68a4f1]/20 text-[#1f4591] mb-4">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#061e47] tracking-tight">
                Community Discussions & Company Experiences
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Read firsthand interview breakdowns from Google, Amazon, Microsoft, TCS, Infosys, and Stripe. Filter by company, job role, or question category, and join nested discussions with active interviewers.
              </p>
              <div className="mt-6 flex flex-wrap gap-3 text-xs font-medium text-[#1f4591]">
                <span>Interview Experience</span>
                <span aria-hidden="true" className="text-slate-300">/</span>
                <span>Company Reviews</span>
                <span aria-hidden="true" className="text-slate-300">/</span>
                <span>Technical Questions</span>
                <span aria-hidden="true" className="text-slate-300">/</span>
                <span>Coding Rounds</span>
              </div>
              <div className="mt-7">
                <Link
                  to="/community"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2b6ad0] hover:bg-[#1f4591] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  <span>Browse Community Feed</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5 & 6: Interview Preparation + Why Choose Node-Connect */}
      <section className="bg-[#f4f8fe] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="rounded-xl border border-slate-200 bg-white p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#2b6ad0] mb-2">
                <BookOpen className="h-4 w-4" />
                <span>Interview Preparation</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#061e47]">
                Structured Technical & HR Question Bank
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
                Interviewees get direct access to curated React, Node.js, MongoDB, distributed systems, and STAR behavioral prompts inside their dashboard so every candidate walks into the room prepared.
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-5 py-3 text-sm font-semibold text-white transition-colors whitespace-nowrap"
              >
                <span>Open Prep Workspace</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div>
            <div className="max-w-2xl mb-8">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#061e47]">
                Why Choose Node-Connect
              </h2>
              <p className="mt-2 text-base text-slate-600">
                Built specifically for technical interviewing rather than generic video conferencing.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-semibold text-[#061e47]">Role-Specific Workflows</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Dedicated dashboards for Interviewers to manage rooms and candidates, and for Interviewees to track invitations and upload resumes.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-semibold text-[#061e47]">Authorized Room Security</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Every WebRTC room and Socket.IO message channel validates participant authorization before media or chat streams connect.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h3 className="text-base font-semibold text-[#061e47]">Transparent Career Community</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Bridge the gap between hiring panels and applicants with real interview experiences, company reviews, and peer mentorship.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </MainLayout>
  );
}
