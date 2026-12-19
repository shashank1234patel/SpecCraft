import {
  ArrowRight,
  ChevronDown,
  FileDown,
  FileText,
  FolderKanban,
  Layers,
  ListChecks,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { useApp } from '../context/AppContext';

const STEPS = [
  {
    number: '01',
    title: 'Enter your project details',
    description: 'Capture purpose, objectives, target users, user roles, and clear in-scope vs. out-of-scope boundaries.',
  },
  {
    number: '02',
    title: 'Add your software requirements',
    description: 'Organize functional, non-functional, technical, system, and external interface requirements with IDs and priorities.',
  },
  {
    number: '03',
    title: 'Let AI analyze your information',
    description: 'Identify missing security or error-handling gaps, vague wording, and follow-up questions before drafting.',
  },
  {
    number: '04',
    title: 'Generate your SRS document',
    description: 'Compile a structured IEEE-830 aligned specification with tables, use cases, acceptance criteria, and assumptions labeled.',
  },
  {
    number: '05',
    title: 'Edit and download your document',
    description: 'Fine-tune every paragraph in Edit or Preview mode, then export clean PDF or Word DOCX files.',
  },
];

const FAQS = [
  {
    q: 'Are generated SRS documents editable after creation?',
    a: 'Yes. You can rewrite any paragraph, add or remove sections, reorder chapters, add custom tables, undo or redo edits, and save revisions locally in your browser.',
  },
  {
    q: 'Which export formats does SpecCraft support?',
    a: 'You can export any saved specification as a formatted multi-page PDF document or an editable Microsoft Word DOCX file with cover page, styled tables, headers, and page numbers.',
  },
  {
    q: 'How does SpecCraft AI distinguish live AI from offline templates?',
    a: 'SpecCraft runs Gemini AI strictly through a server-side API route when configured. If no key is active or you choose offline mode, the interface clearly labels results as Offline Template Mode.',
  },
  {
    q: 'Where are my projects and requirements saved?',
    a: 'This frontend-first workspace stores your drafts, edits, theme preferences, and demo account session locally in your browser via LocalStorage so your work persists across refreshes.',
  },
  {
    q: 'Can students and teams start from existing domain templates?',
    a: 'Yes. Nine editable starter templates are included — covering College, Hospital, E-commerce, Banking, Library, Job Portal, Food Delivery, Attendance, and Learning Management systems.',
  },
];

export default function Home() {
  const { user } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [aboutImgFailed, setAboutImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
          <div className="mx-auto max-w-6xl px-6 py-16 lg:py-24">
            <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
              <div className="flex flex-col justify-center lg:col-span-6">
                <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                  SpecCraft · Software Requirement Specification Studio
                </p>
                <h1 className="mt-4 text-[clamp(2.15rem,4vw,3.35rem)] font-bold leading-[1.1] tracking-tight text-slate-900 dark:text-white">
                  Transform Your Ideas Into Professional SRS Documents.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
                  Create structured, detailed and professional Software Requirement Specification documents using AI in minutes. Turn rough project notes into editable specs and export ready-to-share PDF and DOCX files.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    to={user ? '/projects/new' : '/dashboard'}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
                  >
                    <span>Generate Your First SRS</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <a
                    href="#features"
                    className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Explore Features
                  </a>
                </div>

                <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <span>16-section IEEE-830 structure</span>
                  <span aria-hidden="true">·</span>
                  <span>9 editable templates</span>
                  <span aria-hidden="true">·</span>
                  <span>PDF & DOCX export</span>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
                  {!heroImgFailed ? (
                    <img
                      src="/src/assets/images/hero_speccraft_workspace_1797681028112.jpg"
                      alt="Clean software architecture desk showing structured SRS wireframes and document layout"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full flex-col justify-between p-8">
                      <div className="flex items-center gap-2 text-xs font-medium text-blue-700 dark:text-blue-400">
                        <FileText className="h-4 w-4" />
                        <span>SRS Preview · Version 1.0</span>
                      </div>
                      <div className="space-y-3">
                        <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                        <div className="h-3 w-full rounded bg-slate-200/80 dark:bg-slate-800/80" />
                        <div className="h-3 w-5/6 rounded bg-slate-200/80 dark:bg-slate-800/80" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features — asymmetric bento grid */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Everything required to move from idea to signed specification
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
              Built for students, software engineers, project managers, startup founders, and business analysts who need structured documentation without blank-page friction.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            <article className="rounded-xl border border-slate-200 bg-white p-6 md:col-span-2 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                01. AI-powered SRS generation
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Collect objectives, user roles, scope boundaries, and requirements once, then compile a consistent 16-section Software Requirement Specification with unique IDs, tables, use cases, and explicit assumption markers.
              </p>
            </article>

            <article className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                02. Smart requirement analysis
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Detect missing security controls, vague phrasing, and incomplete acceptance criteria before engineering handoff.
              </p>
            </article>

            <article className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <ListChecks className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                03. Editable document preview
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Switch between Edit and Preview modes, reorder sections, insert tables, undo or redo changes, and auto-save locally.
              </p>
            </article>

            <article className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <FileDown className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                04. PDF and DOCX export
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Download properly formatted PDF reports and editable Word documents featuring cover pages, structured tables, and page numbers.
              </p>
            </article>

            <article className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                <FolderKanban className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">
                05. Project management & templates
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Save drafts, duplicate revisions, filter by completion status, or jumpstart any project from nine customizable SRS templates.
              </p>
            </article>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-y border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-950">
          <div className="mx-auto max-w-6xl px-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-xl">
                <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  How SpecCraft works
                </h2>
                <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
                  Five clear steps from a rough idea to a reviewed, downloadable Software Requirement Specification.
                </p>
              </div>
              <Link
                to="/templates"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap dark:text-blue-400"
              >
                <Layers className="h-4 w-4" />
                <span>Browse starter templates</span>
              </Link>
            </div>

            <div className="mt-10 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {STEPS.map((step) => (
                <div key={step.number} className="grid grid-cols-1 gap-3 py-6 md:grid-cols-12 md:items-center">
                  <span className="font-mono text-sm font-semibold text-blue-600 tabular-nums md:col-span-1 dark:text-blue-400">
                    {step.number}
                  </span>
                  <h3 className="text-base font-semibold text-slate-900 md:col-span-4 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-slate-600 md:col-span-7 dark:text-slate-400">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose SpecCraft & About */}
        <section id="about" className="mx-auto max-w-6xl px-6 py-20">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 aspect-[4/3] dark:border-slate-800 dark:bg-slate-900">
                {!aboutImgFailed ? (
                  <img
                    src="/src/assets/images/about_architecture_desk_1797681027734.jpg"
                    alt="Software architect specification notebook with system flow sketches and mechanical pencil"
                    referrerPolicy="no-referrer"
                    onError={() => setAboutImgFailed(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-8 text-sm text-slate-500">
                    Structured architecture specification workspace
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Why choose SpecCraft for technical specifications
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
                Most software projects stall because requirements live across scattered messages, slide decks, and partial notes. SpecCraft keeps your assumptions separate from confirmed commitments so students, developers, and stakeholders review the exact same baseline.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Consistent requirement IDs</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    Every functional, non-functional, and use-case entry receives sequential numbering for effortless QA and sprint traceability.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">No empty mystery sections</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    Missing inputs are flagged transparently rather than buried under filler text, making final review straightforward.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Honest AI assistance</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    SpecCraft AI suggestions are clearly tagged and editable, keeping final ownership with your engineering team.
                  </p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Ready for submissions & reviews</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    Export clean print-ready PDFs for academic grading or editable DOCX documents for stakeholder redlines.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="border-t border-slate-200 bg-white py-20 dark:border-slate-800 dark:bg-slate-950">
          <div className="mx-auto max-w-3xl px-6">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Frequently asked questions
            </h2>
            <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left text-sm font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-14 rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                Ready to write your next specification?
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-400">
                Start from scratch with our guided wizard or customize one of nine ready-made software templates.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
