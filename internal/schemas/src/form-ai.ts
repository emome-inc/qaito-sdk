import { createAiRefs } from "./ai-refs";
import {
  FORM_AI_TOPICS,
  topicInText,
  runTopicTagging,
  splitSentences,
  type FormAiTopic,
  type TagReply,
  type TagRequest,
  type TagSentence,
  type TopicDirection,
  type TopicTag,
} from "./form-ai-topics";

/** 日付の種類。画面と AI の文で言い方を変える（最終更新しか分からない物を「時点」と書かない）。日付は YYYY-MM-DD */
export type DateStamp =
  | { readonly kind: "on"; readonly date: string }
  | { readonly kind: "valid"; readonly from: string; readonly until: string | null }
  | { readonly kind: "updated"; readonly date: string | null };

/** 材料の行。項目の値を持つ行（「歩行: 自立」など）は topic と direction をコードで付ける */
export type MaterialLine = {
  readonly text: string;
  readonly topic?: FormAiTopic;
  readonly direction?: TopicDirection;
  /**
   * 自由記述の行か。札を付ける。picked_wins = 人が選んだ回なら、選択肢で答えていない項目の「正」の値になる。
   * newer_wins = 値の無い項目で、いちばん新しい記録がどちら向きかを決めるのに使う
   */
  readonly note?: boolean;
};

export type MaterialItem<S extends string = string> = {
  /** 1 回の下書きの中で一意の名前 */
  readonly key: string;
  readonly source: S;
  readonly rowId: string | null;
  readonly date: DateStamp;
  readonly lines: readonly MaterialLine[];
  /** 自由記述か（札を付ける対象） */
  readonly freeText?: boolean;
  /** rule = ongoing の材料が今も続いているか */
  readonly ongoing?: boolean;
  /** 人が選んだ回か（conflict = picked_wins のときに「正」になる） */
  readonly pickedByUser?: boolean;
  /** 選択肢で答えてある項目（向きを決めない答えも含む）。`note` の行の札は、ここに在る項目には使わない */
  readonly answeredTopics?: readonly FormAiTopic[];
};

/**
 * 振り分けの決まり。
 * - chosen … 計画の元になる物。いつも今の事実（ケアプラン）
 * - latest … 基準の日までで最新の 1 つが今の事実、1 つ前が経過、残りは使わない
 * - valid … 有効期間の内なら今の事実、いちばん新しく切れた 1 つが経過
 * - ongoing … 続いている物が今の事実、最近終わった物が経過
 * - recent … 基準の日から数えた日数の内が経過
 * - previous_version … 前の版。経過
 */
export type MaterialRule = "chosen" | "latest" | "valid" | "ongoing" | "recent" | "previous_version";

export type MaterialDecl<S extends string = string> = {
  readonly source: S;
  readonly label: string;
  readonly rule: MaterialRule;
  /** latest / ongoing / recent の日数の上限 */
  readonly maxAgeDays?: number;
  /** latest: この出来事より前の物は今の事実にしない */
  readonly resetBy?: readonly BoundaryKind[];
};

export type FormAiDecl<S extends string = string> = {
  readonly materials: readonly MaterialDecl<S>[];
  /** 項目の値と文が食い違うときの向き。none = 判定しない（札の呼び出しもしない） */
  readonly conflict: "picked_wins" | "newer_wins" | "none";
  /** 同じ項目・同じ日の値が 2 つあるときの順 */
  readonly tieOrder: readonly S[];
};

/** 線の数字の共通の既定（日数）。帳票は `MaterialDecl.maxAgeDays` で上書きする */
export const FORM_AI_DAYS = { assessment: 183, records: 90, hospitalization: 365, endedDiagnosis: 183 } as const;

export type BoundaryKind = "discharge" | "level_change";
/** 新旧の境目の日。null = 無い・確かめられない */
export type Boundaries = Readonly<Record<BoundaryKind, string | null>>;

export const FORM_AI_BUCKETS = ["current", "history", "unused"] as const;
export type FormAiBucket = (typeof FORM_AI_BUCKETS)[number];

export const UNUSED_REASONS = [
  "after_as_of",
  "out_of_period",
  "older_version",
  "older_than_limit",
  "before_discharge",
  "before_level_change",
  "contradicts_newer",
  "contradicts_picked",
  "contradicts_person",
] as const;
export type UnusedReason = (typeof UNUSED_REASONS)[number];

export type PlacedItem<S extends string = string> = MaterialItem<S> & {
  readonly bucket: FormAiBucket;
  readonly reason?: UnusedReason;
  /** 食い違いで本文から外した部分（元の文のまま） */
  readonly removed?: readonly { readonly line: number; readonly from: number; readonly to: number; readonly text: string; readonly topic: FormAiTopic; readonly reason: UnusedReason }[];
};

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** 並べる・比べるための日付。分からなければ空文字（いちばん古い扱い） */
export function dateOfStamp(d: DateStamp): string {
  return d.kind === "valid" ? d.from : (d.date ?? "");
}

const newestFirst = (a: MaterialItem, b: MaterialItem) => dateOfStamp(b.date).localeCompare(dateOfStamp(a.date));

/** 材料を宣言の決まりで振り分ける。宣言に無い材料は返さない */
export function placeMaterials<S extends string>(
  decl: FormAiDecl<S>,
  items: readonly MaterialItem<S>[],
  opts: { readonly asOf: string; readonly boundaries: Boundaries },
): PlacedItem<S>[] {
  return decl.materials.flatMap((m) => placeOne(m, items.filter((i) => i.source === m.source).sort(newestFirst), opts));
}

