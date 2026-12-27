import { locate, snap, textAmount, type Location } from '../journey'
import { scroll } from './scroll'

/** Where we are this frame. The camera rig updates it before anything else reads it. */
export const view = {
  at: { index: 0, hold: 0, flight: 0 } as Location,
  /** How much of the text area is in use, 0 to 1. */
  text: 1,
}

export function updateView(still: boolean) {
  const at = locate(scroll.current)
  view.at = still ? snap(at) : at
  view.text = Math.max(textAmount(view.at.index, view.at), textAmount(view.at.index + 1, view.at))
}
