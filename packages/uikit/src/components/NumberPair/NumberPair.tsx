/* Measured value beside its target. Stand-alone: React only, no state. */
import type { CSSProperties, ReactNode } from 'react'

export type NumberPairProps = {
  label: ReactNode
  /** null shows an en dash. */
  measured: number | null
  /** Leave undefined for a plain reading. Inserts keep a blank target slot for alignment. */
  target?: number | null
  unit?: string
  /** Fraction digits. */
  precision?: number
  targetPrecision?: number
  /** Draws the hairline track. Row variant only. */
  range?: readonly [min: number, max: number]
  /** `insert` is the single 24px line for a row slot such as a waterfall. */
  variant?: 'row' | 'insert'
  measuredLabel?: string
  targetLabel?: string
  title?: string
  className?: string
}

export function formatNumber(value: number | null | undefined, precision: number) {
  if (value == null || !Number.isFinite(value)) return '–'
  const digits = Number.isFinite(precision) ? Math.min(20, Math.max(0, Math.trunc(precision))) : 1
  const text = value.toFixed(digits)
  // A true minus keeps columns aligned, and "-0.0" is just zero.
  return /^-0(\.0*)?$/.test(text) ? text.slice(1) : text.replace('-', '−')
}

const place = (value: number, [min, max]: readonly [number, number]) =>
  Math.min(1, Math.max(0, (value - min) / (max - min)))

export function NumberPair({
  label,
  measured,
  target,
  unit,
  precision = 1,
  targetPrecision = precision,
  range,
  variant = 'row',
  measuredLabel = 'Measured',
  targetLabel = 'Target',
  title,
  className,
}: NumberPairProps) {
  const paired = target !== undefined
  const track =
    variant === 'row' && range && range[0] < range[1] && Number.isFinite(range[1] - range[0])
  return (
    <span
      data-number-pair=""
      className={'np' + (className ? ' ' + className : '')}
      data-variant={variant}
      data-paired={paired}
      title={title}
    >
      <span className="np-label">
        {label}
        {unit && variant === 'row' && <small> {unit}</small>}
      </span>
      <span className="np-measured">
        <span className="np-sr">{measuredLabel} </span>
        {formatNumber(measured, precision)}
        <span className="np-sr"> {unit}</span>
      </span>
      {paired && (
        <span className="np-target">
          <span className="np-sr">{targetLabel} </span>
          {formatNumber(target, targetPrecision)}
          <span className="np-sr"> {unit}</span>
        </span>
      )}
      {unit && variant === 'insert' && (
        <small className="np-unit" aria-hidden="true">
          {unit}
        </small>
      )}
      {track && (
        <span
          className="np-track"
          aria-hidden="true"
          style={
            {
              '--np-value':
                measured == null || !Number.isFinite(measured) ? 0 : place(measured, range),
              '--np-goal': target == null || !Number.isFinite(target) ? 0 : place(target, range),
            } as CSSProperties
          }
        >
          <i />
          {target != null && Number.isFinite(target) && <b />}
        </span>
      )}
    </span>
  )
}

export type NumberPairHeadProps = {
  label?: ReactNode
  unit?: string
  measuredLabel?: string
  targetLabel?: string | null
  variant?: 'row' | 'insert'
}

/** Visible column names, once per group of rows. */
export function NumberPairHead({
  label,
  unit,
  measuredLabel = 'Measured',
  targetLabel = 'Target',
  variant = 'row',
}: NumberPairHeadProps) {
  return (
    <span
      data-number-pair=""
      data-variant={variant}
      className="np np-head"
      data-paired={targetLabel !== null}
    >
      <span className="np-label">
        {label}
        {unit && <small> {unit}</small>}
      </span>
      <span className="np-measured">{measuredLabel}</span>
      {targetLabel !== null && <span className="np-target">{targetLabel}</span>}
    </span>
  )
}
