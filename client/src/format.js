const MINUTE = 60 * 1000

export const SEVERITIES = ['critical', 'major', 'minor']
export const STATUSES = ['investigating', 'identified', 'monitoring', 'resolved']

export const capitalize = (word) => word[0].toUpperCase() + word.slice(1)

export function formatDuration(ms) {
  if (ms == null) return '–'
  const minutes = Math.max(0, Math.floor(ms / MINUTE))
  if (minutes < 1) return 'under 1m'
  if (minutes < 60) return `${minutes}m`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ${minutes % 60}m`
  return `${Math.floor(hours / 24)}d ${hours % 24}h`
}

export const incidentLength = ({ startedAt, resolvedAt }) =>
  (resolvedAt ? new Date(resolvedAt) : new Date()) - new Date(startedAt)

export const formatDate = (value) =>
  new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })

export function toLocalInput(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * MINUTE)
  return local.toISOString().slice(0, 16)
}
