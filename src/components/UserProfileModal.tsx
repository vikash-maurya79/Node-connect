import React from 'react';
import { Briefcase, Building2, FileText, GraduationCap, X } from 'lucide-react';
import { User } from '../types';
import { Avatar } from './Avatar';

interface UserProfileModalProps {
  user: User | null;
  onClose: () => void;
}

export function UserProfileModal({ user, onClose }: UserProfileModalProps) {
  if (!user) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061e47]/60 backdrop-blur-[2px] p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl rounded-xl bg-white border border-slate-200 shadow-xl my-8 overflow-hidden">
        <div className="bg-[#061e47] px-6 py-5 text-white flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar src={user.avatarUrl} name={user.name} size="lg" isOnline={user.isOnline} showOnline />
            <div>
              <h2 id="profile-modal-title" className="text-lg font-bold">
                {user.name}
              </h2>
              <p className="text-xs text-[#68a4f1] capitalize">
                {user.role}
                {user.designation ? ` · ${user.designation}` : ''}
                {user.company ? ` · ${user.company}` : ''}
              </p>
              <p className="text-xs text-slate-300 mt-1">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close profile dialog"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {user.bio && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">About</h3>
              <p className="mt-1.5 text-sm text-slate-700 leading-relaxed">{user.bio}</p>
            </div>
          )}

          {user.skills.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Skills</h3>
              <p className="mt-1.5 text-sm text-[#061e47] font-medium">
                {user.skills.join(' · ')}
              </p>
            </div>
          )}

          {user.expertise.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Areas of Expertise
              </h3>
              <p className="mt-1.5 text-sm text-[#061e47]">{user.expertise.join(' · ')}</p>
            </div>
          )}

          {user.workExperience.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5 text-[#2b6ad0]" />
                <span>Work Experience</span>
              </h3>
              <div className="mt-2 space-y-3">
                {user.workExperience.map((exp, idx) => (
                  <div key={idx} className="border-t border-slate-100 pt-2.5 first:border-t-0 first:pt-0">
                    <p className="text-sm font-semibold text-[#061e47]">
                      {exp.role} · {exp.company}
                    </p>
                    <p className="text-xs text-slate-500 font-mono">{exp.duration}</p>
                    {exp.summary && <p className="mt-1 text-xs text-slate-600">{exp.summary}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {user.education.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <GraduationCap className="h-3.5 w-3.5 text-[#2b6ad0]" />
                <span>Education</span>
              </h3>
              <div className="mt-2 space-y-2">
                {user.education.map((edu, idx) => (
                  <div key={idx} className="text-sm text-slate-700">
                    <span className="font-semibold text-[#061e47]">{edu.degree}</span>
                    <span> — {edu.institution}</span>
                    <span className="text-xs text-slate-500 font-mono ml-2">({edu.year})</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {user.role === 'interviewee' && (user.resumeUrl || user.resumeName) && (
            <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-[#061e47]">
                <FileText className="h-4 w-4 text-[#2b6ad0]" />
                <span className="font-medium truncate max-w-[260px]">
                  {user.resumeName || 'Candidate Resume'}
                </span>
              </div>
              {user.resumeUrl ? (
                <a
                  href={user.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
                >
                  View Resume
                </a>
              ) : (
                <span className="text-xs text-slate-500">On file</span>
              )}
            </div>
          )}

          {user.company && (
            <div className="pt-2 flex items-center gap-2 text-xs text-slate-500">
              <Building2 className="h-3.5 w-3.5" />
              <span>
                {user.company}
                {user.experienceYears > 0 ? ` · ${user.experienceYears} years experience` : ''}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
