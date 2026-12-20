import { capitalize } from '../format.js'

export default function Status({ value }) {
  return <span className={`status ${value}`}>{capitalize(value)}</span>
}
