import React, { useEffect, useState } from 'react';
import { Camera, FileText, Plus, Save, Trash2, Upload } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { MainLayout } from '../layouts/MainLayout';
import { api, extractErrorMessage } from '../services/api';
import { EducationItem, User, WorkExperienceItem } from '../types';
import { parseCsvTags } from '../utils/helpers';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [company, setCompany] = useState('');
  const [designation, setDesignation] = useState('');
  const [experienceYears, setExperienceYears] = useState(0);
  const [skillsText, setSkillsText] = useState('');
  const [expertiseText, setExpertiseText] = useState('');
  const [education, setEducation] = useState<EducationItem[]>([]);
  const [workExperience, setWorkExperience] = useState<WorkExperienceItem[]>([]);

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name);
    setBio(user.bio || '');
    setCompany(user.company || '');
    setDesignation(user.designation || '');
    setExperienceYears(user.experienceYears || 0);
    setSkillsText((user.skills || []).join(', '));
    setExpertiseText((user.expertise || []).join(', '));
    setEducation(user.education || []);
    setWorkExperience(user.workExperience || []);
  }, [user]);

  if (!user) return null;

  const isInterviewer = user.role === 'interviewer';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      showToast('Full name must be at least 2 characters.', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await api.put<{ user: User }>('/users/profile', {
        name: name.trim(),
        bio: bio.trim(),
        company: company.trim(),
        designation: designation.trim(),
        experienceYears: Number(experienceYears) || 0,
        skills: parseCsvTags(skillsText),
        expertise: parseCsvTags(expertiseText),
        education: education.filter((ed) => ed.institution.trim() && ed.degree.trim()),
        workExperience: workExperience.filter((wx) => wx.company.trim() && wx.role.trim()),
      });
      setUser(res.data.user);
      showToast('Profile saved successfully.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Failed to save profile'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await api.post<{ user: User }>('/users/upload-avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.user) setUser(res.data.user);
      showToast('Profile photo updated.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Avatar upload failed'), 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResume(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      const res = await api.post<{ user: User }>('/users/upload-resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data.user) setUser(res.data.user);
      showToast('Resume uploaded successfully.', 'success');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Resume upload failed'), 'error');
    } finally {
      setUploadingResume(false);
    }
  };

  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Profile Header */}
        <div className="rounded-xl bg-[#061e47] text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="relative">
              <Avatar src={user.avatarUrl} name={user.name} size="xl" />
              <label
                aria-label="Upload profile photo"
                className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#2b6ad0] hover:bg-[#68a4f1] hover:text-[#061e47] text-white shadow transition-colors"
              >
                <Camera className="h-4 w-4" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <p className="text-xs font-semibold text-[#68a4f1] uppercase tracking-wider">
                {user.role} Account
              </p>
              <h1 className="text-2xl font-bold mt-0.5">{user.name}</h1>
              <p className="text-sm text-slate-300">{user.email}</p>
              {uploadingAvatar && (
                <p className="text-xs text-[#68a4f1] mt-1">Uploading photo...</p>
              )}
            </div>
          </div>
        </div>

        {/* Resume Upload Card for Interviewees */}
        {!isInterviewer && (
          <section className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f4f8fe] text-[#1f4591]">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#061e47]">Resume Document</h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {user.resumeName
                    ? `Current file: ${user.resumeName}`
                    : 'Upload a PDF or Word document (max 5MB) for interviewers to review.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {user.resumeUrl && (
                <a
                  href={user.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-[#061e47] hover:border-[#2b6ad0]"
                >
                  Open Current
                </a>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] px-4 py-2 text-xs font-semibold text-white transition-colors">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingResume ? 'Uploading...' : 'Upload Resume'}</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleResumeUpload}
                  className="hidden"
                />
              </label>
            </div>
          </section>
        )}

        {/* Profile Form */}
        <form onSubmit={handleSave} className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6">
          <h2 className="text-lg font-bold text-[#061e47] border-b border-slate-100 pb-3">
            Professional Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-medium text-[#061e47] mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-exp-yrs" className="block text-sm font-medium text-[#061e47] mb-1">
                Years of Experience
              </label>
              <input
                id="prof-exp-yrs"
                type="number"
                min={0}
                max={60}
                value={experienceYears}
                onChange={(e) => setExperienceYears(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-company" className="block text-sm font-medium text-[#061e47] mb-1">
                {isInterviewer ? 'Current Company' : 'Current / Most Recent Company'}
              </label>
              <input
                id="prof-company"
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-designation" className="block text-sm font-medium text-[#061e47] mb-1">
                {isInterviewer ? 'Job Designation' : 'Current / Target Role'}
              </label>
              <input
                id="prof-designation"
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-bio" className="block text-sm font-medium text-[#061e47] mb-1">
              Professional Bio
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Summarize your engineering background, interests, or interview focus..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-skills" className="block text-sm font-medium text-[#061e47] mb-1">
                Technical Skills (comma-separated)
              </label>
              <input
                id="prof-skills"
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="React, Node.js, MongoDB, TypeScript"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="prof-expertise" className="block text-sm font-medium text-[#061e47] mb-1">
                Areas of Expertise (comma-separated)
              </label>
              <input
                id="prof-expertise"
                type="text"
                value={expertiseText}
                onChange={(e) => setExpertiseText(e.target.value)}
                placeholder="System Design, Frontend Architecture"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-[#061e47] focus:border-[#2b6ad0] focus:outline-none"
              />
            </div>
          </div>

          {/* Work Experience List */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#061e47]">Work Experience</h3>
              <button
                type="button"
                onClick={() =>
                  setWorkExperience((prev) => [
                    ...prev,
                    { company: '', role: '', duration: '', summary: '' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2b6ad0] hover:text-[#1f4591]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Experience</span>
              </button>
            </div>

            {workExperience.map((exp, idx) => (
              <div key={idx} className="rounded-lg border border-slate-200 p-4 space-y-3 bg-slate-50/60">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Company"
                    aria-label={`Experience ${idx + 1} company`}
                    value={exp.company}
                    onChange={(e) =>
                      setWorkExperience((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, company: e.target.value } : item))
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Role / Title"
                    aria-label={`Experience ${idx + 1} role`}
                    value={exp.role}
                    onChange={(e) =>
                      setWorkExperience((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, role: e.target.value } : item))
                      )
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Duration (e.g. 2022 - Present)"
                      aria-label={`Experience ${idx + 1} duration`}
                      value={exp.duration}
                      onChange={(e) =>
                        setWorkExperience((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, duration: e.target.value } : item))
                        )
                      }
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      aria-label={`Remove experience ${idx + 1}`}
                      onClick={() =>
                        setWorkExperience((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-slate-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  placeholder="Brief impact summary"
                  aria-label={`Experience ${idx + 1} summary`}
                  value={exp.summary}
                  onChange={(e) =>
                    setWorkExperience((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, summary: e.target.value } : item))
                    )
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>
            ))}
          </div>

          {/* Education List */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#061e47]">Education</h3>
              <button
                type="button"
                onClick={() =>
                  setEducation((prev) => [...prev, { institution: '', degree: '', year: '' }])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2b6ad0] hover:text-[#1f4591]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Education</span>
              </button>
            </div>

            {education.map((edu, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <input
                  type="text"
                  placeholder="Institution"
                  aria-label={`Education ${idx + 1} institution`}
                  value={edu.institution}
                  onChange={(e) =>
                    setEducation((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, institution: e.target.value } : item))
                    )
                  }
                  className="sm:col-span-5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Degree / Program"
                  aria-label={`Education ${idx + 1} degree`}
                  value={edu.degree}
                  onChange={(e) =>
                    setEducation((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, degree: e.target.value } : item))
                    )
                  }
                  className="sm:col-span-4 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="Year"
                  aria-label={`Education ${idx + 1} year`}
                  value={edu.year}
                  onChange={(e) =>
                    setEducation((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, year: e.target.value } : item))
                    )
                  }
                  className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono"
                />
                <button
                  type="button"
                  aria-label={`Remove education ${idx + 1}`}
                  onClick={() => setEducation((prev) => prev.filter((_, i) => i !== idx))}
                  className="sm:col-span-1 text-slate-400 hover:text-red-600 p-1 justify-self-end"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-200 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1f4591] hover:bg-[#2b6ad0] disabled:opacity-60 px-6 py-2.5 text-sm font-semibold text-white transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving Changes...' : 'Save Profile'}</span>
            </button>
          </div>
        </form>
      </div>
    </MainLayout>
  );
}
