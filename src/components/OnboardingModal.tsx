import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Check,
  ShieldCheck,
  Sparkles,
  Wallet,
  PiggyBank,
  Sliders,
  Target,
  CalendarDays,
  AlertCircle,
  LogOut,
  CheckCircle2,
} from 'lucide-react';
import { UserProfile, HabitItem, DEFAULT_HABITS } from '../types';
import { calculateAge, isValidDateOfBirth, getLocalDateKey } from '../lib/dateUtils';
import { DailyHabitsMark } from './DailyHabitsLogo';
import { saveOnboardingStepProgress } from '../lib/habitService';

export interface OnboardingCompleteData {
  displayName: string;
  dateOfBirth?: string;
  goals?: string[];
  habits?: HabitItem[];
}

interface OnboardingModalProps {
  isOpen?: boolean;
  user: UserProfile;
  onComplete: (data: OnboardingCompleteData) => Promise<void>;
  isLoading?: boolean;
  onSignOut?: () => void | Promise<void>;
}

export type OnboardingGoalId =
  | 'habits'
  | 'expenses'
  | 'budgets'
  | 'savings'
  | 'discipline'
  | 'planner';

interface GoalOption {
  id: OnboardingGoalId;
  label: string;
  description: string;
  icon: React.ReactNode;
}

const GOAL_OPTIONS: GoalOption[] = [
  {
    id: 'habits',
    label: 'Build consistent habits',
    description: 'Track daily checklists, reflections, and unbroken streaks.',
    icon: <Sparkles className="w-4 h-4 text-emerald-500" />,
  },
  {
    id: 'expenses',
    label: 'Track daily expenses',
    description: 'Record spending and income in one accurate ledger.',
    icon: <Wallet className="w-4 h-4 text-emerald-500" />,
  },
  {
    id: 'budgets',
    label: 'Stick to monthly budgets',
    description: 'Set category limits and monitor budget vs actual spend.',
    icon: <Sliders className="w-4 h-4 text-amber-500" />,
  },
  {
    id: 'savings',
    label: 'Grow personal savings',
    description: 'Manage savings accounts, deposits, and dedicated goals.',
    icon: <PiggyBank className="w-4 h-4 text-blue-500" />,
  },
  {
    id: 'discipline',
    label: 'Improve daily discipline',
    description: 'Stay accountable with smart reminders and milestones.',
    icon: <Target className="w-4 h-4 text-emerald-500" />,
  },
  {
    id: 'planner',
    label: 'Plan weekly routines',
    description: 'Organize groceries and optional weekly time blocks.',
    icon: <CalendarDays className="w-4 h-4 text-indigo-500" />,
  },
];

