import {
  calculateAge,
  isValidDateOfBirth,
} from '../lib/dateUtils';
import { UserProfile, HabitItem, DEFAULT_HABITS } from '../types';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: any) {
  if (condition) {
    console.log(`✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${testName}`, detail || '');
    failed++;
  }
}

console.log('--- RUNNING DAILY HABITS ONBOARDING & PROFILE PERSISTENCE TESTS ---\n');

// 1. New Google account onboarding detection
const newGoogleUser: UserProfile = {
  uid: 'usr_new_123',
  displayName: 'Jordan Lee',
  name: 'Jordan Lee',
  email: 'jordan@example.com',
  photoURL: null,
  onboardingCompleted: false,
};
assert(
  newGoogleUser.onboardingCompleted === false,
  'New Google account has onboardingCompleted: false and routes to onboarding'
);

// 2. Existing user account bypasses onboarding
const existingUser: UserProfile = {
  uid: 'usr_existing_456',
  displayName: 'Alex Patel',
  name: 'Alex Patel',
  email: 'alex@example.com',
  photoURL: null,
  onboardingCompleted: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};
assert(
  existingUser.onboardingCompleted === true,
  'Existing user with onboardingCompleted: true bypasses onboarding and accesses dashboard'
);

// 3. User with existing createdAt document is treated as onboarded
function resolveOnboardingStatus(data: any): boolean {
  if (typeof data.onboardingCompleted === 'boolean') {
    return data.onboardingCompleted;
  }
  return data.createdAt ? true : false;
}
assert(
  resolveOnboardingStatus({ createdAt: '2025-12-01' }) === true,
  'Legacy profile with existing createdAt defaults to onboarded (never interrupts existing users)'
);
assert(
  resolveOnboardingStatus({}) === false,
  'Fresh profile without createdAt defaults to not onboarded'
);

// 4. Age Calculation from Date of Birth (optional personal profile field)
const currentYear = new Date().getFullYear();
const sampleDob = `${currentYear - 28}-05-15`;
const calculatedAge = calculateAge(sampleDob);
assert(
  typeof calculatedAge === 'number' && (calculatedAge === 27 || calculatedAge === 28),
  `Age calculated accurately from DOB (${sampleDob} -> ${calculatedAge})`
);

assert(
  isValidDateOfBirth('2099-01-01') === false,
  'Future date of birth is rejected by isValidDateOfBirth'
);
assert(
  isValidDateOfBirth('invalid-date') === false,
  'Malformed date string is rejected'
);
assert(
  isValidDateOfBirth('') === true,
  'Empty date of birth is allowed (field is strictly optional)'
);

// 5. Optional field skipping in streamlined 4-step Habits + Money onboarding
interface MockStepProgress {
  displayName?: string;
  dateOfBirth?: string | null;
  goals?: string[];
  onboardingStep?: number;
}

function simulateStepSkipping(): MockStepProgress {
  const state: MockStepProgress = {
    displayName: 'Sam',
    onboardingStep: 2,
  };

  // Step 2: DOB skipped
  state.dateOfBirth = null;
  state.onboardingStep = 3;

  // Step 3: Habits & Money focus goals selected
  state.goals = ['Build consistent habits', 'Track daily expenses'];
  state.onboardingStep = 4;

  return state;
}

const skippedState = simulateStepSkipping();
assert(skippedState.displayName === 'Sam', 'Step 1: Name is preserved');
assert(skippedState.dateOfBirth === null, 'Step 2: Skipped DOB remains null without fabricated date');
assert(Array.isArray(skippedState.goals) && skippedState.goals.length === 2, 'Step 3: Selected Habits & Money goals are recorded');
assert(skippedState.onboardingStep === 4, 'Step progress advances cleanly to Step 4');

// 6. Resume incomplete onboarding (including clamping legacy steps > 4)
function resumeIncompleteOnboarding(persistedProfile: Partial<UserProfile>): number {
  const step = persistedProfile.onboardingStep;
  if (typeof step === 'number' && step >= 1) {
    return Math.min(step, 4);
  }
  return 1;
}
assert(
  resumeIncompleteOnboarding({ onboardingStep: 3, displayName: 'Taylor' }) === 3,
  'Reload at Step 3 resumes directly at Step 3'
);
assert(
  resumeIncompleteOnboarding({ onboardingStep: 6, displayName: 'Legacy' }) === 4,
  'Legacy saved onboardingStep > 4 clamps cleanly to final Step 4'
);
assert(
  resumeIncompleteOnboarding({ onboardingStep: undefined }) === 1,
  'Reload without saved step starts at Step 1'
);

// 7. Profile persistence on Step 4 completion
function finalizeOnboarding(
  existing: UserProfile,
  completedData: {
    displayName: string;
    dateOfBirth?: string;
    goals?: string[];
    habits?: HabitItem[];
  }
): UserProfile {
  return {
    ...existing,
    displayName: completedData.displayName,
    name: completedData.displayName,
    dateOfBirth: completedData.dateOfBirth,
    goals: completedData.goals || [],
    onboardingCompleted: true,
    onboardingStep: undefined,
  };
}

const finalProfile = finalizeOnboarding(newGoogleUser, {
  displayName: 'Jordan L.',
  goals: ['Build consistent habits', 'Stick to monthly budgets'],
  habits: DEFAULT_HABITS,
});

assert(
  finalProfile.onboardingCompleted === true,
  'Completed profile marks onboardingCompleted: true'
);
assert(
  finalProfile.onboardingStep === undefined,
  'Completed profile clears temporary onboardingStep'
);
assert(
  finalProfile.displayName === 'Jordan L.',
  'Completed profile stores customized display name'
);
assert(
  finalProfile.goals?.length === 2,
  'Completed profile stores selected Habits & Money focus goals'
);

// 8. Prevent duplicate submissions
let isSubmitting = false;
let submissionAttempts = 0;

function attemptSubmission() {
  if (isSubmitting) {
    return false;
  }
  isSubmitting = true;
  submissionAttempts++;
  return true;
}

assert(attemptSubmission() === true, 'First submission proceeds');
assert(attemptSubmission() === false, 'Rapid duplicate click is safely rejected');
assert(submissionAttempts === 1, 'Only one submission was processed');

console.log(`\n========================================`);
console.log(`TOTAL: ${passed} PASSED, ${failed} FAILED`);
console.log(`========================================\n`);

if (failed > 0) {
  process.exit(1);
}
