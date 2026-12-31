import { makeWild } from '../town/wild.js'
export function buildCountry(R) {
  return makeWild(R, Math.random).done()
}
