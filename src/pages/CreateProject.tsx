import { ArrowLeft, ArrowRight, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DashboardShell } from '../components/DashboardShell';
import { ProgressBar } from '../components/ProgressBar';
import { useApp } from '../context/AppContext';
import type { ProjectData } from '../types/srs';
import { makeId } from '../utils/formatDate';

const STEPS = ['Basic Information', 'Project Objectives', 'Target Users', 'Project Scope'];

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
        nextErrors.description = 'Enter a brief description (at least 15 characters).';
      }
    }
    if (targetStep === 1) {
      if (project.objectives.purpose.trim().length < 10) {
        nextErrors.purpose = 'Describe the main purpose of the software.';
      }
    }
    if (targetStep === 2) {
      if (project.targetAudience.trim().length < 5 && project.userRoles.length === 0) {
        nextErrors.audience = 'Add a target audience description or at least one user role.';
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
      pushToast({ type: 'success', title: 'Draft saved locally', description: 'You can continue anytime.' });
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
      title={existingId ? `Edit Project: ${project.name || 'Draft'}` : 'Create New SRS Project'}
      subtitle="Complete each step to establish project context before adding detailed requirements."
      actions={
        <button
          type="button"
          onClick={() => handleSaveDraft(false)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Save Draft</span>
        </button>
      }
    >
      <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <ProgressBar steps={STEPS} currentStep={step} onStepClick={(idx) => setStep(idx)} />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        {step === 0 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Step 1: Basic Information</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Core metadata shown on your SRS title page and revision headers.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="proj-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Project Name *
                </label>
                <input
                  id="proj-name"
                  type="text"
                  value={project.name}
                  onChange={(e) => setProject({ ...project, name: e.target.value })}
                  placeholder="e.g., CampusCore College Management System"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {errors.name && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.name}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="proj-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Project Description *
                </label>
                <textarea
                  id="proj-desc"
                  rows={4}
                  value={project.description}
                  onChange={(e) => setProject({ ...project, description: e.target.value })}
                  placeholder="Summarize what the software does, who uses it, and the main workflow it supports."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.description}</p>
                )}
              </div>

              <div>
                <label htmlFor="proj-type" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Project Type
                </label>
                <select
                  id="proj-type"
                  value={project.type}
                  onChange={(e) => setProject({ ...project, type: e.target.value })}
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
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
                <label htmlFor="proj-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Project Category
                </label>
                <input
                  id="proj-cat"
                  type="text"
                  value={project.category}
                  onChange={(e) => setProject({ ...project, category: e.target.value })}
                  placeholder="Education, Healthcare, E-commerce, FinTech..."
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="proj-owner" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Project Owner / Author
                </label>
                <input
                  id="proj-owner"
                  type="text"
                  value={project.owner}
                  onChange={(e) => setProject({ ...project, owner: e.target.value })}
                  placeholder="Author name"
                  className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="proj-ver" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Version
                  </label>
                  <input
                    id="proj-ver"
                    type="text"
                    value={project.version}
                    onChange={(e) => setProject({ ...project, version: e.target.value })}
                    placeholder="1.0"
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="proj-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Creation Date
                  </label>
                  <input
                    id="proj-date"
                    type="date"
                    value={project.creationDate}
                    onChange={(e) => setProject({ ...project, creationDate: e.target.value })}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Step 2: Project Objectives</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Explain why this software is being built and the outcomes that define success.
              </p>
            </div>

            <div>
              <label htmlFor="obj-purpose" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Main purpose of the software *
              </label>
              <textarea
                id="obj-purpose"
                rows={3}
                value={project.objectives.purpose}
                onChange={(e) =>
                  setProject({ ...project, objectives: { ...project.objectives, purpose: e.target.value } })
                }
                placeholder="State the core operational or business purpose."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {errors.purpose && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.purpose}</p>}
            </div>

            <div>
              <label htmlFor="obj-problems" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Problems the software solves
              </label>
              <textarea
                id="obj-problems"
                rows={3}
                value={project.objectives.problemsSolved}
                onChange={(e) =>
                  setProject({ ...project, objectives: { ...project.objectives, problemsSolved: e.target.value } })
                }
                placeholder="Manual bottlenecks, fragmented spreadsheets, errors, or slow turnaround times."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="obj-outcomes" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Expected outcomes
              </label>
              <textarea
                id="obj-outcomes"
                rows={2}
                value={project.objectives.expectedOutcomes}
                onChange={(e) =>
                  setProject({ ...project, objectives: { ...project.objectives, expectedOutcomes: e.target.value } })
                }
                placeholder="e.g., Reduce manual processing time by 40% and maintain complete audit history."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">Project goals</label>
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
                  placeholder="Add a concrete goal and press Enter"
                  className="h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => addListItem('goals', newGoal, () => setNewGoal(''))}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>
              {project.objectives.goals.length > 0 && (
                <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                  {project.objectives.goals.map((g, i) => (
                    <li key={`${g}-${i}`} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                      <span className="text-slate-700 dark:text-slate-200">{g}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setProject((p) => ({
                            ...p,
                            objectives: { ...p.objectives, goals: p.objectives.goals.filter((_, idx) => idx !== i) },
                          }))
                        }
                        className="text-slate-400 hover:text-red-600"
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
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Step 3: Target Users</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Identify every actor class interacting with the system and their key responsibilities.
              </p>
            </div>

            <div>
              <label htmlFor="target-aud" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Target audience
              </label>
              <textarea
                id="target-aud"
                rows={2}
                value={project.targetAudience}
                onChange={(e) => setProject({ ...project, targetAudience: e.target.value })}
                placeholder="e.g., University registrars, faculty members, undergraduate students, and finance officers."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {errors.audience && <p className="mt-1 text-xs text-red-600 dark:text-red-400">{errors.audience}</p>}
            </div>

            <div>
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">User roles</span>
                <button
                  type="button"
                  onClick={addRole}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add User Role</span>
                </button>
              </div>

              {project.userRoles.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No user roles added yet. Add roles such as Administrator, Customer, Student, or Manager.
                </div>
              ) : (
                <div className="space-y-3">
                  {project.userRoles.map((role) => (
                    <div
                      key={role.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={role.name}
                          onChange={(e) => updateRole(role.id, 'name', e.target.value)}
                          placeholder="Role name (e.g., Administrator)"
                          className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => removeRole(role.id)}
                          aria-label="Remove role"
                          className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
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
                          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          value={role.activities}
                          onChange={(e) => updateRole(role.id, 'activities', e.target.value)}
                          placeholder="Expected user activities"
                          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Step 4: Project Scope</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Define what belongs in this release and explicitly record exclusions to avoid scope creep.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Features included (in scope)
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
                    placeholder="Add in-scope feature"
                    className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => addListItem('included', newIncluded, () => setNewIncluded(''))}
                    className="rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {project.scope.included.map((item, i) => (
                    <li
                      key={`${item}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700"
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
                        className="text-slate-400 hover:text-red-600"
                        aria-label="Remove included feature"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Features excluded (out of scope)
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
                    placeholder="Add excluded feature"
                    className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => addListItem('excluded', newExcluded, () => setNewExcluded(''))}
                    className="rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                  >
                    Add
                  </button>
                </div>
                <ul className="mt-2 space-y-1.5">
                  {project.scope.excluded.map((item, i) => (
                    <li
                      key={`${item}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-700"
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
                        className="text-slate-400 hover:text-red-600"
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
                <label htmlFor="scope-boundaries" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Project boundaries
                </label>
                <textarea
                  id="scope-boundaries"
                  rows={3}
                  value={project.scope.boundaries}
                  onChange={(e) => setProject({ ...project, scope: { ...project.scope, boundaries: e.target.value } })}
                  placeholder="Deployment region, tenant size, or supported platforms."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="scope-limits" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Limitations & dependencies
                </label>
                <textarea
                  id="scope-limits"
                  rows={3}
                  value={project.scope.limitations}
                  onChange={(e) => setProject({ ...project, scope: { ...project.scope, limitations: e.target.value } })}
                  placeholder="External APIs, budget limits, or compliance review prerequisites."
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          </div>
        )}

        {/* Navigation footer */}
        <div className="mt-8 flex items-center justify-between gap-4 border-t border-slate-200 pt-5 dark:border-slate-800">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <span>{step === STEPS.length - 1 ? 'Save & Add Requirements' : 'Next'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </DashboardShell>
  );
}
