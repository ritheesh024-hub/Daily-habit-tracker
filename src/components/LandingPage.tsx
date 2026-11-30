import React from 'react';
import { motion, type Variants } from 'motion/react';
import {
  Wallet,
  PiggyBank,
  ShoppingBasket,
  BarChart3,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Check,
  Lock,
  Receipt,
  Sliders,
  Bell,
} from 'lucide-react';
import { DailyHabitsMark } from './DailyHabitsLogo';

interface LandingPageProps {
  onGetStarted: () => void;
  isLoading: boolean;
  error: string | null;
  notification?: string | null;
}

const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.04,
    },
  },
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  isLoading,
  error,
  notification,
}) => {
  return (
    <div className="min-h-screen bg-[#07090d] text-zinc-100 font-sans antialiased selection:bg-emerald-950 selection:text-emerald-200 transition-colors overflow-x-hidden">
      {/* 1. Header / Navigation */}
      <header
        id="landing-header"
        className="sticky top-0 z-50 bg-zinc-950/90 backdrop-blur-md border-b border-white/10"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div id="landing-logo" className="shrink-0">
              <DailyHabitsMark className="w-8 h-8 sm:w-9 sm:h-9" id="landing-header-mark" />
            </div>
            <span className="font-bold text-sm sm:text-base tracking-tight text-white whitespace-nowrap">
              Daily Habits
            </span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-xs sm:text-sm font-medium text-zinc-400">
            <a href="#habits" className="hover:text-white transition-colors whitespace-nowrap">
              Daily Habits
            </a>
            <a href="#money" className="hover:text-white transition-colors whitespace-nowrap">
              Money
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors whitespace-nowrap">
              How It Works
            </a>
            <a href="#privacy" className="hover:text-white transition-colors whitespace-nowrap">
              Privacy
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={onGetStarted}
              disabled={isLoading}
              className="text-xs sm:text-sm font-medium text-zinc-300 hover:text-white px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onGetStarted}
              disabled={isLoading}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-zinc-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-all active:scale-95 cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="relative pt-14 sm:pt-24 pb-16 sm:pb-24 px-4 sm:px-6 overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[420px] bg-gradient-to-b from-emerald-500/10 via-zinc-900/20 to-transparent blur-3xl pointer-events-none -z-10"
        />

        <div className="max-w-4xl mx-auto text-center flex flex-col items-center">
          <p className="text-xs font-mono font-semibold uppercase tracking-[0.2em] text-emerald-400 mb-4">
            Daily Habits · Personal Money
          </p>

          <motion.h1
            id="landing-hero-headline"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-white leading-[1.12] max-w-3xl"
          >
            Build Better Habits.
            <br />
            <span className="text-emerald-400">Manage Your Money.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="text-sm sm:text-base md:text-lg text-zinc-400 mt-5 max-w-2xl leading-relaxed"
          >
            One calm, focused workspace for daily habit consistency, streaks, and smart reminders — paired with real personal finance tracking for expenses, monthly budgets, savings, and groceries.
          </motion.p>

          {notification && (
            <motion.div
              id="landing-status-notification"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md mt-5 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800 text-xs text-emerald-200 flex items-center gap-2.5 text-left"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-semibold leading-relaxed">{notification}</span>
            </motion.div>
          )}

          {error && (
            <motion.div
              id="landing-auth-error"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md mt-4 p-3 rounded-xl bg-red-950/40 border border-red-800 text-xs text-red-300 flex items-center gap-2 text-left"
            >
              <span className="font-bold text-red-400 shrink-0">!</span>
              <span className="leading-relaxed">{error}</span>
            </motion.div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16 }}
            className="mt-8 w-full max-w-sm flex flex-col sm:flex-row items-center justify-center gap-3 z-20"
          >
            <button
              id="landing-primary-cta"
              type="button"
              disabled={isLoading}
              onClick={onGetStarted}
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-sm sm:text-base rounded-xl transition-all active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer group"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4 text-zinc-950" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  <span>Connecting...</span>
                </span>
              ) : (
                <>
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.3 8.9 5 12 5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.3 14.7c-.2-.7-.4-1.5-.4-2.7s.2-2 .4-2.7L1.6 6.4C.6 8.3 0 10.1 0 12s.6 3.7 1.6 5.6l3.7-2.9z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.3-6.7-5.3L1.6 16c1.9 3.8 5.8 7 10.4 7z"
                    />
                  </svg>
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4 text-zinc-950 group-hover:translate-x-0.5 transition-transform" />
                </>
              )}
            </button>

            <a
              href="#habits"
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center px-5 py-3 bg-zinc-900 border border-white/10 hover:border-white/20 rounded-xl text-xs sm:text-sm font-semibold text-zinc-300 hover:text-white transition-colors"
            >
              Explore Workspace
            </a>
          </motion.div>
        </div>
      </section>

      {/* 3. Two Focused Modules Overview */}
      <section className="py-10 px-4 sm:px-6 border-y border-white/10 bg-zinc-950/70">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-zinc-900 border border-white/10 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white">Daily Habits</h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Checklists, streaks, notes, analytics, and weekly routines.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900 border border-white/10 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white">Expenses &amp; Budgets</h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Daily expenses, income, and category-wise monthly budgets.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900 border border-white/10 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center shrink-0">
              <PiggyBank className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white">Savings &amp; Goals</h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Multi-account balances, deposits, withdrawals, and targets.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-900 border border-white/10 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0">
              <ShoppingBasket className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white">Grocery Tracker</h3>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                Weekly lists with estimated vs actual checkout tracking.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Module 1: Daily Habits */}
      <section id="habits" className="py-16 sm:py-22 px-4 sm:px-6 bg-zinc-950">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-60px' }}
            variants={fadeInUp}
            className="max-w-xl mb-10"
          >
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
              Module 01
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mt-1.5">
              Daily Habits Without Clutter
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2 leading-relaxed">
              Build reliable daily momentum with custom habits, streaks, reflections, milestones, smart reminders, and an optional weekly planner.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-60px' }}
            variants={staggerContainer}
            className="grid grid-cols-1 md:grid-cols-3 gap-5"
          >
            <motion.div
              variants={fadeInUp}
              className="rounded-2xl p-6 bg-zinc-900 border border-white/10 space-y-3"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              <h3 className="text-base font-bold text-white">Daily Checklists &amp; Notes</h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Check off custom habits each day, add personal notes, and inspect past dates whenever you need.
              </p>
            </motion.div>

            <motion.div
              variants={fadeInUp}
              className="rounded-2xl p-6 bg-zinc-900 border border-white/10 space-y-3"
            >
              <Bell className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-white">Smart Reminders &amp; Schedule</h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                See upcoming scheduled habits on your Overview, sync with Google Calendar, or map out an optional weekly planner.
              </p>
            </motion.div>

            <motion.div
              variants={fadeInUp}
              className="rounded-2xl p-6 bg-zinc-900 border border-white/10 space-y-3"
            >
              <BarChart3 className="w-5 h-5 text-blue-400" />
              <h3 className="text-base font-bold text-white">Streaks, Analytics &amp; Milestones</h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Review real 7-day, 30-day, and monthly completion trends alongside personal goals and unlocked milestones.
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* 5. Module 2: Money */}
      <section id="money" className="py-16 sm:py-22 px-4 sm:px-6 border-t border-white/10 bg-[#090c10]">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 items-center">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-60px' }}
            variants={fadeInUp}
            className="space-y-4"
          >
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
              Module 02
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Personal Money Management Built for Accuracy
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              Every figure comes directly from your saved financial records — keeping ordinary expenses, income inflows, and savings transfers strictly separated.
            </p>

            <ul className="space-y-2.5 text-xs text-zinc-300">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Daily expenses, income &amp; allowance in one unified ledger</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Monthly &amp; category-wise budgets with live variance</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Savings accounts, deposits, withdrawals &amp; dedicated goals</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Grocery planning, spending analytics &amp; monthly reports</span>
              </li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.45 }}
            className="rounded-2xl p-5 sm:p-6 bg-zinc-900 border border-white/10 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold text-white">Clean Two-Module Architecture</span>
              </div>
              <span className="text-[11px] font-mono text-zinc-400">Real Persisted Data</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/5">
                <span className="text-[10px] font-mono text-zinc-400 uppercase block">Ledger</span>
                <span className="text-sm font-semibold text-white mt-1 block">Income · Expense · Transfer</span>
              </div>
              <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/5">
                <span className="text-[10px] font-mono text-zinc-400 uppercase block">Budgets</span>
                <span className="text-sm font-semibold text-emerald-400 mt-1 block">Category Limits</span>
              </div>
              <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/5">
                <span className="text-[10px] font-mono text-zinc-400 uppercase block">Savings</span>
                <span className="text-sm font-semibold text-white mt-1 block">Accounts &amp; Goals</span>
              </div>
              <div className="p-3.5 rounded-xl bg-zinc-950/80 border border-white/5">
                <span className="text-[10px] font-mono text-zinc-400 uppercase block">Groceries</span>
                <span className="text-sm font-semibold text-white mt-1 block">Est. vs Checkout</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-zinc-950/80 border border-white/5 flex items-center justify-between text-xs text-zinc-300">
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-zinc-400" />
                <span>4 focused sections</span>
              </span>
              <span className="font-mono text-zinc-400">Overview · Daily Habits · Money · Profile</span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 6. How It Works */}
      <section id="how-it-works" className="py-14 sm:py-20 px-4 sm:px-6 border-t border-white/10 bg-zinc-950">
        <div className="max-w-4xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              How It Works
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 mt-2">
              Simple daily workflows built for long-term clarity.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5 text-left">
            <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10">
              <span className="text-xs font-mono font-bold text-emerald-400 mb-1.5 block">01</span>
              <h3 className="text-xs font-bold text-white">Sign in with Google</h3>
              <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                Your habits and financial ledger sync privately to your account.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10">
              <span className="text-xs font-mono font-bold text-emerald-400 mb-1.5 block">02</span>
              <h3 className="text-xs font-bold text-white">Set habits &amp; budgets</h3>
              <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                Customize daily checklists, reminders, monthly limits, and savings accounts.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10">
              <span className="text-xs font-mono font-bold text-emerald-400 mb-1.5 block">03</span>
              <h3 className="text-xs font-bold text-white">Track every day</h3>
              <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                Check off habits, jot reflections, and record expenses, income, and groceries.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10">
              <span className="text-xs font-mono font-bold text-emerald-400 mb-1.5 block">04</span>
              <h3 className="text-xs font-bold text-white">Review clear reports</h3>
              <p className="text-[11px] text-zinc-400 mt-1 leading-relaxed">
                Inspect habit consistency, budget variance, and savings progress in real time.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Privacy Section */}
      <section id="privacy" className="py-14 sm:py-20 px-4 sm:px-6 border-t border-white/10 bg-[#090c10]">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Private by Default
          </h2>

          <p className="text-xs sm:text-sm text-zinc-400 max-w-xl mx-auto leading-relaxed">
            Your habits, notes, expenses, income, budgets, and savings records are scoped exclusively to your authenticated account — with zero location or GPS tracking.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl mx-auto pt-2">
            <div className="p-3.5 rounded-xl bg-zinc-900 border border-white/10 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-zinc-300">
                <span className="font-semibold text-white block">Owner-Only Firestore Rules</span>
                <span>Every habit and financial record is isolated to your account UID.</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-zinc-900 border border-white/10 flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="text-xs text-zinc-300">
                <span className="font-semibold text-white block">Full JSON Data Export</span>
                <span>Download a full backup or manage your personal data anytime.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. Final CTA */}
      <section className="py-16 sm:py-22 px-4 sm:px-6 border-t border-white/10 bg-zinc-950">
        <div className="max-w-xl mx-auto text-center flex flex-col items-center">
          <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
            Stay Consistent. Stay on Budget.
          </h2>

          <p className="text-xs sm:text-sm md:text-base text-zinc-400 mt-2.5 max-w-md">
            Daily Habits and Money management unified in one calm, reliable app.
          </p>

          <div className="mt-6 w-full max-w-xs">
            <button
              type="button"
              disabled={isLoading}
              onClick={onGetStarted}
              className="w-full min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-bold text-sm sm:text-base rounded-xl transition-all active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer group"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4 text-zinc-950 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </section>

      {/* 9. Footer */}
      <footer className="py-8 px-4 sm:px-6 border-t border-white/10 bg-[#07090d] text-xs text-zinc-500">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <DailyHabitsMark className="w-5 h-5" id="landing-footer-mark" />
            <span className="font-bold text-white text-xs">Daily Habits</span>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium">
            <a href="#habits" className="hover:text-white transition-colors">
              Daily Habits
            </a>
            <a href="#money" className="hover:text-white transition-colors">
              Money
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#privacy" className="hover:text-white transition-colors">
              Privacy
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