function placeOne<S extends string>(
  m: MaterialDecl<S>,
  items: readonly MaterialItem<S>[],
  { asOf, boundaries }: { readonly asOf: string; readonly boundaries: Boundaries },
): PlacedItem<S>[] {
  const oldest = m.maxAgeDays === undefined ? "" : addDays(asOf, -m.maxAgeDays);
  switch (m.rule) {
    case "chosen":
      return items.map((i) => ({ ...i, bucket: "current" }));
    case "previous_version":
      return items.map((i) => ({ ...i, bucket: "history" }));
    case "recent":
      return items.map((i) => {
        const d = dateOfStamp(i.date);
        if (d > asOf) return { ...i, bucket: "unused", reason: "after_as_of" };
        return d < oldest ? { ...i, bucket: "unused", reason: "older_than_limit" } : { ...i, bucket: "history" };
      });
    case "ongoing":
      return items.map((i) => {
        if (i.ongoing) return { ...i, bucket: "current" };
        const end = i.date.kind === "valid" ? (i.date.until ?? "") : dateOfStamp(i.date);
        return end >= oldest && end !== "" ? { ...i, bucket: "history" } : { ...i, bucket: "unused", reason: "older_than_limit" };
      });
    case "valid": {
      const inside = (i: MaterialItem<S>) => i.date.kind === "valid" && i.date.from <= asOf && (i.date.until === null || i.date.until >= asOf);
      const lastEnded = items.find((i) => !inside(i) && dateOfStamp(i.date) <= asOf);
      return items.map((i) =>
        inside(i) ? { ...i, bucket: "current" } : { ...i, bucket: i === lastEnded ? "history" : "unused", reason: "out_of_period" },
      );
    }
    case "latest": {
      const upTo = items.filter((i) => dateOfStamp(i.date) <= asOf);
      const pool = upTo.length > 0 ? upTo : items;
      const [first, second] = pool;
      return items.map((i): PlacedItem<S> => {
        if (!pool.includes(i)) return { ...i, bucket: "unused", reason: "after_as_of" };
        if (i === first) {
          const reason = staleReason(dateOfStamp(i.date), oldest, m.resetBy ?? [], boundaries);
          return reason ? { ...i, bucket: "history", reason } : { ...i, bucket: "current" };
        }
        return { ...i, bucket: i === second ? "history" : "unused", reason: "older_version" };
      });
    }
  }
}

function staleReason(date: string, oldest: string, resetBy: readonly BoundaryKind[], b: Boundaries): UnusedReason | null {
  if (resetBy.includes("discharge") && b.discharge && date < b.discharge) return "before_discharge";
  if (resetBy.includes("level_change") && b.level_change && date < b.level_change) return "before_level_change";
  return date < oldest ? "older_than_limit" : null;
}

/** 食い違いの片方（値の行か、記録の中の部分） */
export type ConflictSide<S extends string = string> = {
  readonly key: string;
  readonly source: S;
  readonly rowId: string | null;
  readonly date: DateStamp;
  readonly direction: TopicDirection;
  readonly text: string;
  /** 別の事柄と重なっていて、本文から外せなかった部分 */
  readonly kept?: boolean;
};
/** 項目 1 つの食い違い。`unused` は日付の新しい順 */
export type MaterialConflict<S extends string = string> = {
  readonly topic: FormAiTopic;
  readonly used: ConflictSide<S>;
  /** 使う側を人がこの回に選んだか（false = 決まりで選んだ） */
  readonly byPerson: boolean;
  readonly unused: readonly ConflictSide<S>[];
};

/** 食い違いの枠で人が選び直した側（枠の `used` / `unused` の 1 つを写して渡す）。札は付け直すので、文でなく記録と項目と向きで指す */
export type PreferredSide = {
  readonly kind: string;
  readonly rowId: string;
  readonly topic: FormAiTopic;
  readonly direction: TopicDirection;
};

const valueTopics = (placed: readonly PlacedItem[]): FormAiTopic[] => [
  ...new Set(placed.filter((p) => p.bucket === "current").flatMap((p) => p.lines.flatMap((l) => (l.topic && l.direction ? [l.topic] : [])))),
];

/** 札を付ける項目。picked_wins は今の事実に値が在る項目（人が選んだ回に `note` の行があれば全部）、newer_wins は全部 */
export function topicsToTag(decl: FormAiDecl, placed: readonly PlacedItem[]): FormAiTopic[] {
  if (decl.conflict === "none") return [];
  if (decl.conflict === "newer_wins" || placed.some((p) => notesOf(decl, p).length > 0)) {
    return Object.keys(FORM_AI_TOPICS) as FormAiTopic[];
  }
  return valueTopics(placed);
}

/** 札を付ける自由記述の行（行の番号と文）。picked_wins は人が選んだ回だけ */
const notesOf = (decl: FormAiDecl, p: PlacedItem) =>
  (decl.conflict === "newer_wins" ? p.bucket !== "unused" : p.bucket === "current" && p.pickedByUser) ? p.lines.flatMap((l, i) => (l.note ? [{ line: i, text: l.text }] : [])) : [];

/** 札を付ける文。自由記述の行（`note`）が先、あとは使う自由記述を日付の新しい順（多すぎるときは古い方が落ちる） */
export function sentencesToTag(decl: FormAiDecl, placed: readonly PlacedItem[]): TagSentence[] {
  const notes = placed.filter((p) => !p.freeText).flatMap((p) => notesOf(decl, p).flatMap((n) => splitSentences(p.key, n.line, n.text)));
  const records = placed
    .filter((p) => p.freeText && p.bucket !== "unused")
    .sort(newestFirst)
    .flatMap((p) => p.lines.flatMap((l, i) => splitSentences(p.key, i, l.text)));
  return [...notes, ...records];
}

