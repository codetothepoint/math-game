/** What a town game up close takes of the lie of Eulerwick. */
interface Lane {
  readonly from: string
  readonly to: string
  readonly line: readonly { readonly p: readonly [x: number, z: number] }[]
}
export declare const SIX: readonly string[]
export declare const LANES: readonly Lane[]
