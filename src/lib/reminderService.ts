import { HabitItem } from '../types';

export interface ReminderPreferences {
  smartRemindersEnabled: boolean;
  browserNotificationsEnabled: boolean;
}

export interface UpcomingHabitReminder {
  habit: HabitItem;
  time24: string;
  timeLabel: string;
  minutesFromNow: number;
  status: 'overdue' | 'due_soon' | 'upcoming';
}

const PREF_KEY_PREFIX = 'dh_reminder_prefs_';

export const DEFAULT_REMINDER_PREFS: ReminderPreferences = {
  smartRemindersEnabled: true,
  browserNotificationsEnabled: false,
};

export function getReminderPreferences(uid?: string | null): ReminderPreferences {
  if (typeof window === 'undefined' || !uid) return { ...DEFAULT_REMINDER_PREFS };
  try {
    const raw = window.localStorage.getItem(`${PREF_KEY_PREFIX}${uid}`);
    if (!raw) return { ...DEFAULT_REMINDER_PREFS };
    const parsed = JSON.parse(raw);
    return {
      smartRemindersEnabled:
        typeof parsed.smartRemindersEnabled === 'boolean'
          ? parsed.smartRemindersEnabled
          : true,
      browserNotificationsEnabled:
        typeof parsed.browserNotificationsEnabled === 'boolean'
          ? parsed.browserNotificationsEnabled
          : false,
    };
  } catch {
    return { ...DEFAULT_REMINDER_PREFS };
  }
}

export function saveReminderPreferences(
  uid: string,
  prefs: ReminderPreferences
): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(`${PREF_KEY_PREFIX}${uid}`, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Parses common time strings such as "07:30", "7:30", "07:30 AM", "6:15 PM"
 * into normalized 24-hour minutes since midnight. Returns null if unparseable.
 */
export function parseTimeToMinutes(timeStr?: string | null): number | null {
  if (!timeStr || typeof timeStr !== 'string') return null;
  const trimmed = timeStr.trim();
  if (!trimmed) return null;

  const ampmMatch = trimmed.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)$/i);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const mins = ampmMatch[2] ? parseInt(ampmMatch[2], 10) : 0;
    const period = ampmMatch[3].toLowerCase();
    if (hours < 1 || hours > 12 || mins < 0 || mins > 59) return null;
    if (period === 'pm' && hours !== 12) hours += 12;
    if (period === 'am' && hours === 12) hours = 0;
    return hours * 60 + mins;
  }

  const hhmmMatch = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (hhmmMatch) {
    const hours = parseInt(hhmmMatch[1], 10);
    const mins = parseInt(hhmmMatch[2], 10);
    if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null;
    return hours * 60 + mins;
  }

  return null;
}

export function formatMinutesTo12h(totalMinutes: number): string {
  const safe = ((totalMinutes % 1440) + 1440) % 1440;
  const hours24 = Math.floor(safe / 60);
  const mins = safe % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(mins).padStart(2, '0')} ${period}`;
}

export function formatMinutesTo24h(totalMinutes: number): string {
  const safe = ((totalMinutes % 1440) + 1440) % 1440;
  const hours24 = Math.floor(safe / 60);
  const mins = safe % 60;
  return `${String(hours24).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

/**
 * Computes real upcoming (and due) habit reminders for today strictly from
 * the user's scheduled uncompleted habits that have a reminder or scheduled time.
 */
export function getUpcomingHabitReminders(
  todayHabits: HabitItem[],
  completedHabitsMap: Record<string, boolean>,
  now: Date = new Date()
): UpcomingHabitReminder[] {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const items: Array<UpcomingHabitReminder & { sortMinutes: number }> = [];

  for (const habit of todayHabits) {
    if (habit.archived) continue;
    if (completedHabitsMap[habit.id]) continue;
    if (habit.reminderEnabled === false) continue;

    const rawTime = habit.reminderTime || habit.time;
    const mins = parseTimeToMinutes(rawTime);
    if (mins === null) continue;

    const diff = mins - nowMinutes;
    let status: UpcomingHabitReminder['status'] = 'upcoming';
    if (diff < 0) {
      status = 'overdue';
    } else if (diff <= 60) {
      status = 'due_soon';
    }

    items.push({
      habit,
      time24: formatMinutesTo24h(mins),
      timeLabel: formatMinutesTo12h(mins),
      minutesFromNow: diff,
      status,
      sortMinutes: mins,
    });
  }

  // Sort due soon & upcoming ahead of long-overdue items, or chronologically by time
  items.sort((a, b) => {
    const rank = (s: UpcomingHabitReminder['status']) =>
      s === 'due_soon' ? 0 : s === 'upcoming' ? 1 : 2;
    const rDiff = rank(a.status) - rank(b.status);
    if (rDiff !== 0) return rDiff;
    return a.sortMinutes - b.sortMinutes;
  });

  return items.map(({ sortMinutes: _ignore, ...rest }) => rest);
}

export function getBrowserNotificationStatus():
  | NotificationPermission
  | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function sendHabitBrowserNotification(title: string, body: string): boolean {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return false;
  }
  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    });
    return true;
  } catch {
    return false;
  }
}