type ValueRef<S extends string> = { readonly item: PlacedItem<S>; readonly line: number; readonly direction: TopicDirection };
type TagRef<S extends string> = { readonly item: PlacedItem<S>; readonly tag: TopicTag };

/**
 * 項目の値と、値どうし・記録の札の食い違いを片付ける。
 * - 負けた値の行は経過へ移す（日付つきで残る）。負けた記録は**札の付いた部分だけ**を外し、文の残りは残す
 * - newer_wins: 値より新しい記録のうち、いちばん新しい札で決める（あとの記録で元に戻っていれば食い違いにしない）。
 *   同じ日は値が勝つ
 * - picked_wins: 人が選んだ回の値が日付に依らず勝つ。選択肢で答えていない項目は、その回の自由記述（`note`）の札が勝つ。
 *   自由記述の側は外さない（人が選び直したときだけ外す）
 * - `prefer`: 人が食い違いの枠で選び直した側。どの決まりよりも先に勝つ（札が付かず見つからなければ決まりのまま）
 * - 外す部分に別の事柄の札が重なっていれば外さない（別の困りごとを一緒に消さない）。食い違いには出す
 */
export function resolveConflicts<S extends string>(
  decl: FormAiDecl<S>,
  placed: readonly PlacedItem<S>[],
  tags: readonly TopicTag[],
  prefer: readonly PreferredSide[] = [],
): { readonly placed: PlacedItem<S>[]; readonly conflicts: MaterialConflict<S>[] } {
  if (decl.conflict === "none") return { placed: [...placed], conflicts: [] };
  const byKey = new Map(placed.map((p) => [p.key, p]));
  const usable = tags.flatMap((tag): TagRef<S>[] => {
    const item = byKey.get(tag.key);
    return item && item.bucket !== "unused" ? [{ item, tag }] : [];
  });
  const found: { topic: FormAiTopic; used: ConflictSide<S>; byPerson: boolean; values: ValueRef<S>[]; tags: TagRef<S>[] }[] = [];
  const moved = new Map<string, { reason: UnusedReason; lines: Set<number> }>();
  const cut = new Map<TopicTag, UnusedReason>();
  const kept = new Set<TopicTag>();
  const date = (i: MaterialItem) => dateOfStamp(i.date);

  const isPicked = (i: PlacedItem<S>) => decl.conflict === "picked_wins" && !!i.pickedByUser;
  const topics = new Set<FormAiTopic>([
    ...valueTopics(placed),
    ...usable.flatMap((r) => (isPicked(r.item) && r.tag.topic !== "other" ? [r.tag.topic as FormAiTopic] : [])),
  ]);
  for (const topic of topics) {
    const values = placed
      .filter((p) => p.bucket === "current")
      .flatMap((item) => item.lines.flatMap((l, line): ValueRef<S>[] => (l.topic === topic && l.direction ? [{ item, line, direction: l.direction }] : [])))
      .sort(
        (a, b) =>
          Number(isPicked(b.item)) - Number(isPicked(a.item)) ||
          date(b.item).localeCompare(date(a.item)) ||
          decl.tieOrder.indexOf(a.item.source) - decl.tieOrder.indexOf(b.item.source),
      );
    const said = usable
      .filter((r) => r.tag.topic === topic && (decl.conflict === "picked_wins" || r.item.freeText))
      .sort((a, b) => date(b.item).localeCompare(date(a.item)) || Number(b.tag.direction === "trouble") - Number(a.tag.direction === "trouble"));

    const want = prefer.find((p) => p.topic === topic);
    const wanted = (i: PlacedItem<S>, d: TopicDirection) => !!want && i.source === want.kind && i.rowId === want.rowId && d === want.direction;
    const sideOf = (v: ValueRef<S> | undefined, r: TagRef<S> | undefined) => (v ? valueSide(v) : r ? tagSide(r) : null);
    const byPerson = sideOf(values.find((v) => wanted(v.item, v.direction)), said.find((r) => wanted(r.item, r.tag.direction)));
    const fixed = byPerson ?? sideOf(values.find((v) => isPicked(v.item)), said.find((r) => isPicked(r.item) && !r.item.answeredTopics?.includes(topic)));

    const value = values[0];
    if (!fixed && !value) continue;
    const newest = fixed ? undefined : said.find((r) => date(r.item) > date(value!.item));
    const recordWins = newest !== undefined && newest.tag.direction !== value!.direction;
    const used = fixed ?? (recordWins ? tagSide(newest) : valueSide(value!));

    const lostValues = values.filter((v) => v.direction !== used.direction);
    const lostTags = recordWins
      ? []
      : said.filter((r) => r.tag.direction !== used.direction && r.item.key !== used.key && (byPerson !== null || !isPicked(r.item)) && (fixed !== null || date(r.item) <= date(value!.item)));
    if (lostValues.length === 0 && lostTags.length === 0) continue;

    const reason: UnusedReason = byPerson ? "contradicts_person" : fixed ? "contradicts_picked" : "contradicts_newer";
    for (const v of lostValues) moved.set(v.item.key, { reason, lines: (moved.get(v.item.key)?.lines ?? new Set()).add(v.line) });
    for (const r of lostTags) cut.set(r.tag, reason);
    found.push({ topic, used, byPerson: byPerson !== null, values: lostValues, tags: lostTags });
  }
  for (const t of [...cut.keys()]) {
    if (usable.some(({ tag: o }) => !cut.has(o) && o.key === t.key && o.line === t.line && o.from < t.to && t.from < o.to)) kept.add(t);
  }
  const conflicts = found.map(({ topic, used, byPerson, values, tags: lost }): MaterialConflict<S> => ({
    topic,
    used,
    byPerson,
    unused: [...values.map(valueSide), ...lost.map((r) => (kept.has(r.tag) ? { ...tagSide(r), kept: true } : tagSide(r)))].sort((a, b) =>
      dateOfStamp(b.date).localeCompare(dateOfStamp(a.date)),
    ),
  }));

  const out = placed.flatMap((p): PlacedItem<S>[] => {
    const m = moved.get(p.key);
    if (m) {
      const rest = p.lines.filter((_, i) => !m.lines.has(i));
      return [
        ...(rest.length > 0 ? [{ ...p, lines: rest }] : []),
        { ...p, key: `${p.key}#moved`, lines: p.lines.filter((_, i) => m.lines.has(i)), bucket: "history", reason: m.reason },
      ];
    }
    const cuts = [...cut.keys()].filter((t) => t.key === p.key && !kept.has(t));
    if (cuts.length === 0) return [p];
    const lines = p.lines.map((l, i) => ({ ...l, text: withoutParts(l.text, cuts.filter((t) => t.line === i)) })).filter((l) => l.text !== "");
    const removed = cuts.map((t) => ({ line: t.line, from: t.from, to: t.to, text: p.lines[t.line]!.text.slice(t.from, t.to), topic: t.topic as FormAiTopic, reason: cut.get(t)! }));
    return [lines.length > 0 ? { ...p, lines, removed } : { ...p, bucket: "unused", reason: removed[0]!.reason, removed }];
  });
  return { placed: out, conflicts };
}

