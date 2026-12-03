import { useEffect, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { Activity, ActivityDraft, ActivityType } from '../../../shared/types'

interface ActivityDialogProps {
  activity?: Activity
  onClose: () => void
  onSave: (draft: ActivityDraft) => void
}

const emptyDraft: ActivityDraft = {
  name: '',
  start: '09:00',
  end: '10:00',
  type: 'Work',
  description: ''
}

export default function ActivityDialog({ activity, onClose, onSave }: ActivityDialogProps) {
  const [draft, setDraft] = useState<ActivityDraft>(activity ?? emptyDraft)
  const [error, setError] = useState('')

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (draft.end <= draft.start) {
      setError('End time needs to be later than start time.')
      return
    }
    onSave({ ...draft, name: draft.name.trim(), description: draft.description.trim() })
  }

  function update<K extends keyof ActivityDraft>(key: K, value: ActivityDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
    setError('')
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <form className="activity-dialog" onSubmit={submit}>
        <div className="flex items-start justify-between">
          <div>
            <p className="eyebrow">{activity ? 'MAKE A CHANGE' : 'PLAN YOUR TIME'}</p>
            <h2>{activity ? 'Edit activity' : 'New activity'}</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <label className="field-label mt-6">
          Activity name
          <input
            autoFocus
            required
            maxLength={70}
            placeholder="e.g. Focus time"
            value={draft.name}
            onChange={(event) => update('name', event.target.value)}
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="field-label">
            Starts
            <input type="time" required value={draft.start} onChange={(event) => update('start', event.target.value)} />
          </label>
          <label className="field-label">
            Ends
            <input type="time" required value={draft.end} onChange={(event) => update('end', event.target.value)} />
          </label>
        </div>

        <label className="field-label">
          Type
          <select
            value={draft.type}
            onChange={(event) => update('type', event.target.value as ActivityType)}
          >
            <option>Work</option>
            <option>Personal</option>
            <option>Free Time</option>
          </select>
        </label>

        <label className="field-label">
          Description <span className="optional">(optional)</span>
          <textarea
            rows={3}
            maxLength={180}
            placeholder="A little context for this block…"
            value={draft.description}
            onChange={(event) => update('description', event.target.value)}
          />
        </label>

        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="mt-2 flex justify-end gap-2">
          <button className="button-secondary" type="button" onClick={onClose}>Cancel</button>
          <button className="button-primary" type="submit">{activity ? 'Save changes' : 'Add activity'}</button>
        </div>
      </form>
    </div>
  )
}
