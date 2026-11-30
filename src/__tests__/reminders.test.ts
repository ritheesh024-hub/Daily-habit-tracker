import {
  parseTimeToMinutes,
  formatMinutesTo12h,
  getUpcomingHabitReminders,
} from '../lib/reminderService';
import { HabitItem } from '../types';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: unknown) {
  if (condition) {
    console.log(`✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${testName}`, detail ?? '');
    failed++;
  }
}

console.log('--- RUNNING SMART HABIT REMINDERS TESTS ---\n');

// 1. Time parsing
assert(parseTimeToMinutes('07:30') === 450, 'Parses 24h HH:MM ("07:30") to 450 minutes');
assert(parseTimeToMinutes('6:15 PM') === 1095, 'Parses 12h PM ("6:15 PM") to 1095 minutes');
assert(parseTimeToMinutes('12:00 AM') === 0, 'Parses midnight ("12:00 AM") to 0 minutes');
assert(parseTimeToMinutes('12:30 PM') === 750, 'Parses noon half-hour ("12:30 PM") to 750 minutes');
assert(parseTimeToMinutes('') === null, 'Empty string returns null');
assert(parseTimeToMinutes('25:99') === null, 'Out-of-range time returns null');

// 2. Formatting
assert(formatMinutesTo12h(450) === '7:30 AM', 'Formats 450 mins to "7:30 AM"');
assert(formatMinutesTo12h(1095) === '6:15 PM', 'Formats 1095 mins to "6:15 PM"');

// 3. Upcoming habit reminders filtering & priority ordering
const sampleHabits: HabitItem[] = [
  { id: 'h1', name: 'Morning Reading', target: '20 min', icon: 'book', time: '08:00', order: 0 },
  { id: 'h2', name: 'Log Expenses', target: 'Daily', icon: 'check', reminderTime: '10:30', order: 1 },
  { id: 'h3', name: 'Evening Reflection', target: '5 min', icon: 'moon', time: '21:00', order: 2 },
  { id: 'h4', name: 'Completed Habit', target: 'Done', icon: 'check', time: '10:15', order: 3 },
  { id: 'h5', name: 'Muted Habit', target: 'Silent', icon: 'check', time: '10:20', reminderEnabled: false, order: 4 },
  { id: 'h6', name: 'Archived Habit', target: 'Old', icon: 'check', time: '10:10', archived: true, order: 5 },
  { id: 'h7', name: 'Untimed Habit', target: 'Anytime', icon: 'check', order: 6 },
];

const fakeNow = new Date(2026, 4, 15, 10, 0, 0); // 10:00 AM
const reminders = getUpcomingHabitReminders(sampleHabits, { h4: true }, fakeNow);

assert(reminders.length === 3, 'Excludes completed, muted, archived, and untimed habits', reminders);
assert(
  reminders[0]?.habit.id === 'h2' && reminders[0]?.status === 'due_soon',
  'Places due-soon reminder (within 60 mins) first'
);
assert(
  reminders[1]?.habit.id === 'h3' && reminders[1]?.status === 'upcoming',
  'Places later upcoming reminder second'
);
assert(
  reminders[2]?.habit.id === 'h1' && reminders[2]?.status === 'overdue',
  'Places earlier uncompleted reminder last'
);

console.log(`\n========================================`);
console.log(`TOTAL: ${passed} PASSED, ${failed} FAILED`);
console.log(`========================================\n`);

if (failed > 0) {
  process.exit(1);
}
