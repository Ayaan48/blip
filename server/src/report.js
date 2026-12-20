const HOUR = 60 * 60 * 1000

function formatDuration(ms) {
  const minutes = Math.max(0, Math.floor(ms / 60000))
  if (minutes < 60) return `${minutes}m`
  const hours = Math.floor(ms / HOUR)
  if (hours < 24) return `${hours}h ${minutes % 60}m`
  return `${Math.floor(hours / 24)}d ${hours % 24}h`
}

const formatTime = (date) => new Date(date).toISOString().replace('T', ' ').slice(0, 16) + ' UTC'

export function reportFilename(incident) {
  const slug = incident.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `incident-${slug || incident.id}.md`
}

export function buildReport(incident) {
  const end = incident.resolvedAt || new Date()
  const lines = [
    `# ${incident.title}`,
    '',
    `- **Service:** ${incident.service?.name ?? 'Deleted service'} (owner: ${incident.service?.owner ?? 'unknown'})`,
    `- **Severity:** ${incident.severity}`,
    `- **Status:** ${incident.status}`,
    `- **Started:** ${formatTime(incident.startedAt)}`,
    incident.resolvedAt
      ? `- **Resolved:** ${formatTime(incident.resolvedAt)}, after ${formatDuration(end - incident.startedAt)}`
      : `- **Open for:** ${formatDuration(end - incident.startedAt)} so far`,
    '',
    '## Root cause',
    '',
    incident.rootCause || '_Not written up yet._',
    '',
    '## Timeline',
    '',
  ]

  for (const update of incident.updates) {
    lines.push(`- ${formatTime(update.at)}, **${update.status}**, ${update.author}: ${update.message.replace(/\n+/g, ' ')}`)
  }

  return lines.join('\n') + '\n'
}
