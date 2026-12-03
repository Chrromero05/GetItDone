export type ActivityType = 'Work' | 'Personal' | 'Free Time'

export interface Activity {
  id: string
  name: string
  start: string
  end: string
  type: ActivityType
  description: string
  completedOn?: string
}

export interface ActivityDraft {
  name: string
  start: string
  end: string
  type: ActivityType
  description: string
}