/**
 * newer_wins で、項目の値が無く、文どうしの向きが割れている項目の、いちばん新しい側。同じ日に割れていれば決めない。
 * 記録は外さず（経過に日付つきで残る）、今はどちらかだけを AI に知らせる。値どうしの食い違いではないので、画面の枠には出さない。
 */
export function latestStates<S extends string>(decl: FormAiDecl<S>, placed: readonly PlacedItem<S>[], tags: readonly TopicTag[]) {
  if (decl.conflict !== "newer_wins") return [];
  const byKey = new Map(placed.filter((p) => p.bucket !== "unused").map((p) => [p.key, p]));
  const withValue = new Set(valueTopics(placed));
  return (Object.keys(FORM_AI_TOPICS) as FormAiTopic[]).flatMap((topic): { topic: FormAiTopic; side: ConflictSide<S> }[] => {
    if (withValue.has(topic)) return [];
    const said = tags
      .flatMap((tag) => (tag.topic === topic && byKey.has(tag.key) ? [{ item: byKey.get(tag.key)!, tag }] : []))
      .sort((a, b) => newestFirst(a.item, b.item));
    const [first] = said;
    if (!first || dateOfStamp(first.item.date) === "") return [];
    const others = said.filter((r) => r.tag.direction !== first.tag.direction);
    if (others.length === 0 || others.some((r) => dateOfStamp(r.item.date) === dateOfStamp(first.item.date))) return [];
    return [{ topic, side: tagSide(first) }];
  });
}

function valueSide<S extends string>(v: ValueRef<S>): ConflictSide<S> {
  const { key, source, rowId, date } = v.item;
  return { key, source, rowId, date, direction: v.direction, text: v.item.lines[v.line]!.text };
}
function tagSide<S extends string>(r: TagRef<S>): ConflictSide<S> {
  const { key, source, rowId, date } = r.item;
  return { key, source, rowId, date, direction: r.tag.direction, text: r.item.lines[r.tag.line]!.text.slice(r.tag.from, r.tag.to) };
}

/** 部分を外したあとに残る、つなぎの言葉だけの切れ端（「ので、」など）とみなす長さ */
const MIN_LEFTOVER = 6;

/** 行から部分を外す。外した文は、残りがつなぎの切れ端だけなら文ごと落とす */
function withoutParts(text: string, parts: readonly TopicTag[]): string {
  if (parts.length === 0) return text;
  return splitSentences("", 0, text)
    .map((s) => {
      const end = s.start + s.text.length;
      const hit = parts.filter((p) => p.from >= s.start && p.to <= end);
      if (hit.length === 0) return s.text;
      const left = s.text.split("");
      for (const p of hit) for (let i = p.from - s.start; i < p.to - s.start; i++) left[i] = "";
      const rest = left.join("").trim().replace(/^(?:(?:ほか|うえ|が|ので|ため|し|て)?[、。]+)/, "");
      return rest.replace(/[、。！？\s]/g, "").length >= MIN_LEFTOVER ? rest : "";
    })
    .join("")
    .trim();
}

/** 日付の言い方（画面と AI の文で同じ） */
export function dateStampText(d: DateStamp): string {
  if (d.kind === "on") return d.date;
  if (d.kind === "valid") return d.until ? `${d.from} から ${d.until} まで` : `${d.from} から`;
  return d.date ? `最終更新 ${d.date}` : "日付なし";
}

export type RenderedMaterials<S extends string = string> = {
  readonly text: string;
  /** AI が返した番号 → 渡した材料。渡していない番号は null */
  readonly itemOf: (ref: unknown) => PlacedItem<S> | null;
  /** 渡した材料の番号。渡していなければ null */
  readonly refOf: (key: string) => string | null;
};

/**
 * 今の事実と経過だけを、番号（R1…）つきの文にする。経過は日付の新しい順。使わなかった物・外した理由は渡さない
 * （「入院より前」などを本文に書かせない）。行の ID も渡さない（Guardrail が 12 桁の数字を番号と見る・`ai-refs.ts`）。
 */
