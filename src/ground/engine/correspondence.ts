import { checkCorrespondence, type Correspondence } from '../../logic/relations.ts'

/** Equinumerosity lemma: remove x and y. If R(x) ≠ y, send y's former partner to R(x). */
export function removeCorrespondents(r: Correspondence, [x, y]: readonly [string, string]): Correspondence {
  if (!checkCorrespondence(r).bijection || !r.left.includes(x) || !r.right.includes(y))
    throw new RangeError('removal needs a bijection and one member from each concept')
  const image = new Map(r.pairs)
  const left = r.left.filter((a) => a !== x)
  return { left, right: r.right.filter((b) => b !== y), pairs: left.map((a) => [a, image.get(a) === y ? image.get(x)! : image.get(a)!]) }
}