const TOTAL_STEPS = 4;

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen = true,
  user,
  onComplete,
  isLoading = false,
  onSignOut,
}) => {
  if (!isOpen) return null;

  const initialStep = useMemo(() => {
    const s = user.onboardingStep;
    if (typeof s === 'number' && s >= 1) {
      return Math.min(s, TOTAL_STEPS);
    }
    return 1;
  }, [user.onboardingStep]);

  const [step, setStep] = useState<number>(initialStep);

  // STEP 01 — Preferred Name
  const [displayName, setDisplayName] = useState<string>(() => {
    return user.displayName || user.name || '';
  });
  const [nameError, setNameError] = useState<string | null>(null);

  // STEP 02 — Optional Date of Birth
  const [dateOfBirth, setDateOfBirth] = useState<string>(user.dateOfBirth || '');
  const [dobError, setDobError] = useState<string | null>(null);

  // STEP 03 — Focus Areas (Multi-select)
  const [selectedGoals, setSelectedGoals] = useState<string[]>(() => {
    if (Array.isArray(user.goals) && user.goals.length > 0) {
      const validLabels = new Set(GOAL_OPTIONS.map((g) => g.label));
      const filtered = user.goals.filter((g) => validLabels.has(g));
      if (filtered.length > 0) return filtered;
    }
    return ['Build consistent habits', 'Track daily expenses'];
  });

  // STEP 04 — Submission & Error State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const computedAge = useMemo(() => calculateAge(dateOfBirth), [dateOfBirth]);

  const persistProgress = (nextStep: number, customFields?: Partial<UserProfile>) => {
    if (!user.uid) return;
    const cleanName = displayName.trim() || user.displayName || 'User';

    saveOnboardingStepProgress(user.uid, nextStep, {
      displayName: cleanName,
      name: cleanName,
      dateOfBirth: dateOfBirth || null,
      goals: selectedGoals,
      ...customFields,
    }).catch((err) => {
      console.warn('Background onboarding progress sync notice:', err);
    });
  };

  // STEP 1 HANDLER
  const handleContinueStep1 = () => {
    const trimmed = displayName.trim();
    if (!trimmed) {
      setNameError('Please enter what we should call you.');
      return;
    }
    setNameError(null);
    setStep(2);
    persistProgress(2, { displayName: trimmed, name: trimmed });
  };

  // STEP 2 HANDLER
  const handleContinueStep2 = (skip = false) => {
    if (skip) {
      setDateOfBirth('');
      setDobError(null);
      setStep(3);
      persistProgress(3, { dateOfBirth: null });
      return;
    }

    if (dateOfBirth && !isValidDateOfBirth(dateOfBirth)) {
      setDobError('Please select a valid date in the past.');
      return;
    }
    setDobError(null);
    setStep(3);
    persistProgress(3, { dateOfBirth: dateOfBirth || null });
  };

  // STEP 3 HANDLER
  const toggleGoal = (label: string) => {
    setSelectedGoals((prev) =>
      prev.includes(label) ? prev.filter((g) => g !== label) : [...prev, label]
    );
  };

  const handleContinueStep3 = (skip = false) => {
    const finalGoals = skip ? [] : selectedGoals;
    setStep(4);
    persistProgress(4, { goals: finalGoals });
  };

  // STEP 4 FINALIZE HANDLER
  const handleFinalizeOnboarding = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmissionError(null);

    const cleanName = displayName.trim() || user.displayName || user.name || 'User';

    const completePayload: OnboardingCompleteData = {
      displayName: cleanName,
      dateOfBirth: dateOfBirth || undefined,
      goals: selectedGoals,
      habits: DEFAULT_HABITS,
    };

    try {
      await onComplete(completePayload);
    } catch (err: any) {
      console.error('Failed to complete onboarding:', err);
      setSubmissionError(
        err?.message || 'Could not save your profile. Please check your connection and try again.'
      );
      setIsSubmitting(false);
    }
  };

  const stepNumberString = `0${step} / 0${TOTAL_STEPS}`;
  const progressPercent = Math.round((step / TOTAL_STEPS) * 100);

  const personalizedMessage = useMemo(() => {
    const hasMoney = selectedGoals.some(
      (g) =>
        g.toLowerCase().includes('expense') ||
        g.toLowerCase().includes('budget') ||
        g.toLowerCase().includes('saving')
    );
    const hasHabits = selectedGoals.some(
      (g) =>
        g.toLowerCase().includes('habit') ||
        g.toLowerCase().includes('discipline') ||
        g.toLowerCase().includes('routine')
    );

    if (hasMoney && hasHabits) {
      return 'Your personal workspace is ready. Track daily habits with unbroken streaks while keeping your expenses, monthly budgets, and savings accurate.';
    }
    if (hasMoney) {
      return 'Your personal workspace is ready. Record daily expenses and income, manage monthly category budgets, and grow your savings with clarity.';
    }
    return 'Your personal workspace is ready. Build daily habit consistency, log reflections, and stay on top of your routines and personal finances.';
  }, [selectedGoals]);

  return (
    <div
      id="onboarding-container"
      className="w-full max-w-xl mx-auto flex flex-col justify-between py-4 sm:py-8 px-4 sm:px-6 min-h-[calc(100vh-2rem)] sm:min-h-0 animate-fadeIn"
    >
      {/* Top Header */}
      <header className="w-full flex items-center justify-between pb-4 sm:pb-6 border-b border-zinc-200/80 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <DailyHabitsMark className="w-7 h-7" id="onboarding-brand-mark" />
          <span className="font-bold tracking-tight text-sm text-zinc-900 dark:text-zinc-50">
            Daily Habits
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span
            id="onboarding-step-counter"
            className="text-xs font-mono font-semibold text-zinc-500 dark:text-zinc-400 tracking-wider tabular-nums"
          >
            {stepNumberString}
          </span>

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              id="onboarding-signout-btn"
              className="text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors flex items-center gap-1 cursor-pointer"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </div>
      </header>

      {/* Progress Bar */}
      <div className="w-full h-1 bg-zinc-200/70 dark:bg-zinc-800 rounded-full overflow-hidden mt-3 mb-6 sm:mb-8">
        <div
          id="onboarding-progress-bar"
          className="h-full bg-emerald-500 transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Main Step Content */}
      <main className="flex-1 flex flex-col justify-center py-2 sm:py-4">
        {/* STEP 01 — PERSONAL INTRODUCTION */}
        {step === 1 && (
          <div id="onboarding-step-1" className="space-y-6 sm:space-y-8 animate-fadeIn">
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Step 01 · Personal Introduction
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
                Let&apos;s make this personal.
              </h1>
              <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400">
                What should we call you?
              </p>
            </div>

            <div className="space-y-3">
              <label
                htmlFor="onboarding-name-input"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
              >
                Preferred Name
              </label>
              <input
                id="onboarding-name-input"
                type="text"
                autoFocus
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (nameError) setNameError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleContinueStep1();
                  }
                }}
                placeholder="e.g. Alex"
                className={`w-full min-h-[54px] sm:min-h-[60px] px-4 sm:px-5 rounded-2xl glass-input text-lg sm:text-xl font-semibold text-zinc-900 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none transition-all ${
                  nameError
                    ? 'border-rose-500 focus:border-rose-500'
                    : 'focus:border-emerald-500'
                }`}
              />

              {nameError ? (
                <p id="onboarding-name-error" className="text-xs text-rose-500 font-medium flex items-center gap-1.5 pt-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{nameError}</span>
                </p>
              ) : (
                <p className="text-[11px] sm:text-xs text-zinc-400 dark:text-zinc-500">
                  Prefilled from your Google Account. Use your first name or preferred display name.
                </p>
              )}

              {user.email && (
                <div className="pt-2 text-[11px] font-mono text-zinc-400 dark:text-zinc-500">
                  Connected Account: {user.email}
                </div>
              )}
            </div>

            <div className="pt-4">
              <button
                id="onboarding-step1-continue"
                type="button"
                onClick={handleContinueStep1}
                className="w-full min-h-[52px] sm:min-h-[58px] px-6 rounded-2xl bg-zinc-900 hover:bg-zinc-800 active:bg-black dark:bg-zinc-100 dark:hover:bg-white dark:active:bg-zinc-200 text-white dark:text-zinc-900 font-bold text-sm sm:text-base tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99]"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 02 — ABOUT YOU (Optional Date of Birth) */}
        {step === 2 && (
          <div id="onboarding-step-2" className="space-y-6 sm:space-y-8 animate-fadeIn">
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Step 02 · Personal Profile
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
                A little about you.
              </h1>
              <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400">
                Add your date of birth if you&apos;d like it saved on your personal profile.
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="onboarding-dob-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400"
                >
                  Date of Birth <span className="lowercase text-zinc-400">(optional)</span>
                </label>
                {computedAge !== null && (
                  <span
                    id="onboarding-computed-age"
                    className="text-xs font-mono font-medium text-emerald-600 dark:text-emerald-400 tabular-nums"
                  >
                    Age: {computedAge} years
                  </span>
                )}
              </div>

              <input
                id="onboarding-dob-input"
                type="date"
                max={todayKey}
                min="1920-01-01"
                value={dateOfBirth}
                onChange={(e) => {
                  setDateOfBirth(e.target.value);
                  if (dobError) setDobError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleContinueStep2(false);
                  }
                }}
                className={`w-full min-h-[54px] sm:min-h-[60px] px-4 sm:px-5 rounded-2xl glass-input text-base sm:text-lg font-mono text-zinc-900 dark:text-zinc-50 focus:outline-none transition-all ${
                  dobError
                    ? 'border-rose-500 focus:border-rose-500'
                    : 'focus:border-emerald-500'
                }`}
              />

              {dobError && (
                <p id="onboarding-dob-error" className="text-xs text-rose-500 font-medium flex items-center gap-1.5 pt-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{dobError}</span>
                </p>
              )}

              <div className="p-3.5 rounded-2xl bg-zinc-100/70 dark:bg-zinc-900/50 border border-zinc-200/60 dark:border-white/5 flex items-start gap-2.5 text-xs text-zinc-500 dark:text-zinc-400">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Strictly optional and stored privately in your own account. You can update or clear this anytime in Profile &amp; Settings.
                </p>
              </div>
            </div>

            <div className="pt-4 space-y-2.5">
              <div className="grid grid-cols-2 gap-3">
                <button
                  id="onboarding-step2-back"
                  type="button"
                  onClick={() => setStep(1)}
                  className="min-h-[52px] sm:min-h-[58px] px-4 rounded-2xl glass-card hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.99]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  id="onboarding-step2-continue"
                  type="button"
                  onClick={() => handleContinueStep2(false)}
                  className="min-h-[52px] sm:min-h-[58px] px-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 active:bg-black dark:bg-zinc-100 dark:hover:bg-white dark:active:bg-zinc-200 text-white dark:text-zinc-900 font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99]"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <button
                id="onboarding-step2-skip"
                type="button"
                onClick={() => handleContinueStep2(true)}
                className="w-full py-2.5 text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 font-medium transition-colors cursor-pointer text-center"
              >
                Skip for now
              </button>
            </div>
          </div>
        )}

        {/* STEP 03 — YOUR FOCUS AREAS */}
        {step === 3 && (
          <div id="onboarding-step-3" className="space-y-6 sm:space-y-8 animate-fadeIn">
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Step 03 · Your Focus
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
                What would you like to improve?
              </h1>
              <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400">
                Select one or more goals across Daily Habits and Money.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
              {GOAL_OPTIONS.map((goal) => {
                const isSelected = selectedGoals.includes(goal.label);
                return (
                  <button
                    key={goal.id}
                    id={`onboarding-goal-${goal.id}`}
                    type="button"
                    onClick={() => toggleGoal(goal.label)}
                    className={`p-3.5 sm:p-4 rounded-2xl text-left transition-all cursor-pointer flex items-start gap-3 border ${
                      isSelected
                        ? 'bg-emerald-500/[0.08] dark:bg-emerald-500/[0.12] border-emerald-500/40 dark:border-emerald-500/30 shadow-xs'
                        : 'glass-card border-zinc-200/80 dark:border-white/10 hover:border-zinc-300 dark:hover:border-zinc-700'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isSelected
                          ? 'bg-emerald-500 text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      {isSelected ? <Check className="w-4 h-4 stroke-[3]" /> : goal.icon}
                    </div>

                    <div className="space-y-0.5 min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-50 leading-snug">
                        {goal.label}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-tight">
                        {goal.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 space-y-2.5">
              <div className="grid grid-cols-2 gap-3">
                <button
                  id="onboarding-step3-back"
                  type="button"
                  onClick={() => setStep(2)}
                  className="min-h-[52px] sm:min-h-[58px] px-4 rounded-2xl glass-card hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.99]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  id="onboarding-step3-continue"
                  type="button"
                  onClick={() => handleContinueStep3(false)}
                  className="min-h-[52px] sm:min-h-[58px] px-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 active:bg-black dark:bg-zinc-100 dark:hover:bg-white dark:active:bg-zinc-200 text-white dark:text-zinc-900 font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99]"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <button
                id="onboarding-step3-skip"
                type="button"
                onClick={() => handleContinueStep3(true)}
                className="w-full py-2.5 text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 font-medium transition-colors cursor-pointer text-center"
              >
                Skip for now
              </button>
            </div>
          </div>
        )}

        {/* STEP 04 — READY TO LAUNCH */}
        {step === 4 && (
          <div id="onboarding-step-4" className="space-y-6 sm:space-y-8 animate-fadeIn">
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Step 04 · Ready to Launch
              </span>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
                Your workspace is set.
              </h1>
              <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400">
                Welcome, <strong className="text-zinc-900 dark:text-zinc-100">{displayName || 'there'}</strong>.
              </p>
            </div>

            <div className="p-5 rounded-2xl glass-card border-zinc-200/80 dark:border-white/10 space-y-4">
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Selected Focus
                </p>
                {selectedGoals.length > 0 ? (
                  <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200 leading-relaxed">
                    {selectedGoals.join(' · ')}
                  </p>
                ) : (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    Daily habits &amp; personal money management
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-zinc-200/60 dark:border-white/10 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {personalizedMessage}
                </p>
              </div>
            </div>

            {submissionError && (
              <div
                id="onboarding-submission-error"
                className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{submissionError}</span>
              </div>
            )}

            <div className="pt-2 space-y-3">
              <button
                id="onboarding-finish-btn"
                type="button"
                disabled={isSubmitting || isLoading}
                onClick={handleFinalizeOnboarding}
                className="w-full min-h-[54px] sm:min-h-[60px] px-6 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-zinc-950 font-bold text-sm sm:text-base tracking-wide flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer active:scale-[0.99] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Preparing your workspace...</span>
                ) : (
                  <>
                    <span>Enter Daily Habits</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <button
                id="onboarding-step4-back"
                type="button"
                disabled={isSubmitting}
                onClick={() => setStep(3)}
                className="w-full py-2 text-xs text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 font-medium transition-colors cursor-pointer text-center"
              >
                Back to focus areas
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