export function renderMaterials<S extends string>(
  decl: FormAiDecl<S>,
  placed: readonly PlacedItem<S>[],
  opts: { readonly asOf: string; readonly unread?: readonly S[] },
): RenderedMaterials<S> {
  const labelOf = (s: S) => decl.materials.find((m) => m.source === s)?.label ?? s;
  const filled = placed.filter((p) => p.lines.length > 0);
  const current = filled.filter((p) => p.bucket === "current");
  const history = filled.filter((p) => p.bucket === "history").sort(newestFirst);
  const refs = createAiRefs([...current, ...history].map((p) => p.key));
  const block = (p: PlacedItem<S>) =>
    p.lines.length === 1
      ? `- [${refs.refOf(p.key)}] ${labelOf(p.source)}（${dateStampText(p.date)}）: ${p.lines[0]!.text}`
      : [`- [${refs.refOf(p.key)}] ${labelOf(p.source)}（${dateStampText(p.date)}）`, ...p.lines.map((l) => `  - ${l.text}`)].join("\n");
  const section = (title: string, rows: readonly PlacedItem<S>[]) => [`## ${title}`, ...(rows.length > 0 ? rows.map(block) : ["記載なし"])].join("\n");
  const unread = opts.unread ?? [];
  const text = [
    section(`今の事実（${opts.asOf} の時点で使える物）`, current),
    section("記録と経過（日付の新しい順）", history),
    ...(unread.length > 0 ? [`## 読めなかった材料（有るか無いかも分からない。推測で書かない）\n${unread.map((s) => `- ${labelOf(s)}`).join("\n")}`] : []),
  ].join("\n\n");
  const byKey = new Map(filled.map((p) => [p.key, p]));
  return { text, itemOf: (ref) => byKey.get(refs.idOf(ref) ?? "") ?? null, refOf: (key) => refs.refOf(key) ?? null };
}

/** AI が文の中に書いてしまった番号の印（「（R1）」「[R2、R3]」「（R3 介護記録）」の番号）を落とす（入れ子の値も） */
export function withoutRefMarks(v: unknown): unknown {
  if (typeof v === "string") {
    return v
      .replace(/\s*[（([［]\s*R\d+(?:\s*[,、・]\s*R\d+)*\s*[）)\]］]/g, "")
      .replace(/([（([［])\s*R\d+(?:\s*[,、・]\s*R\d+)*[\s,、・:：]+(?!年)/g, "$1");
  }
  if (Array.isArray(v)) return v.map(withoutRefMarks);
  if (typeof v === "object" && v !== null) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withoutRefMarks(x)]));
  return v;
}

/** 指示文に入れる「確かめる点」の書き方（下書きも直しも同じ文・受け取りは `readChecks`） */
export const FORM_AI_CHECK_RULES = `- checks に挙げるのは、返す文か今の値に書いてある事と、材料に書いてある事が、両方とも本当では在り得ない所だけ（例: 文では「一人で歩ける」、新しい記録では「歩くのに支えが要る」）。無ければ空の配列にする
- 1 件は { field, written, ref, record }。field は欄の name、written はその欄の文から、record は材料 ref（R1 など）の文から、食い違う所を 1 字も変えずに短く抜き出す
- 材料に書いていない事・足りない材料・別の事柄（本人の希望が 2 つ在るなど）・した作業の報告は、食い違いではないので挙げない`;

/** 確かめる点 1 件の形（直しのツールの入力） */
export const FORM_AI_CHECK_SCHEMA = {
  type: "object",
  properties: {
    field: { type: "string", description: "欄の name" },
    written: { type: "string", description: "その欄の文からの抜き出し" },
    ref: { type: "string", description: "材料の番号" },
    record: { type: "string", description: "その材料の文からの抜き出し" },
  },
  required: ["field", "written", "ref", "record"],
} as const;

const MAX_CHECKS = 10;
const MAX_QUOTE = 120;

/**
 * AI が挙げた「確かめる点」を、人が読む文に組み立てる。AI の書いた文はそのまま出さない:
 * 欄の文と材料の文の両方に、抜き出しがその通り在る物だけを通すので、作業の途中の文や「記載が無い」という報告は入る所が無い。
 */
export function readChecks(
  raw: unknown,
  opts: {
    /** 欄の name → 日本語の名前（行の欄は `services.1` など） */
    readonly labelOf: (name: string) => string | undefined;
    /** 欄の name → 画面に出る値（直したあと） */
    readonly values: Readonly<Record<string, unknown>>;
    readonly evidenceOf: (ref: unknown) => { readonly source: string; readonly asOf: string | null } | null;
    /** 材料の番号 → 渡した文 */
    readonly recordText: (ref: unknown) => string;
  },
): string[] {
  if (!Array.isArray(raw)) return [];
  const squash = (s: string) => s.replace(/\s+/g, "");
  const quote = (v: unknown, inText: string): string | null => {
    const q = typeof v === "string" ? v.trim().replace(/^「([^「」]*)」$/, "$1") : "";
    return squash(q).length >= 2 && q.length <= MAX_QUOTE && squash(inText).includes(squash(q)) ? q : null;
  };
  const out = raw.flatMap((c) => {
    if (typeof c !== "object" || c === null) return [];
    const { field, written, ref, record } = c as Record<string, unknown>;
    const label = typeof field === "string" ? opts.labelOf(field) : undefined;
    const from = opts.evidenceOf(ref);
    if (!label || !from) return [];
    const a = quote(written, textOf(opts.values[field as string]));
    const b = quote(record, opts.recordText(ref));
    if (!a || !b || squash(a) === squash(b)) return [];
    return [`${label}の「${a}」と、${from.asOf ? `${from.asOf} の` : ""}${from.source}の「${b}」が合っているか`];
  });
  return [...new Set(out)].slice(0, MAX_CHECKS);
}

