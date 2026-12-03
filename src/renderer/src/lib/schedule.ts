import type { Activity } from '../../../shared/types'

export function minutesFromTime(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

export function formatTime(time: string): string {
  const [hours, minutes] = time.split(':').map(Number)
  const date = new Date()
  date.setHours(hours, minutes, 0, 0)
  return new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(date)
}

export function durationLabel(start: string, end: string): string {
  const duration = minutesFromTime(end) - minutesFromTime(start)
  const hours = Math.floor(duration / 60)
  const minutes = duration % 60
  if (hours === 0) return `${minutes} min`
  if (minutes === 0) return `${hours} hr`
  return `${hours} hr ${minutes} min`
}

export function activityAtTime(activities: Activity[], now = new Date()): Activity | undefined {
  const minute = now.getHours() * 60 + now.getMinutes()
  return activities.find(
    (activity) =>
      minutesFromTime(activity.start) <= minute && minute < minutesFromTime(activity.end)
  )
}

export function getNextActivity(activities: Activity[], now = new Date()): Activity | undefined {
  const minute = now.getHours() * 60 + now.getMinutes()
  return activities.find((activity) => minutesFromTime(activity.start) > minute)
}

export function getTodayKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function remainingTime(activity: Activity, now = new Date()): string {
  const end = new Date(now)
  const [hours, minutes] = activity.end.split(':').map(Number)
  end.setHours(hours, minutes, 0, 0)
  const remaining = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 60_000))
  const hoursLeft = Math.floor(remaining / 60)
  const minutesLeft = remaining % 60
  if (hoursLeft === 0) return `${minutesLeft}m left`
  return `${hoursLeft}h ${String(minutesLeft).padStart(2, '0')}m left`
}

export function reminderKey(activity: Activity, date = new Date()): string {
  return `${getTodayKey(date)}:${activity.id}:${activity.start}`
}
