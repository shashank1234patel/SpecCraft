import { ArrowRight, FilePlus2, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DashboardShell } from '../components/DashboardShell';
import { useApp } from '../context/AppContext';
import { SRS_TEMPLATES } from '../data/templates';
import type { TemplateItem } from '../types/srs';

export default function Templates() {
  const { user, upsertProject, generateDocumentFromProject, pushToast } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(SRS_TEMPLATES.map((t) => t.category)));
    return ['All', ...unique];
  }, []);

  const filtered = useMemo(() => {
    return SRS_TEMPLATES.filter((t) => {
      const matchesCat = category === 'All' || t.category === category;
      const q = search.trim().toLowerCase();
      const matchesQ =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return matchesCat && matchesQ;
    });
  }, [category, search]);

  const useTemplateInWizard = (tpl: TemplateItem) => {
    const project = tpl.buildProject(user?.name || 'Project Owner');
    upsertProject(project, `Loaded template: ${tpl.name}`);
    pushToast({
      type: 'success',
      title: `Template loaded: ${tpl.name}`,
      description: 'Customize every field, role, and requirement before generating.',
    });
    navigate(`/projects/new?projectId=${encodeURIComponent(project.id)}`);
  };

  const generateDirectly = (tpl: TemplateItem) => {
    const project = tpl.buildProject(user?.name || 'Project Owner');
    const doc = generateDocumentFromProject(project);
    navigate(`/documents/${doc.id}`);
  };

  return (
    <DashboardShell
      title="SRS Templates"
      subtitle="Start from a structured industry blueprint and customize every requirement, user role, and section."
    >
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter templates..."
            aria-label="Filter templates"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-medium text-slate-900 dark:text-white">No templates match your search</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
            }}
            className="mt-3 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => (
            <article
              key={tpl.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {tpl.category}
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>{tpl.projectType}</span>
                </p>
                <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">{tpl.name}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{tpl.summary}</p>
                <p className="mt-4 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {tpl.estimatedRoles} user roles · {tpl.sampleRequirements} starter functional reqs
                </p>
              </div>

              <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => useTemplateInWizard(tpl)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  <span>Customize</span>
                </button>
                <button
                  type="button"
                  onClick={() => generateDirectly(tpl)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <span>Generate</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