/** 持ち主の口の結果。forbidden = 権限が無い / error = 読めなかった（0 件は ok で行が無い） */
export type SourceState = "ok" | "forbidden" | "error";
const DENIED: ReadonlySet<string> = new Set(["unauthenticated", "forbidden_scope", "forbidden_pillar", "aal2_required", "approval_required"]);
export function sourceStateOf(r: { readonly ok: boolean; readonly code?: string }): SourceState {
  if (r.ok) return "ok";
  return r.code !== undefined && DENIED.has(r.code) ? "forbidden" : "error";
}

export function conflictText<S extends string>(decl: FormAiDecl<S>, c: MaterialConflict<S>): string {
  const side = (s: ConflictSide<S>) =>
    `${dateStampText(s.date)} の${decl.materials.find((m) => m.source === s.source)?.label ?? s.source}「${s.text}」`;
  const older = c.unused.length > 1 ? `${side(c.unused[0]!)}ほか ${c.unused.length - 1} 件` : side(c.unused[0]!);
  return `${FORM_AI_TOPICS[c.topic].label}が材料どうしで食い違っています。${side(c.used)}で書き、${older}は使っていません${c.unused.some((u) => u.kept) ? "（ほかの事柄と同じ文なので、材料には残っています）" : ""}`;
}

/** 使わなかった・経過へ移した理由の言い方（画面用。AI には渡さない） */
export const UNUSED_REASON_LABELS: Readonly<Record<UnusedReason, string>> = {
  after_as_of: "基準の日よりあとの記録",
  out_of_period: "期間が切れている",
  older_version: "もっと新しい物がある",
  older_than_limit: "古い",
  before_discharge: "退院より前",
  before_level_change: "要介護度が変わる前",
  contradicts_newer: "もっと新しい記録と食い違う",
  contradicts_picked: "選んだアセスメントと食い違う",
  contradicts_person: "人が選んだ方と食い違う",
};

export const CHECK_CONFLICTS_NOT_CHECKED =
  "材料どうしの食い違いの確かめが出来ていません。アセスメントと最近の記録が合っているかを見てください";
export const CHECK_HOSPITALIZATION_UNREAD =
  "入退院は確かめていません（表示権限が無いか、読めませんでした）。退院のあとのアセスメントかを見てください";
const checkPreferMissed = (topic: FormAiTopic) =>
  `${FORM_AI_TOPICS[topic].label}は、選んだ記録の方で書き直せませんでした（もう 1 回試すか、欄を手で直してください）`;

/** 値の無い項目で記録の向きが分かれているとき、材料のあとに付ける見出し */
const LATEST_STATES_HEAD = `## 記録が分かれている項目の、いちばん新しい状態

これより古い逆の記録は、前の状態。「手助けが要る」物は、本人の状態・リスク・留意事項のうち合う欄に、日付を添えて必ず書く。「一人で出来ている」物は、これから出来るようにする目標や練習にしない。
`;

/** 等級の意味は AI に説明させない（等級の文は判定の基準の物で、欄に書くのは記号だけ） */
export const FORM_AI_GRADE_RULE =
  "- 等級・区分・点数（日常生活自立度の A1・Ⅱa、要介護度、Barthel Index など）は、書いてある記号と数のまま書く。その意味や状態の説明を、（）でも文でも足さない";

/** 指示文に入れる「材料の読み方」（どの帳票も同じ文） */
export const FORM_AI_READING_RULES = `## 材料の読み方

- 材料は「今の事実」（今も使える物）と「記録と経過」（日付の新しい順）に分けてある。行の頭の [R1] は材料の番号
- 「記録と経過」にある困りごと・変化（転倒・ふらつき・食事・体重・痛みなど）は、もっと新しい記録か「今の事実」で良くなったと分からない限り、今も続いていることとして、材料に当たる欄に日付を添えて必ず書く
- 同じ事柄が何度も出てくるときは、いちばん新しい日付の内容だけを今の状態として書く。良くなったこと・終わったことを、今も続いているように書かない
- 終わった治療・退院した入院・期間の切れた指示を、続いていることとして書かない
${FORM_AI_GRADE_RULE}
- 欄の文に材料の番号や「今の事実」「記録と経過」という言葉を書かない`;

/** 見た記録 1 つ（使わなかった物も出す）。`lines` は元の文で、外した部分に印を付ける */
export type FormAiUsed<S extends string = string> = {
  readonly kind: S;
  readonly label: string;
  readonly rowId: string | null;
  /** AI に渡した番号（根拠の `ref` と突き合わせる）。渡していなければ空。値の行だけ経過へ移した記録は 2 つ */
  readonly refs: readonly string[];
  readonly date: DateStamp;
  readonly bucket: FormAiBucket;
  readonly reason: UnusedReason | null;
  readonly lines: readonly {
    /** used = そのまま渡した（`parts` の外した部分を除く） / moved = 食い違いで今の事実から経過へ移した / dropped = 帳票の側の整えで落とした */
    readonly state: "used" | "moved" | "dropped";
    /** 続けてつなぐと元の 1 行。`removed` = 食い違いで外した部分の項目 */
    readonly parts: readonly { readonly text: string; readonly removed: FormAiTopic | null }[];
  }[];
};

