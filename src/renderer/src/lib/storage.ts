import type { Activity } from '../../../shared/types'

const STORAGE_KEY = 'getitdone.activities.v1'

export function loadActivities(): Activity[] {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (!stored) return []

  try {
    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed) || !parsed.every(isActivity)) {
      throw new Error('Saved activities have an invalid format.')
    }
    return parsed
  } catch (error) {
    console.error('Unable to load saved activities.', error)
    return []
  }
}

export function saveActivities(activities: Activity[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(activities))
}

export function loadSentReminders(): string[] {
  const stored = localStorage.getItem('getitdone.reminders.v1')
  if (!stored) return []

  try {
    const parsed: unknown = JSON.parse(stored)
    if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
      throw new Error('Saved reminders have an invalid format.')
    }
    return parsed
  } catch (error) {
    console.error('Unable to load sent reminders.', error)
    return []
  }
}

export function saveSentReminders(reminders: string[]): void {
  localStorage.setItem('getitdone.reminders.v1', JSON.stringify(reminders))
}

function isActivity(value: unknown): value is Activity {
  if (typeof value !== 'object' || value === null) return false

  const activity = value as Record<string, unknown>
  return (
    typeof activity.id === 'string' &&
    typeof activity.name === 'string' &&
    typeof activity.start === 'string' &&
    /^\d{2}:\d{2}$/.test(activity.start) &&
    typeof activity.end === 'string' &&
    /^\d{2}:\d{2}$/.test(activity.end) &&
    (activity.type === 'Work' || activity.type === 'Personal' || activity.type === 'Free Time') &&
    typeof activity.description === 'string' &&
    (activity.completedOn === undefined || typeof activity.completedOn === 'string')
  )
}
