import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, BookOpen, CheckCircle2, Download, FileText, HelpCircle, Layers, MessageSquare, PlayCircle, Sparkles, ThumbsUp } from 'lucide-react';
import { api, downloadTextFile, formatDate } from '../services/api';
import { useApp } from '../context/AppContext';
import { Modal } from './ui';

export function CoursePlayerModal({
  courseId,
  onClose,
  onProgressUpdated,
}: {
  courseId: number | null;
  onClose: () => void;
  onProgressUpdated?: () => void;
}) {
  const { user, notify } = useApp();
  const [curriculum, setCurriculum] = useState<{ course: any; modules: any[] } | null>(null);
  const [activeLesson, setActiveLesson] = useState<any>(null);
  const [subTab, setSubTab] = useState<'content' | 'flashcards' | 'notes' | 'qa' | 'discussions' | 'diagnostic'>('content');

  const [notes, setNotes] = useState<any[]>([]);
  const [noteText, setNoteText] = useState('');
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [bookmarkLabel, setBookmarkLabel] = useState('');
  const [questions, setQuestions] = useState<any[]>([]);
  const [questionText, setQuestionText] = useState('');
  const [discussions, setDiscussions] = useState<any[]>([]);
  const [discussionText, setDiscussionText] = useState('');

  const [flashcards, setFlashcards] = useState<any[]>([]);
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizResult, setQuizResult] = useState<{ score: number; passed: boolean } | null>(null);

  const [submissions, setSubmissions] = useState<any[]>([]);
  const [assignmentText, setAssignmentText] = useState('');

  const [diagScore, setDiagScore] = useState(65);
  const [diagResult, setDiagResult] = useState<any>(null);
  const [dyslexiaSpacing, setDyslexiaSpacing] = useState(Boolean(user?.accommodations?.dyslexia_font));

  const loadCurriculum = async (cid: number) => {
    const [res, disc, fc] = await Promise.all([
      api<{ course: any; modules: any[] }>(`/eschool/courses/${cid}/curriculum`),
      api<{ discussions: any[] }>(`/eschool/courses/${cid}/discussions`).catch(() => ({ discussions: [] })),
      api<{ flashcards: any[] }>(`/eschool/courses/${cid}/flashcards`).catch(() => ({ flashcards: [] })),
    ]);
    setCurriculum(res);
    setDiscussions(disc.discussions || []);
    setFlashcards(fc.flashcards || []);
    if (!activeLesson && res.modules?.length) {
      const first = res.modules.flatMap((m) => m.lessons || [])[0];
      if (first) setActiveLesson(first);
    }
  };

  useEffect(() => {
    if (!courseId) return;
    setActiveLesson(null);
    setQuizAnswers({});
    setQuizResult(null);
    setDiagResult(null);
    setCardIdx(0);
    setCardFlipped(false);
    loadCurriculum(courseId);
  }, [courseId]);

  useEffect(() => {
    if (!activeLesson) return;
    setQuizAnswers({});
    setQuizResult(null);
    Promise.all([
      api<{ notes: any[] }>(`/eschool/lessons/${activeLesson.id}/notes`).catch(() => ({ notes: [] })),
      api<{ questions: any[] }>(`/eschool/lessons/${activeLesson.id}/questions`).catch(() => ({ questions: [] })),
      api<{ bookmarks: any[] }>(`/eschool/lessons/${activeLesson.id}/bookmarks`).catch(() => ({ bookmarks: [] })),
      api<{ submissions: any[] }>(`/eschool/lessons/${activeLesson.id}/assignments`).catch(() => ({ submissions: [] })),
    ]).then(([n, q, b, s]) => {
      setNotes(n.notes || []);
      setQuestions(q.questions || []);
      setBookmarks(b.bookmarks || []);
      setSubmissions(s.submissions || []);
    });
  }, [activeLesson?.id]);

  const progressSummary = useMemo(() => {
    const all = (curriculum?.modules || []).flatMap((m) => m.lessons || []);
    const done = all.filter((l) => l.progress?.status === 'completed').length;
    return { total: all.length, done, pct: all.length ? Math.round((done / all.length) * 100) : 0 };
  }, [curriculum]);

  const markLessonComplete = async (score?: number, perfect?: boolean) => {
    if (!activeLesson || !courseId) return;
    await api(`/eschool/lessons/${activeLesson.id}/progress`, {
      method: 'POST',
      body: { status: 'completed', score, quiz_perfect: perfect },
    });
    notify(perfect ? 'Mastery verified! +50 XP awarded' : 'Lesson completed (+15 XP)', 'success');
    await loadCurriculum(courseId);
    onProgressUpdated?.();
  };

  const normalizedQuiz = useMemo(() => {
    const raw = activeLesson?.quiz_questions;
    if (Array.isArray(raw) && raw.length) {
      return raw.map((q: any) => ({
        prompt: q.question || q.prompt,
        options: q.options || [],
        correctValue: typeof q.correct === 'number' ? q.options?.[q.correct] : String(q.correct),
      }));
    }
    return [
      {
        prompt: `Which practice best demonstrates mastery of "${activeLesson?.title || 'this lesson'}"?`,
        options: ['Applying structured mental models & verifying edge cases', 'Skipping validation checks in production', 'Ignoring feedback loops'],
        correctValue: 'Applying structured mental models & verifying edge cases',
      },
      {
        prompt: 'What is the most effective way to retain core principles from this module?',
        options: ['Passive cramming once', 'Active recall flashcards + practical application', 'Never revisiting notes'],
        correctValue: 'Active recall flashcards + practical application',
      },
    ];
  }, [activeLesson]);

  const handleGradeQuiz = async () => {
    let correctCount = 0;
    normalizedQuiz.forEach((q: any, idx: number) => {
      if (quizAnswers[idx] === q.correctValue) correctCount += 1;
    });
    const score = Math.round((correctCount / normalizedQuiz.length) * 100);
    const passed = score >= 50;
    setQuizResult({ score, passed });
    if (passed) {
      await markLessonComplete(score, score === 100);
    } else {
      notify(`Scored ${score}%. Review the lesson summary and flashcards before retrying.`, 'error');
    }
  };

  const downloadStudyGuide = () => {
    if (!curriculum?.course) return;
    const lines = [
      `# ${curriculum.course.title} — Study Guide`,
      `Instructor: ${curriculum.course.expert_name || 'ExpertHub Faculty'}`,
      `Progress: ${progressSummary.done}/${progressSummary.total} lessons (${progressSummary.pct}%)`,
      '',
      '## Modules & Key Content',
      ...curriculum.modules.flatMap((m) => [
        `### ${m.title}`,
        ...(m.lessons || []).map((l: any) => `- **${l.title}** (${l.lesson_type || 'lesson'}): ${l.content || ''}`),
        '',
      ]),
      '## Flashcard Review Deck',
      ...flashcards.map((f) => `- **Q:** ${f.front}\n  **A:** ${f.back}`),
    ];
    downloadTextFile(`study-guide-${curriculum.course.id}.md`, lines.join('\n'), 'text/markdown;charset=utf-8');
    notify('Course study guide downloaded', 'success');
  };

  const activeCard = flashcards[cardIdx] || null;

  return (
    <Modal open={!!courseId} title={curriculum?.course?.title || 'Learning Studio'} onClose={onClose} maxWidth="max-w-5xl">
      {!curriculum ? (
        <div className="py-10 text-center text-sm text-slate-500">Loading comprehensive learning studio...</div>
      ) : (
        <div className="space-y-4">
          {/* Course Progress & Support Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
            <div className="flex items-center gap-3">
              <div className="text-xs font-semibold tabular-nums">
                Mastery Progress: <strong>{progressSummary.done}/{progressSummary.total}</strong> ({progressSummary.pct}%)
              </div>
              <div className="w-32 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-teal-600 transition-all" style={{ width: `${progressSummary.pct}%` }} />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDyslexiaSpacing((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-medium ${
                  dyslexiaSpacing ? 'bg-[#0f4c81] text-white border-[#0f4c81]' : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {dyslexiaSpacing ? 'Readable Mode: On' : 'Readable Mode'}
              </button>
              <button
                type="button"
                onClick={downloadStudyGuide}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> Study Guide (.md)
              </button>
            </div>
          </div>

          <div className="grid lg:grid-cols-12 gap-5">
            {/* Curriculum Sidebar */}
            <div className="lg:col-span-4 border border-slate-200 dark:border-slate-800 rounded-xl p-3 space-y-3 max-h-[62vh] overflow-y-auto bg-slate-50 dark:bg-slate-950">
              {curriculum.modules.map((mod) => (
                <div key={mod.id} className="space-y-1">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-2 pt-1">{mod.title}</div>
                  {(mod.lessons || []).map((les: any) => {
                    const done = les.progress?.status === 'completed';
                    const selected = activeLesson?.id === les.id;
                    return (
                      <button
                        key={les.id}
                        type="button"
                        onClick={() => {
                          setActiveLesson(les);
                          setSubTab('content');
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-left ${
                          selected
                            ? 'bg-[#0f4c81] text-white dark:bg-sky-500 dark:text-slate-950 font-semibold'
                            : 'hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          {done ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <PlayCircle className="w-3.5 h-3.5 shrink-0" />}
                          <span className="truncate">{les.title}</span>
                        </span>
                        <span className="opacity-70 uppercase text-[10px]">{les.lesson_type || 'lesson'}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            {/* Learning Workspace */}
            <div className="lg:col-span-8 space-y-4">
              {activeLesson ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-lg font-bold">{activeLesson.title}</h4>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {activeLesson.lesson_type || 'lesson'} · {activeLesson.duration_minutes || 15} min
                        {user?.accommodations?.extended_time_pct ? ` (+${user.accommodations.extended_time_pct}% quiz time accommodation)` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => markLessonComplete()}
                      className="px-3.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
                    >
                      Mark Completed (+15 XP)
                    </button>
                  </div>

                  {/* Studio Sub-Navigation */}
                  <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-2">
                    {[
                      { id: 'content', label: 'Lesson, Quiz & Lab', icon: BookOpen },
                      { id: 'flashcards', label: `Flashcards (${flashcards.length})`, icon: Layers },
                      { id: 'notes', label: `Notes & Bookmarks (${notes.length + bookmarks.length})`, icon: FileText },
                      { id: 'qa', label: `Instructor Q&A (${questions.length})`, icon: HelpCircle },
                      { id: 'discussions', label: `Peer Circle (${discussions.length})`, icon: MessageSquare },
                      { id: 'diagnostic', label: 'Readiness Check', icon: Sparkles },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSubTab(t.id as any)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                          subTab === t.id
                            ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {subTab === 'content' && (
                    <div className={`space-y-4 ${dyslexiaSpacing ? 'tracking-wide leading-loose text-[15px]' : ''}`}>
                      <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 bg-slate-50 dark:bg-slate-950 text-sm whitespace-pre-line text-slate-700 dark:text-slate-300">
                        {activeLesson.content || 'Review the structured conceptual walkthrough below, save key bookmarks, and complete the verification check.'}
                      </div>

                      {/* Graded Quiz Verification */}
                      <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <h5 className="text-sm font-bold">Mastery Verification Quiz</h5>
                          {quizResult && (
                            <span className={`text-xs font-semibold tabular-nums ${quizResult.passed ? 'text-emerald-600' : 'text-red-600'}`}>
                              Score: {quizResult.score}% {quizResult.passed ? '(Passed)' : '(Review & Retry)'}
                            </span>
                          )}
                        </div>
                        {normalizedQuiz.map((q: any, qIdx: number) => (
                          <div key={qIdx} className="space-y-1.5">
                            <div className="text-xs font-semibold">{qIdx + 1}. {q.prompt}</div>
                            <div className="space-y-1">
                              {q.options.map((opt: string) => (
                                <label key={opt} className="flex items-center gap-2 text-xs cursor-pointer">
                                  <input
                                    type="radio"
                                    name={`quiz-${activeLesson.id}-${qIdx}`}
                                    checked={quizAnswers[qIdx] === opt}
                                    onChange={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: opt }))}
                                  />
                                  <span>{opt}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={handleGradeQuiz}
                          className="px-3.5 py-1.5 rounded-lg bg-[#0f4c81] dark:bg-sky-500 text-white dark:text-slate-950 text-xs font-semibold"
                        >
                          Submit & Grade Quiz
                        </button>
                      </div>

                      {/* Practical Deliverable & Rubric Feedback */}
                      <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                        <h5 className="text-sm font-bold">Practical Deliverable & Mentor Feedback</h5>
                        <textarea
                          rows={2}
                          value={assignmentText}
                          onChange={(e) => setAssignmentText(e.target.value)}
                          placeholder="Submit your architectural solution, exercise response, or GitHub/Doc link..."
                          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!assignmentText.trim()) return;
                            const res = await api<{ submission: any }>(`/eschool/lessons/${activeLesson.id}/submit-assignment`, {
                              method: 'POST',
                              body: { course_id: courseId, submission_text: assignmentText },
                            });
                            setSubmissions((prev) => [res.submission, ...prev]);
                            setAssignmentText('');
                            await markLessonComplete(90, false);
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold"
                        >
                          Submit Deliverable
                        </button>
                        {submissions.length > 0 && (
                          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {submissions.map((s) => (
                              <div key={s.id} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 text-xs space-y-1">
                                <div className="flex justify-between font-semibold">
                                  <span>Status: {s.status}</span>
                                  {s.score !== null && <span>Score: {s.score}/100</span>}
                                </div>
                                <div className="text-slate-600 dark:text-slate-300">{s.submission_text}</div>
                                <div className="text-teal-700 dark:text-teal-400">Feedback: {s.feedback}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {subTab === 'flashcards' && (
                    <div className="space-y-4">
                      {activeCard ? (
                        <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-6 text-center space-y-4 bg-slate-50 dark:bg-slate-950">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Card {cardIdx + 1} of {flashcards.length} · Mastery: {activeCard.mastery}
                          </div>
                          <div
                            onClick={() => setCardFlipped((f) => !f)}
                            className="cursor-pointer py-6 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                          >
                            <div className="text-xs uppercase text-teal-600 font-semibold mb-2">{cardFlipped ? 'Answer' : 'Prompt (Click to flip)'}</div>
                            <div className="text-base font-semibold">{cardFlipped ? activeCard.back : activeCard.front}</div>
                          </div>
                          <div className="flex flex-wrap justify-center gap-2">
                            <button type="button" onClick={() => setCardFlipped((f) => !f)} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                              Flip Card
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await api(`/eschool/flashcards/${activeCard.id}/review`, { method: 'POST', body: { mastery: 'learning' } });
                                setCardFlipped(false);
                                setCardIdx((i) => (i + 1) % flashcards.length);
                                loadCurriculum(courseId!);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold"
                            >
                              Needs Review
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await api(`/eschool/flashcards/${activeCard.id}/review`, { method: 'POST', body: { mastery: 'mastered' } });
                                notify('Marked mastered (+5 XP)', 'success');
                                setCardFlipped(false);
                                setCardIdx((i) => (i + 1) % flashcards.length);
                                loadCurriculum(courseId!);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                            >
                              Got It (+5 XP)
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500">Create your first flashcard below to start active recall drills.</p>
                      )}

                      <form
                        className="grid sm:grid-cols-3 gap-2 pt-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!newFront.trim() || !newBack.trim()) return;
                          const res = await api<{ flashcard: any }>(`/eschool/courses/${courseId}/flashcards`, {
                            method: 'POST',
                            body: { front: newFront, back: newBack },
                          });
                          setFlashcards((prev) => [res.flashcard, ...prev]);
                          setNewFront('');
                          setNewBack('');
                          notify('Flashcard added to deck', 'success');
                        }}
                      >
                        <input value={newFront} onChange={(e) => setNewFront(e.target.value)} placeholder="Front concept / question" className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
                        <input value={newBack} onChange={(e) => setNewBack(e.target.value)} placeholder="Back explanation / answer" className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950" />
                        <button type="submit" className="px-3 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">+ Add Flashcard</button>
                      </form>
                    </div>
                  )}

                  {subTab === 'notes' && (
                    <div className="space-y-4">
                      <form
                        className="flex gap-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!noteText.trim()) return;
                          const res = await api<{ note: any }>(`/eschool/lessons/${activeLesson.id}/notes`, {
                            method: 'POST',
                            body: { content: noteText },
                          });
                          setNotes((prev) => [res.note, ...prev]);
                          setNoteText('');
                        }}
                      >
                        <input
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="Add timestamped study note..."
                          className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Save Note</button>
                      </form>

                      <form
                        className="flex gap-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!bookmarkLabel.trim()) return;
                          const res = await api<{ bookmark: any }>(`/eschool/lessons/${activeLesson.id}/bookmarks`, {
                            method: 'POST',
                            body: { label: bookmarkLabel, timestamp_sec: 180 },
                          });
                          setBookmarks((prev) => [res.bookmark, ...prev]);
                          setBookmarkLabel('');
                          notify('Lesson bookmark pinned', 'success');
                        }}
                      >
                        <input
                          value={bookmarkLabel}
                          onChange={(e) => setBookmarkLabel(e.target.value)}
                          placeholder="Pin bookmark label (e.g. Key formula @ 03:00)..."
                          className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button type="submit" className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1">
                          <Bookmark className="w-3.5 h-3.5" /> Pin
                        </button>
                      </form>

                      <div className="space-y-2 max-h-52 overflow-y-auto">
                        {bookmarks.map((b) => (
                          <div key={`bm-${b.id}`} className="p-2.5 rounded-lg border border-teal-200 dark:border-teal-900 bg-teal-50/40 dark:bg-teal-950/20 text-xs flex justify-between">
                            <span className="font-semibold">Bookmark: {b.label}</span>
                            <span className="font-mono text-slate-500">{Math.floor((b.timestamp_sec || 0) / 60)}m</span>
                          </div>
                        ))}
                        {notes.map((n) => (
                          <div key={n.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-sm">
                            {n.content}
                            <div className="text-[11px] text-slate-400 mt-1">{formatDate(n.created_at)}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {subTab === 'qa' && (
                    <div className="space-y-3">
                      <form
                        className="flex gap-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!questionText.trim()) return;
                          const res = await api<{ question: any }>(`/eschool/lessons/${activeLesson.id}/questions`, {
                            method: 'POST',
                            body: { question: questionText },
                          });
                          setQuestions((prev) => [res.question, ...prev]);
                          setQuestionText('');
                        }}
                      >
                        <input
                          value={questionText}
                          onChange={(e) => setQuestionText(e.target.value)}
                          placeholder="Ask instructor or teaching assistant..."
                          className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Ask</button>
                      </form>
                      <div className="space-y-2 max-h-56 overflow-y-auto">
                        {questions.map((q) => (
                          <div key={q.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 text-sm">
                            <div className="font-semibold">{q.question}</div>
                            <div className="text-xs text-slate-500 mt-1">{q.answer || 'Queued for TA / Instructor office hours'}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {subTab === 'discussions' && (
                    <div className="space-y-3">
                      <form
                        className="flex gap-2"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!discussionText.trim()) return;
                          const res = await api<{ discussion: any }>('/eschool/discussions', {
                            method: 'POST',
                            body: { course_id: courseId, lesson_id: activeLesson.id, body: discussionText },
                          });
                          setDiscussions((prev) => [res.discussion, ...prev]);
                          setDiscussionText('');
                        }}
                      >
                        <input
                          value={discussionText}
                          onChange={(e) => setDiscussionText(e.target.value)}
                          placeholder="Share insight or study tip with classmates..."
                          className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
                        />
                        <button type="submit" className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold">Post</button>
                      </form>
                      <div className="space-y-2 max-h-56 overflow-y-auto">
                        {discussions.map((d) => (
                          <div key={d.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 text-sm">
                            <div>
                              <div className="text-xs font-semibold text-slate-500">{d.author_name}</div>
                              <div>{d.body}</div>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await api<{ upvotes: number }>(`/eschool/discussions/${d.id}/upvote`, { method: 'POST' });
                                setDiscussions((prev) => prev.map((x) => (x.id === d.id ? { ...x, upvotes: res.upvotes } : x)));
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs tabular-nums"
                            >
                              <ThumbsUp className="w-3 h-3" /> {d.upvotes || 0}
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {subTab === 'diagnostic' && (
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                      <h5 className="text-sm font-bold">Learning Readiness & Pace Diagnostic</h5>
                      <p className="text-xs text-slate-500">Rate your current familiarity with the prerequisite concepts (0–100%) to generate a personalized pacing path.</p>
                      <div className="flex items-center gap-3">
                        <input type="range" min={0} max={100} value={diagScore} onChange={(e) => setDiagScore(Number(e.target.value))} className="flex-1" />
                        <span className="font-mono text-sm font-bold tabular-nums w-12 text-right">{diagScore}%</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await api<{ diagnostic: any }>(`/eschool/courses/${courseId}/diagnostic`, {
                            method: 'POST',
                            body: { score: diagScore },
                          });
                          setDiagResult(res.diagnostic);
                          notify('Diagnostic study recommendation generated', 'success');
                        }}
                        className="px-4 py-2 rounded-lg bg-[#0f4c81] text-white text-xs font-semibold"
                      >
                        Generate Personalized Study Path
                      </button>
                      {diagResult && (
                        <div className="p-3 rounded-lg bg-teal-50/50 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-900 text-xs font-medium">
                          {diagResult.recommendation}
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500">Select a lesson to start studying.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
