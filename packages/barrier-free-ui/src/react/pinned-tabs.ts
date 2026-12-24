
/** 自分の画面の道だけ（外の URL・長すぎる道は受けない） */
const PATH = /^\/(?:[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*)?$/;
/** 人や物の ID が入る道。並びは人ごとに保存されるので、ID を残さない */
const UUID = /[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}/i;

/** タブの鍵。`pinKey` が無ければ行き先のパス（クエリと # は落とす）。画面の中だけの行き先・外の URL・ID の入る道は対象外 */
export function pinKeyOf(item: { pinKey?: string; href?: string }): string | undefined {
  if (item.pinKey) return item.pinKey;
  const path = item.href?.split(/[?#]/)[0];
  return path && path.length <= 120 && PATH.test(path) && !UUID.test(path) ? path : undefined;
}

/** `key` を、今出ているタブ（`key` 自身は除いて数える）の `index` 番目に入れる。もう並んでいれば移す */
export function placePin(keys: readonly string[], visible: readonly string[], key: string, index: number): string[] {
  const rest = keys.filter((k) => k !== key);
  const shown = visible.filter((k) => k !== key);
  const next = shown[index];
  const last = shown[shown.length - 1];
  const at = next !== undefined ? rest.indexOf(next) : last !== undefined ? rest.indexOf(last) + 1 : rest.length;
  return [...rest.slice(0, at), key, ...rest.slice(at)];
}

/** 横の位置 `x` に落としたとき、何番目に入るか。`boxes` は `key` 自身を除いた、出ているタブの左端と幅 */
export function pinIndexAt(boxes: readonly { left: number; width: number }[], x: number): number {
  const i = boxes.findIndex((b) => x < b.left + b.width / 2);
  return i < 0 ? boxes.length : i;
}

type NavLike = readonly { items: readonly { href?: string; pinKey?: string }[] }[];

/** ナビの項目の鍵の全部 */
export function navPinKeys(nav: NavLike): string[] {
  return nav.flatMap((g) => g.items.flatMap((it) => pinKeyOf(it) ?? []));
}

/**
 * 保存する並び。無くなった画面の鍵（絞る前のナビ `all` に無い鍵）は落とし、隠れているだけの鍵は元の順のまま残す。
 * 保存の上限 `limit` を超えるときだけ、今出ていない（`shown` に無い）鍵を後ろから落とす
 */
export function pinKeysToSave(keys: readonly string[], all: readonly string[], shown: readonly string[], limit: number): string[] {
  const kept = keys.filter((k) => all.includes(k));
  for (let i = kept.length - 1; i >= 0 && kept.length > limit; i--) {
    if (!shown.includes(kept[i]!)) kept.splice(i, 1);
  }
  return kept;
}