/** 欄の根拠 1 つ（AI が返した番号を、渡した記録に引き直した物） */
export type FormAiEvidence<S extends string = string> = {
  readonly ref: string;
  /** 材料の名前 */
  readonly source: string;
  readonly asOf: string | null;
  readonly kind: S;
  readonly rowId: string | null;
};

export type PreparedFormAi<S extends string = string> = {
  /** AI に渡す材料の文 */
  readonly text: string;
  readonly placed: readonly PlacedItem<S>[];
  /** 見た記録の全部（宣言の順） */
  readonly used: readonly FormAiUsed<S>[];
  readonly conflicts: readonly MaterialConflict<S>[];
  /** done = 確かめた / none = 確かめる物が無い / failed = 確かめが出来ていない（何も外していない） */
  readonly conflictCheck: "done" | "none" | "failed";
  /** 帳票全体の、人が確かめる点（確かめが出来ていない・選び直した側が見つからない）。食い違いの文は `linkConflicts` が分ける */
  readonly checks: readonly string[];
  /** 食い違いの在った項目を AI に知らせ、どの欄に書いたかを返させる文（材料のあとに付ける）。食い違いが無ければ空文字 */
  readonly conflictNote: string;
  /** AI が返した番号 → 根拠。渡していない番号は null */
  readonly evidenceOf: (ref: unknown) => FormAiEvidence<S> | null;
  /** AI が返した番号 → 渡した文（抜き出しを確かめるのに使う）。渡していない番号は空文字 */
  readonly recordText: (ref: unknown) => string;
};

/**
 * 集めた材料から、AI に渡す文と人に見せる物までを 1 回で作る（下書きも AI 編集もここを通る）:
 * 振り分け → 札を付ける AI を 1 回（`tagCall`・無ければ付けない）→ 食い違いを片付ける → 番号つきの文にする。
 * 札の失敗では止まらない（何も外さず `conflictCheck: "failed"`）。
 */
export async function prepareFormAi<S extends string>(
  decl: FormAiDecl<S>,
  material: {
    readonly items: readonly MaterialItem<S>[];
    readonly asOf: string;
    readonly boundaries: Boundaries;
    readonly unread?: readonly S[];
    readonly prefer?: readonly PreferredSide[];
  },
  opts: {
    readonly tagCall?: (req: TagRequest) => Promise<TagReply>;
    /** false を返す失敗はやり直さない（混雑・Guardrail） */
    readonly retryable?: (e: unknown) => boolean;
    /** 食い違いを片付けたあと、文にする前の帳票の側の整え。**行か材料を落とすだけ**（外れた課題の目標も落とす、など） */
    readonly afterResolve?: (placed: readonly PlacedItem<S>[]) => readonly PlacedItem<S>[];
  } = {},
): Promise<PreparedFormAi<S>> {
  const { asOf } = material;
  const labelOf = (s: S) => decl.materials.find((m) => m.source === s)?.label ?? s;
  const unread = (material.unread ?? []).filter((s) => decl.materials.some((m) => m.source === s));
  const prefer = material.prefer ?? [];
  const first = placeMaterials(decl, material.items, { asOf, boundaries: material.boundaries });
  const tagging = opts.tagCall
    ? await runTopicTagging({ sentences: sentencesToTag(decl, first), topics: topicsToTag(decl, first), call: opts.tagCall, retryable: opts.retryable })
    : { status: "skipped" as const, tags: [] };
  const { placed: resolved, conflicts } = resolveConflicts(decl, first, tagging.tags, prefer);
  const placed = opts.afterResolve ? opts.afterResolve(resolved) : resolved;
  const rendered = renderMaterials(decl, placed, { asOf, unread });
  const states = latestStates(decl, placed, tagging.tags).flatMap(({ topic, side }) => {
    const ref = rendered.refOf(side.key);
    return ref ? [`- ${FORM_AI_TOPICS[topic].label}: ${side.direction === "ok" ? "一人で出来ている・困っていない" : "手助けが要る・困っている"}（[${ref}] ${dateStampText(side.date)}「${side.text.trim()}」）`] : [];
  });
  const conflictCheck = tagging.status === "done" ? "done" : tagging.status === "skipped" ? "none" : "failed";
  if (conflictCheck === "failed") console.warn(JSON.stringify({ level: "warn", event: "form_ai_tagging_failed", status: tagging.status }));
  const missed = prefer.filter((p) => !conflicts.some((c) => c.topic === p.topic && c.byPerson));
  return {
    text: states.length > 0 ? `${rendered.text}\n\n${LATEST_STATES_HEAD}\n${states.join("\n")}` : rendered.text,
    placed,
    used: first.map((p) => usedOf(p, placed, labelOf(p.source), rendered.refOf)),
    conflicts,
    conflictCheck,
    conflictNote: conflictNoteOf(conflicts),
    checks: [
      ...missed.map((p) => checkPreferMissed(p.topic)),
      ...(conflictCheck === "failed" ? [CHECK_CONFLICTS_NOT_CHECKED] : []),
    ],
    evidenceOf: (ref) => {
      const item = rendered.itemOf(ref);
      if (!item) return null;
      return { ref: rendered.refOf(item.key)!, source: labelOf(item.source), asOf: dateOfStamp(item.date) || null, kind: item.source, rowId: item.rowId };
    },
    recordText: (ref) => (rendered.itemOf(ref)?.lines ?? []).map((l) => l.text).join("\n"),
  };
}

function conflictNoteOf(conflicts: readonly MaterialConflict[]): string {
  if (conflicts.length === 0) return "";
  return [
    "# 欄との対応を返す項目",
    "",
    ...conflicts.map((c) => `- ${c.topic}（${FORM_AI_TOPICS[c.topic].label}）`),
    "",
    "項目ごとに、その項目の今の状態（できる・困っている）を文に書いた欄を conflictFields に挙げる（書いた欄が無ければ空の配列）。目標・希望や、同じ記録の別の事柄だけを書いた欄は挙げない。この見出しのことは欄の文に書かない。",
  ].join("\n");
}

