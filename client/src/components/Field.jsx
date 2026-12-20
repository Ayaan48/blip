import { cloneElement, useId } from 'react'

export default function Field({ label, error, children }) {
  const id = useId()
  const errorId = `${id}-error`

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {cloneElement(children, {
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && <p className="field-error" id={errorId}>{error}</p>}
    </div>
  )
}
