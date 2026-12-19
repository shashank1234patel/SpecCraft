import { ArrowLeft, ArrowRight, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardShell } from '../components/DashboardShell';
import { ProgressBar } from '../components/ProgressBar';
import { useApp } from '../context/AppContext';
import type { ProjectData } from '../types/srs';
import { makeId } from '../utils/formatDate';

const STEPS = ['Basics', 'Objectives', 'Users', 'Scope'];

const INPUT_CLS =
  'mt-1.5 h-10 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white';
const TEXTAREA_CLS =
  'mt-1.5 w-full rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] p-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white';

export default function CreateProject() {
  const { projects, createBlankProject, upsertProject, pushToast } = useApp();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const existingId = searchParams.get('projectId');
  const [project, setProject] = useState<ProjectData>(() => {
    if (existingId) {
      const found = projects.find((p) => p.id === existingId);
      if (found) return structuredClone(found);
    }
    return createBlankProject();
  });

  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [newGoal, setNewGoal] = useState('');
  const [newIncluded, setNewIncluded] = useState('');
  const [newExcluded, setNewExcluded] = useState('');

  useEffect(() => {
    if (existingId) {
      const found = projects.find((p) => p.id === existingId);
      if (found) setProject(structuredClone(found));
    }
  }, [existingId, projects]);

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};
    if (targetStep === 0) {
      if (project.name.trim().length < 2) nextErrors.name = 'Project name is required.';
      if (project.description.trim().length < 15) {
        nextErrors.description = 'Add a short description (15+ characters).';
      }
    }
    if (targetStep === 1) {
      if (project.objectives.purpose.trim().length < 10) {
        nextErrors.purpose = 'Describe the main purpose.';
      }
    }
    if (targetStep === 2) {
      if (project.targetAudience.trim().length < 5 && project.userRoles.length === 0) {
        nextErrors.audience = 'Add target users or at least one role.';
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSaveDraft = (silent = false) => {
    const toSave = {
      ...project,
      name: project.name.trim() || 'Untitled Project Draft',
    };
    upsertProject(toSave, silent ? undefined : `Saved draft: ${toSave.name}`);
    setProject(toSave);
    if (!silent) {
      pushToast({ type: 'success', title: 'Draft saved' });
    }
    return toSave;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    handleSaveDraft(true);
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const saved = handleSaveDraft(false);
      navigate(`/requirements?projectId=${encodeURIComponent(saved.id)}`);
    }
  };

  const addRole = () => {
    setProject((prev) => ({
      ...prev,
      userRoles: [
        ...prev.userRoles,
        { id: makeId('role'), name: '', responsibilities: '', activities: '' },
      ],
    }));
  };

  const updateRole = (id: string, field: 'name' | 'responsibilities' | 'activities', val: string) => {
    setProject((prev) => ({
      ...prev,
      userRoles: prev.userRoles.map((r) => (r.id === id ? { ...r, [field]: val } : r)),
    }));
  };

  const removeRole = (id: string) => {
    setProject((prev) => ({
      ...prev,
      userRoles: prev.userRoles.filter((r) => r.id !== id),
    }));
  };

  const addListItem = (kind: 'goals' | 'included' | 'excluded', value: string, clear: () => void) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (kind === 'goals') {
      setProject((p) => ({ ...p, objectives: { ...p.objectives, goals: [...p.objectives.goals, trimmed] } }));
    } else if (kind === 'included') {
      setProject((p) => ({ ...p, scope: { ...p.scope, included: [...p.scope.included, trimmed] } }));
    } else {
      setProject((p) => ({ ...p, scope: { ...p.scope, excluded: [...p.scope.excluded, trimmed] } }));
    }
    clear();
  };

  return (
    <DashboardShell
      title={existingId ? project.name || 'Edit Project' : 'New SRS Project'}
      actions={
        <button
          type="button"
          onClick={() => handleSaveDraft(false)}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEAE6] bg-white px-4 py-2 text-xs font-semibold text-[#09192F] transition-colors hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Save Draft</span>
        </button>
      }
    >
      <div className="mb-6">
        <ProgressBar steps={STEPS} currentStep={step} onStepClick={(idx) => setStep(idx)} />
      </div>

      <div className="rounded-3xl border border-[#EBEAE6] bg-white p-6 shadow-[0_6px_24px_rgba(9,25,47,0.035)] sm:p-7 dark:border-slate-800 dark:bg-[#111827]">
        {step === 0 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-[#09192F] dark:text-white">Basic Information</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="proj-name" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                  Project Name *
                </label>
                <input
                  id="proj-name"
                  type="text"
                  value={project.name}
                  onChange={(e) => setProject({ ...project, name: e.target.value })}
                  placeholder="e.g., CampusCore College Management System"
                  className={INPUT_CLS}
                />
                {errors.name && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.name}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="proj-desc" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                  Description *
                </label>
                <textarea
                  id="proj-desc"
                  rows={3}
                  value={project.description}
                  onChange={(e) => setProject({ ...project, description: e.target.value })}
                  placeholder="What does the software do and who uses it?"
                  className={TEXTAREA_CLS}
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.description}</p>
                )}
              </div>

              <div>
                <label htmlFor="proj-type" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                  Type
                </label>
                <select
                  id="proj-type"
                  value={project.type}
                  onChange={(e) => setProject({ ...project, type: e.target.value })}
                  className={INPUT_CLS}
                >
                  <option value="Web Application">Web Application</option>
                  <option value="Mobile Application">Mobile Application</option>
                  <option value="Web & Mobile Application">Web & Mobile Application</option>
                  <option value="Desktop Software">Desktop Software</option>
                  <option value="API / Microservice">API / Microservice</option>
                  <option value="Enterprise Web Application">Enterprise Web Application</option>
                </select>
              </div>

              <div>
                <label htmlFor="proj-cat" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                  Category
                </label>
                <input
                  id="proj-cat"
                  type="text"
                  value={project.category}
                  onChange={(e) => setProject({ ...project, category: e.target.value })}
                  placeholder="Education, Healthcare, FinTech..."
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label htmlFor="proj-owner" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                  Author
                </label>
                <input
                  id="proj-owner"
                  type="text"
                  value={project.owner}
                  onChange={(e) => setProject({ ...project, owner: e.target.value })}
                  placeholder="Your name"
                  className={INPUT_CLS}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="proj-ver" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                    Version
                  </label>
                  <input
                    id="proj-ver"
                    type="text"
                    value={project.version}
                    onChange={(e) => setProject({ ...project, version: e.target.value })}
                    placeholder="1.0"
                    className={`${INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label htmlFor="proj-date" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                    Date
                  </label>
                  <input
                    id="proj-date"
                    type="date"
                    value={project.creationDate}
                    onChange={(e) => setProject({ ...project, creationDate: e.target.value })}
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-[#09192F] dark:text-white">Objectives</h2>

            <div>
              <label htmlFor="obj-purpose" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Main purpose *
              </label>
              <textarea
                id="obj-purpose"
                rows={3}
                value={project.objectives.purpose}
                onChange={(e) =>
                  setProject({ ...project, objectives: { ...project.objectives, purpose: e.target.value } })
                }
                placeholder="Why is this software being built?"
                className={TEXTAREA_CLS}
              />
              {errors.purpose && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.purpose}</p>}
            </div>

            <div>
              <label htmlFor="obj-problems" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Problems solved
              </label>
              <textarea
                id="obj-problems"
                rows={2}
                value={project.objectives.problemsSolved}
                onChange={(e) =>
                  setProject({ ...project, objectives: { ...project.objectives, problemsSolved: e.target.value } })
                }
                placeholder="Key bottlenecks or pain points addressed."
                className={TEXTAREA_CLS}
              />
            </div>

            <div>
              <label htmlFor="obj-outcomes" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Expected outcomes
              </label>
              <textarea
                id="obj-outcomes"
                rows={2}
                value={project.objectives.expectedOutcomes}
                onChange={(e) =>
                  setProject({ ...project, objectives: { ...project.objectives, expectedOutcomes: e.target.value } })
                }
                placeholder="Measurable goals or improvements."
                className={TEXTAREA_CLS}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">Goals</label>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="text"
                  value={newGoal}
                  onChange={(e) => setNewGoal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addListItem('goals', newGoal, () => setNewGoal(''));
                    }
                  }}
                  placeholder="Add a goal and press Enter"
                  className="h-10 flex-1 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 text-sm text-[#09192F] focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => addListItem('goals', newGoal, () => setNewGoal(''))}
                  className="inline-flex items-center gap-1 rounded-full bg-[#09192F] px-4 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>
              {project.objectives.goals.length > 0 && (
                <ul className="mt-3 divide-y divide-[#EBEAE6] rounded-2xl border border-[#EBEAE6] dark:divide-slate-800 dark:border-slate-700">
                  {project.objectives.goals.map((g, i) => (
                    <li key={`${g}-${i}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                      <span className="text-[#09192F] dark:text-slate-200">{g}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setProject((p) => ({
                            ...p,
                            objectives: { ...p.objectives, goals: p.objectives.goals.filter((_, idx) => idx !== i) },
                          }))
                        }
                        className="text-[#8C93A0] hover:text-red-600"
                        aria-label="Remove goal"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-[#09192F] dark:text-white">Target Users</h2>

            <div>
              <label htmlFor="target-aud" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                Audience
              </label>
              <textarea
                id="target-aud"
                rows={2}
                value={project.targetAudience}
                onChange={(e) => setProject({ ...project, targetAudience: e.target.value })}
                placeholder="Who will use this software?"
                className={TEXTAREA_CLS}
              />
              {errors.audience && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.audience}</p>}
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#09192F] dark:text-slate-300">User Roles</span>
                <button
                  type="button"
                  onClick={addRole}
                  className="inline-flex items-center gap-1 rounded-full border border-[#EBEAE6] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#09192F] hover:bg-[#F3F2EE] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Role</span>
                </button>
              </div>

              {project.userRoles.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#D7D5CE] px-4 py-8 text-center text-xs text-[#5B6472] dark:border-slate-700 dark:text-slate-400">
                  No roles yet. Add roles like Admin, Customer, or Manager.
                </div>
              ) : (
                <div className="space-y-3">
                  {project.userRoles.map((role) => (
                    <div
                      key={role.id}
                      className="rounded-2xl border border-[#EBEAE6] bg-[#F7F7F5] p-4 dark:border-slate-700 dark:bg-slate-800/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={role.name}
                          onChange={(e) => updateRole(role.id, 'name', e.target.value)}
                          placeholder="Role name"
                          className="h-9 flex-1 rounded-xl border border-[#EBEAE6] bg-white px-3 text-sm font-medium text-[#09192F] focus:border-[#09192F]/40 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => removeRole(role.id)}
                          aria-label="Remove role"
                          className="rounded-full p-2 text-[#8C93A0] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          value={role.responsibilities}
                          onChange={(e) => updateRole(role.id, 'responsibilities', e.target.value)}
                          placeholder="Responsibilities"
                          className="h-9 rounded-xl border border-[#EBEAE6] bg-white px-3 text-xs text-[#09192F] focus:border-[#09192F]/40 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          value={role.activities}
                          onChange={(e) => updateRole(role.id, 'activities', e.target.value)}
                          placeholder="Main activities"
                          className="h-9 rounded-xl border border-[#EBEAE6] bg-white px-3 text-xs text-[#09192F] focus:border-[#09192F]/40 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-[#09192F] dark:text-white">Scope</h2>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                  In scope
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={newIncluded}
                    onChange={(e) => setNewIncluded(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListItem('included', newIncluded, () => setNewIncluded(''));
                      }
                    }}
                    placeholder="Add feature"
                    className="h-9 flex-1 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 text-sm focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => addListItem('included', newIncluded, () => setNewIncluded(''))}
                    className="rounded-full bg-[#09192F] px-4 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2.5 space-y-1.5">
                  {project.scope.included.map((item, i) => (
                    <li
                      key={`${item}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#D4ECD9] bg-[#F2FBF4] px-3.5 py-2 text-xs text-[#09192F] dark:border-emerald-900/50 dark:bg-emerald-950/25 dark:text-slate-100"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setProject((p) => ({
                            ...p,
                            scope: { ...p.scope, included: p.scope.included.filter((_, idx) => idx !== i) },
                          }))
                        }
                        className="text-[#8C93A0] hover:text-red-600"
                        aria-label="Remove included feature"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                  Out of scope
                </label>
                <div className="mt-1.5 flex gap-2">
                  <input
                    type="text"
                    value={newExcluded}
                    onChange={(e) => setNewExcluded(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addListItem('excluded', newExcluded, () => setNewExcluded(''));
                      }
                    }}
                    placeholder="Add exclusion"
                    className="h-9 flex-1 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3 text-sm focus:border-[#09192F]/40 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => addListItem('excluded', newExcluded, () => setNewExcluded(''))}
                    className="rounded-full bg-[#09192F] px-4 text-xs font-semibold text-white hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F]"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2.5 space-y-1.5">
                  {project.scope.excluded.map((item, i) => (
                    <li
                      key={`${item}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#EBEAE6] bg-[#F7F7F5] px-3.5 py-2 text-xs text-[#09192F] dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-200"
                    >
                      <span>{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setProject((p) => ({
                            ...p,
                            scope: { ...p.scope, excluded: p.scope.excluded.filter((_, idx) => idx !== i) },
                          }))
                        }
                        className="text-[#8C93A0] hover:text-red-600"
                        aria-label="Remove excluded feature"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="scope-boundaries" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                  Boundaries
                </label>
                <textarea
                  id="scope-boundaries"
                  rows={2}
                  value={project.scope.boundaries}
                  onChange={(e) => setProject({ ...project, scope: { ...project.scope, boundaries: e.target.value } })}
                  placeholder="Platforms, region, or scale limits."
                  className={TEXTAREA_CLS}
                />
              </div>
              <div>
                <label htmlFor="scope-limits" className="block text-xs font-semibold text-[#09192F] dark:text-slate-300">
                  Limitations
                </label>
                <textarea
                  id="scope-limits"
                  rows={2}
                  value={project.scope.limitations}
                  onChange={(e) => setProject({ ...project, scope: { ...project.scope, limitations: e.target.value } })}
                  placeholder="External APIs or constraints."
                  className={TEXTAREA_CLS}
                />
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between gap-4 border-t border-[#EBEAE6] pt-5 dark:border-slate-800">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EBEAE6] bg-white px-4 py-2 text-sm font-medium text-[#09192F] transition-colors hover:bg-[#F3F2EE] disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#09192F] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#132C4E] dark:bg-amber-500 dark:text-[#09192F] dark:hover:bg-amber-400"
          >
            <span>{step === STEPS.length - 1 ? 'Continue to Requirements' : 'Next'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </DashboardShell>
  );
}