/** 欄に結び付けた食い違い。`fields` が空なら、どの欄にも書いていない（文は帳票全体の確かめる点に出る） */
export type FieldConflict<S extends string = string> = MaterialConflict<S> & {
  readonly fields: readonly string[];
  /** 人に見せる 1 文 */
  readonly text: string;
};

/** 欄の値の中の文（列どうしは行を分ける） */
const textOf = (v: unknown): string =>
  typeof v === "string" ? v : typeof v === "object" && v !== null ? Object.values(v).map(textOf).join("\n") : "";

/**
 * 食い違いを欄に結び付ける。AI が返した対応（`{ 項目: [欄] }`・項目の返しが無ければ「使った側の記録を根拠に挙げた欄」）のうち、
 * 文にその項目のことが出てくる欄と、AI が挙げなくても今の状態を言い切っている欄（「入浴は自立している」）。
 * AI は「この家で暮らしたい」のような関係の無い欄を挙げたり、書いた欄を挙げ忘れたりするので、欄の文で確かめる。
 * 知らない欄は捨てる。結び付かない食い違いの文は `checks` に出す。
 */
export function linkConflicts<S extends string>(
  decl: FormAiDecl<S>,
  prepared: Pick<PreparedFormAi<S>, "conflicts" | "checks">,
  reply: {
    readonly conflictFields: unknown;
    /** 結び付けてよい欄の name → 欄の値（行の欄は列の値を持つ物のまま渡してよい） */
    readonly values: Readonly<Record<string, unknown>>;
    readonly evidence: Readonly<Record<string, readonly { readonly kind?: string; readonly rowId?: string | null }[]>>;
  },
): { readonly conflicts: readonly FieldConflict<S>[]; readonly checks: readonly string[] } {
  const said = typeof reply.conflictFields === "object" && reply.conflictFields !== null ? (reply.conflictFields as Record<string, unknown>) : {};
  const conflicts = prepared.conflicts.map((c): FieldConflict<S> => {
    const listed = said[c.topic];
    const fields = Object.entries(reply.values).flatMap(([n, value]) => {
      const pointed = Array.isArray(listed)
        ? listed.includes(n)
        : reply.evidence[n]?.some((e) => e.kind === c.used.source && e.rowId === c.used.rowId);
      const { mentions, states } = topicInText(c.topic, textOf(value));
      return states || (pointed && mentions) ? [n] : [];
    });
    return { ...c, fields, text: conflictText(decl, c) };
  });
  return { conflicts, checks: [...conflicts.filter((c) => c.fields.length === 0).map((c) => c.text), ...prepared.checks] };
}

/** 版に残す行（`PUT /care-plan/materials/:plan_id/draft-sources` の sources の形） */
export type DraftSourceRow<S extends string = string> = {
  readonly kind: S;
  readonly row_id: string;
  readonly bucket: FormAiBucket;
  readonly reason: UnusedReason | null;
  /** この記録を根拠にした欄の name（どの欄の根拠でもなければ空） */
  readonly fields: readonly string[];
};

/** 応答の `used` と `evidence` から、版に残す行を作る。`adopted` = 人が採った欄の name（戻した欄は残さない） */
export function draftSourceRows<S extends string>(
  used: readonly Pick<FormAiUsed<S>, "kind" | "rowId" | "bucket" | "reason">[],
  evidence: Readonly<Record<string, readonly { readonly kind?: string; readonly rowId?: string | null }[]>>,
  adopted: readonly string[],
): DraftSourceRow<S>[] {
  return used.flatMap((u) =>
    u.rowId
      ? [{
          kind: u.kind,
          row_id: u.rowId,
          bucket: u.bucket,
          reason: u.reason,
          fields: adopted.filter((n) => evidence[n]?.some((e) => e.kind === u.kind && e.rowId === u.rowId)),
        }]
      : [],
  );
}

function usedOf<S extends string>(
  original: PlacedItem<S>,
  placed: readonly PlacedItem<S>[],
  label: string,
  refOf: (key: string) => string | null,
): FormAiUsed<S> {
  const main = placed.find((p) => p.key === original.key);
  const moved = placed.find((p) => p.key === `${original.key}#moved`);
  const shown = main ?? moved;
  return {
    kind: original.source,
    label,
    rowId: original.rowId,
    refs: [main, moved].flatMap((p) => (p && p.bucket !== "unused" && refOf(p.key) ? [refOf(p.key)!] : [])),
    date: original.date,
    bucket: shown?.bucket ?? "unused",
    reason: shown?.reason ?? null,
    lines: original.lines.map((l, i) => {
      const cuts = (main?.removed ?? []).filter((r) => r.line === i).sort((a, b) => a.from - b.from);
      const parts: { text: string; removed: FormAiTopic | null }[] = [];
      let at = 0;
      for (const c of cuts) {
        if (c.from > at) parts.push({ text: l.text.slice(at, c.from), removed: null });
        if (c.to > at) parts.push({ text: l.text.slice(Math.max(at, c.from), c.to), removed: c.topic });
        at = Math.max(at, c.to);
      }
      if (at < l.text.length) parts.push({ text: l.text.slice(at), removed: null });
      const state = moved?.lines.includes(l) ? "moved" : main && (cuts.length > 0 || main.lines.some((x) => x.text === l.text)) ? "used" : "dropped";
      return { state, parts };
    }),
  };
}
