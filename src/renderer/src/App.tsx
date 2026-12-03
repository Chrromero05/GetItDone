import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  Coffee,
  Ellipsis,
  BellRing,
  Plus,
  Sparkles,
  Square,
  Sunrise,
  Trash2
} from 'lucide-react'
import type { Activity, ActivityDraft, ActivityType } from '../../shared/types'
import ActivityDialog from './components/ActivityDialog'
import {
  loadActivities,
  loadSentReminders,
  saveActivities,
  saveSentReminders
} from './lib/storage'
import {
  activityAtTime,
  durationLabel,
  formatTime,
  getNextActivity,
  getTodayKey,
  minutesFromTime,
  reminderKey,
  remainingTime
} from './lib/schedule'

const typeStyles: Record<ActivityType, string> = {
  Work: 'type-work',
  Personal: 'type-personal',
  'Free Time': 'type-free'
}

function dateLabel(date: Date): string {
  return new Intl.DateTimeFormat('en', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  }).format(date)
}

function clockLabel(date: Date): string {
  return new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(date)
}

export default function App() {
  const [activities, setActivities] = useState<Activity[]>(loadActivities)
  const [now, setNow] = useState(() => new Date())
  const [dialogActivity, setDialogActivity] = useState<Activity | null | undefined>(undefined)
  const [menuId, setMenuId] = useState<string | null>(null)
  const [activeWorkAlarm, setActiveWorkAlarm] = useState<Activity | null>(null)
  const [alarmError, setAlarmError] = useState('')
  const alarmAudioRef = useRef<AudioContext | null>(null)

  useEffect(() => () => {
    const context = alarmAudioRef.current
    if (context && context.state !== 'closed') {
      void context.close().catch((error: unknown) => {
        console.error('Unable to stop the work activity alarm.', error)
      })
    }
  }, [])

  useEffect(() => {
    saveActivities(activities)
  }, [activities])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 15_000)
    return () => window.clearInterval(timer)
  }, [])

  const sortedActivities = useMemo(
    () => [...activities].sort((a, b) => a.start.localeCompare(b.start)),
    [activities]
  )
  const current = activityAtTime(sortedActivities, now)
  const next = getNextActivity(sortedActivities, now)

  const stopWorkAlarm = useCallback(() => {
    const context = alarmAudioRef.current
    alarmAudioRef.current = null
    setActiveWorkAlarm(null)
    if (context && context.state !== 'closed') {
      void context.close().catch((error: unknown) => {
        console.error('Unable to stop the work activity alarm.', error)
      })
    }
  }, [])

  const startWorkAlarm = useCallback(async (activity: Activity) => {
    if (!window.AudioContext) {
      throw new Error('Audio playback is not supported on this device.')
    }

    const context = new window.AudioContext()
    try {
      await context.resume()
      if (context.state !== 'running') {
        throw new Error('Audio playback could not be started.')
      }

      const sampleRate = context.sampleRate
      const buffer = context.createBuffer(1, Math.floor(sampleRate * 1.1), sampleRate)
      const samples = buffer.getChannelData(0)
      const pulses = [
        [0, 0.12],
        [0.2, 0.32],
        [0.55, 0.67],
        [0.75, 0.87]
      ]

      for (let index = 0; index < samples.length; index += 1) {
        const time = index / sampleRate
        const pulse = pulses.find(([start, end]) => time >= start && time < end)
        if (!pulse) continue

        const [start, end] = pulse
        const edge = Math.min(time - start, end - time, 0.01)
        const envelope = Math.max(0, edge / 0.01) * 0.2
        samples[index] = Math.sin(2 * Math.PI * 880 * time) * envelope
      }

      const source = context.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.connect(context.destination)
      source.start()
      alarmAudioRef.current = context
      setAlarmError('')
      setActiveWorkAlarm(activity)
    } catch (error) {
      await context.close()
      throw error
    }
  }, [])

  useEffect(() => {
    const justStarted = sortedActivities.find(
      (activity) => activity.start === `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    )
    if (!justStarted) return

    const key = reminderKey(justStarted, now)
    const sent = loadSentReminders()
    if (sent.includes(key)) return

    window.getItDone.notify(
      'Time for your next activity',
      `${justStarted.name} · ${durationLabel(justStarted.start, justStarted.end)} · ${formatTime(justStarted.start)} – ${formatTime(justStarted.end)}`
    )
    if (justStarted.type === 'Work') {
      void startWorkAlarm(justStarted).catch((error: unknown) => {
        console.error('Unable to start the work activity alarm.', error)
        setAlarmError('The work alarm could not play audio. Check your device sound settings.')
      })
    }
    saveSentReminders([...sent, key].slice(-100))
  }, [now, sortedActivities, startWorkAlarm])

  const closeDialog = useCallback(() => setDialogActivity(undefined), [])

  function saveActivity(draft: ActivityDraft) {
    if (dialogActivity) {
      setActivities((currentActivities) =>
        currentActivities.map((activity) =>
          activity.id === dialogActivity.id ? { ...activity, ...draft } : activity
        )
      )
    } else {
      setActivities((currentActivities) => [
        ...currentActivities,
        { ...draft, id: crypto.randomUUID() }
      ])
    }
    closeDialog()
  }

  function toggleCompleted(activity: Activity) {
    const today = getTodayKey(now)
    setActivities((currentActivities) =>
      currentActivities.map((item) =>
        item.id === activity.id
          ? { ...item, completedOn: item.completedOn === today ? undefined : today }
          : item
      )
    )
  }

  function deleteActivity(activity: Activity) {
    setActivities((currentActivities) => currentActivities.filter((item) => item.id !== activity.id))
    setMenuId(null)
  }

  const completedCount = sortedActivities.filter((activity) => activity.completedOn === getTodayKey(now)).length
  const currentTime = now.getHours() * 60 + now.getMinutes()

  return (
    <div className="app-shell" onClick={() => menuId && setMenuId(null)}>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><CheckCheck size={18} strokeWidth={2.2} /></div>
          <span>getitdone<span className="brand-period">.</span></span>
        </div>

        <div className="side-section">
          <p className="side-heading">WORKSPACE</p>
          <button className="nav-item nav-item-active">
            <Clock3 size={16} /><span>My day</span><span className="nav-count">{sortedActivities.length}</span>
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Sparkles size={15} className="text-accent" />
            <p>A little progress<br />every day adds up.</p>
          </div>
          <p className="sidebar-version">GETITDONE <span>·</span> YOUR DAILY SPACE</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Workspace <ChevronRight size={13} /> <span>My day</span></div>
          <div className="topbar-date"><span className="live-dot" /> {clockLabel(now)}</div>
        </header>

        <div className="dashboard">
          <section className="page-heading">
            <div>
              <p className="eyebrow">{dateLabel(now).toUpperCase()}</p>
              <h1>Make today <span>count.</span></h1>
              <p className="heading-subtitle">A little structure goes a long way. Here's your plan.</p>
            </div>
            <button className="button-primary add-top" onClick={() => setDialogActivity(null)}>
              <Plus size={16} /> Add activity
            </button>
          </section>

          <section className="focus-grid">
            <div className="focus-card current-card">
              <div className="focus-card-top">
                <span className="focus-label"><span className="live-dot" /> HAPPENING NOW</span>
                <span className="focus-icon"><Sparkles size={17} /></span>
              </div>
              {current ? (
                <>
                  <div className="focus-title-row">
                    <h2>{current.name}</h2>
                    <span className={`type-pill ${typeStyles[current.type]}`}>{current.type}</span>
                  </div>
                  <p className="focus-detail">{current.description || `${formatTime(current.start)} – ${formatTime(current.end)}`}</p>
                  <div className="focus-bottom">
                    <span><Clock3 size={14} /> {remainingTime(current, now)}</span>
                    <span>{formatTime(current.start)} <span className="time-separator">→</span> {formatTime(current.end)}</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(100, Math.max(0, ((currentTime - minutesFromTime(current.start)) / (minutesFromTime(current.end) - minutesFromTime(current.start))) * 100))}%`
                      }}
                    />
                  </div>
                </>
              ) : (
                <div className="focus-empty">
                  <h2>{next ? 'A moment to breathe.' : 'Your day is yours.'}</h2>
                  <p>{next ? `Up next at ${formatTime(next.start)} — ${next.name}` : 'No activity in progress right now.'}</p>
                </div>
              )}
            </div>

            <div className="up-next-card">
              <div className="focus-card-top">
                <span className="focus-label">COMING UP</span>
                <span className="focus-icon next-icon"><ArrowUpRight size={17} /></span>
              </div>
              {next ? (
                <>
                  <span className="next-time">{formatTime(next.start)}</span>
                  <h2>{next.name}</h2>
                  <p>{next.description || `${durationLabel(next.start, next.end)} planned`}</p>
                  <div className={`type-pill ${typeStyles[next.type]}`}>{next.type}</div>
                </>
              ) : (
                <div className="next-empty">
                  <Coffee size={18} />
                  <h2>Nothing on deck</h2>
                  <p>Enjoy the open space in your day.</p>
                </div>
              )}
            </div>
          </section>

          <section className="timeline-section">
            <div className="timeline-header">
              <div>
                <div className="timeline-title-row">
                  <h2>Your schedule</h2>
                  <span className="schedule-count">{sortedActivities.length}</span>
                </div>
                <p className="timeline-caption">{completedCount ? `${completedCount} of ${sortedActivities.length} wrapped up` : 'Everything you have planned for today'}</p>
              </div>
              <div className="timeline-legend">
                <span><i className="legend-dot work-dot" /> Work</span>
                <span><i className="legend-dot personal-dot" /> Personal</span>
                <span><i className="legend-dot free-dot" /> Free time</span>
              </div>
            </div>

            {sortedActivities.length ? (
              <div className="timeline">
                {sortedActivities.map((activity) => {
                  const isCurrent = current?.id === activity.id
                  const isPast = minutesFromTime(activity.end) <= currentTime
                  const isComplete = activity.completedOn === getTodayKey(now)
                  return (
                    <article className={`timeline-row ${isCurrent ? 'row-current' : ''} ${isComplete ? 'row-complete' : ''}`} key={activity.id}>
                      <div className="timeline-time">
                        <span>{formatTime(activity.start)}</span>
                        <span className="timeline-end">{formatTime(activity.end)}</span>
                      </div>
                      <div className={`timeline-marker ${typeStyles[activity.type]}`}>
                        <span />
                      </div>
                      <div className="activity-card">
                        <div className="activity-main">
                          <div className="activity-title-line">
                            <h3>{activity.name}</h3>
                            <span className={`type-pill ${typeStyles[activity.type]}`}>{activity.type}</span>
                            {isCurrent && <span className="now-tag"><i /> NOW</span>}
                            {isPast && !isComplete && !isCurrent && <span className="past-tag">PAST</span>}
                          </div>
                          {activity.description && <p className="activity-description">{activity.description}</p>}
                          <span className="activity-duration">{durationLabel(activity.start, activity.end)}</span>
                        </div>
                        <div className="activity-actions">
                          <button
                            className={`complete-button ${isComplete ? 'is-complete' : ''}`}
                            aria-label={isComplete ? 'Mark as not completed' : 'Mark as completed'}
                            title={isComplete ? 'Mark as not completed' : 'Mark as completed'}
                            onClick={() => toggleCompleted(activity)}
                          >
                            <Check size={14} />
                          </button>
                          <div className="menu-wrap" onClick={(event) => event.stopPropagation()}>
                            <button
                              className="icon-button more-button"
                              aria-label={`More options for ${activity.name}`}
                              onClick={() => setMenuId(menuId === activity.id ? null : activity.id)}
                            >
                              <Ellipsis size={18} />
                            </button>
                            {menuId === activity.id && (
                              <div className="activity-menu">
                                <button onClick={() => { setDialogActivity(activity); setMenuId(null) }}>Edit activity</button>
                                <button className="delete-option" onClick={() => deleteActivity(activity)}><Trash2 size={14} /> Delete activity</button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <div className="empty-schedule">
                <div className="empty-icon"><Sunrise size={21} /></div>
                <h3>Start with one thing</h3>
                <p>Give your day a little shape. Add your first activity to get going.</p>
                <button className="button-secondary" onClick={() => setDialogActivity(null)}><Plus size={15} /> Add your first activity</button>
              </div>
            )}
          </section>

          <footer className="dashboard-footer">
            <span>One thing at a time.</span>
            <span>Made for your day <span className="footer-spark">✳</span></span>
          </footer>
        </div>
      </main>

      {dialogActivity !== undefined && (
        <ActivityDialog activity={dialogActivity ?? undefined} onClose={closeDialog} onSave={saveActivity} />
      )}
      {activeWorkAlarm && (
        <div className="alarm-overlay">
          <section
            className="work-alarm-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="work-alarm-title"
            aria-describedby="work-alarm-description"
          >
            <div className="alarm-icon"><BellRing size={22} /></div>
            <p className="eyebrow">TIME TO FOCUS</p>
            <h2 id="work-alarm-title">{activeWorkAlarm.name}</h2>
            <p id="work-alarm-description">
              Your work block has started. The alarm will keep sounding until you stop it and get started.
            </p>
            <button className="alarm-stop-button" autoFocus onClick={stopWorkAlarm}>
              <Square size={15} fill="currentColor" /> Stop alarm &amp; start work
            </button>
          </section>
        </div>
      )}
      {alarmError && (
        <div className="alarm-error" role="alert">
          <span>{alarmError}</span>
          <button onClick={() => setAlarmError('')}>Dismiss</button>
        </div>
      )}
    </div>
  )
}
