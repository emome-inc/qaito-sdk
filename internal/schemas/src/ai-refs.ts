export type AiRefs = {
  /** ID → 番号。渡していない ID は例外（番号の無いまま ID を文に載せないため） */
  readonly refOf: (id: string) => string;
  /** AI が返した番号 → ID。渡していない番号・番号の形でない値は null。`R1` のほか `r1`・`1` も読む */
  readonly idOf: (ref: unknown) => string | null;
};

/** `ids` の並び順に 1 から番号を振る（同じ ID は同じ番号）。 */
export function createAiRefs(ids: readonly string[]): AiRefs {
  const unique = [...new Set(ids)];
  const numbers = new Map(unique.map((id, i) => [id, i + 1]));
  return {
    refOf: (id) => {
      const n = numbers.get(id);
      if (n === undefined) throw new Error("ai_ref_unknown_id");
      return `R${n}`;
    },
    idOf: (ref) => {
      if (typeof ref !== "string" && typeof ref !== "number") return null;
      const m = /^R?([1-9]\d{0,5})$/i.exec(String(ref).trim());
      return m ? (unique[Number(m[1]) - 1] ?? null) : null;
    },
  };
}

const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** 値が UUID だけの項目（行の ID・参照先の ID）を、入れ子の中まで取り除く。AI は使わず、番号の決まりに当たるだけなので渡さない。 */
export function withoutUuidValues(value: unknown): unknown {
  if (Array.isArray(value)) return value.filter((v) => !isUuid(v)).map(withoutUuidValues);
  if (value === null || typeof value !== "object" || value instanceof Date) return value;
  return Object.fromEntries(
    Object.entries(value).flatMap(([k, v]) => (isUuid(v) ? [] : [[k, withoutUuidValues(v)]])),
  );
}

const isUuid = (v: unknown): boolean => typeof v === "string" && UUID.test(v);
