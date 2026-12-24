import { z } from "zod";

/** 食い違いを判定する項目。`hint` は札を付ける AI にだけ見せる範囲の説明 */
export const FORM_AI_TOPICS = {
  vision: { label: "視力", hint: "見え方" },
  hearing: { label: "聴力", hint: "聞こえ方" },
  walking: { label: "歩行", hint: "歩く・移動する" },
  stairs: { label: "階段", hint: "階段の上り下り" },
  transfer: { label: "移乗", hint: "ベッド・椅子・車いすの間を移る" },
  bed_mobility: { label: "寝返り・起き上がり", hint: "寝返り・起き上がり" },
  standing: { label: "立ち上がり・立位", hint: "立ち上がる・立っている" },
  bathing: { label: "入浴", hint: "浴槽の出入り・体や髪を洗う" },
  dressing: { label: "着替え", hint: "服の着脱" },
  grooming: { label: "整容", hint: "歯みがき・洗面・整髪・爪切り" },
  eating: { label: "食べる動作", hint: "自分で食べる動作（食事の量・体重・むせは含めない）" },
  toileting: { label: "トイレ動作", hint: "トイレまで行く・ズボンの上げ下げ・拭く" },
  bladder: { label: "排尿", hint: "尿もれ・間に合わない" },
  bowel: { label: "排便", hint: "便もれ・便秘・下痢" },
  cooking: { label: "調理", hint: "食事の支度" },
  cleaning: { label: "掃除", hint: "掃除・片づけ" },
  laundry: { label: "洗濯", hint: "洗濯・干す・たたむ" },
  shopping: { label: "買い物", hint: "買い物" },
  medication: { label: "服薬の管理", hint: "薬を間違えず飲む・飲み忘れ" },
} as const satisfies Record<string, { readonly label: string; readonly hint: string }>;
export type FormAiTopic = keyof typeof FORM_AI_TOPICS;

/** その項目のことを書いた文に出る言葉（欄の文にその項目が出てくるかを見る。向きの判定には使わない） */
const TOPIC_WORDS: Readonly<Record<FormAiTopic, string>> = {
  vision: "視力|視覚|見え|見づら|見にく|老眼|白内障",
  hearing: "聴力|聴覚|聞こえ|聞き|難聴|補聴器|耳|呼びかけ|会話",
  walking: "歩|ふらつ|ふらふら|転倒|転び|転ん|つまず|もつれ|杖|移動",
  stairs: "階段|段差",
  transfer: "移乗|乗り移",
  bed_mobility: "寝返り|起き上が|起きあが",
  standing: "立ち上が|立ちあが|立位|起立",
  bathing: "入浴|浴槽|風呂|シャワー|洗身|洗髪|体を洗|身体を洗|髪を洗",
  dressing: "着替|更衣|着脱|衣服|服を|袖|ボタン|ズボン",
  grooming: "整容|歯みがき|歯磨き|口腔|洗面|洗顔|整髪|髪を整|爪|ひげ",
  eating: "食べ|食事|摂食|箸|スプーン",
  toileting: "トイレ|排泄|ズボン|用を足",
  bladder: "尿|失禁|排泄|間に合",
  bowel: "便|下痢|排泄",
  cooking: "調理|料理|炊事|食事の支度|食事の準備|食事の用意|配食",
  cleaning: "掃除|清掃|片づけ|片付け",
  laundry: "洗濯",
  shopping: "買い物|買物",
  medication: "薬|内服",
};
/** 今の状態の言い切り。「自立を目指す」「一人でできるようになる」は目標なので当てない */
const STATE_WORDS =
  "自立(?:して(?:い|お)|で(?!き)|[（、。]|$)|(?:介助|見守り|手助け|手伝い)(?:が|を)?(?:必要|要)|問題(?:は|が)?な[いくし]|(?:でき|出来)(?:て(?:い|お)|な|ず)|困って|困難|難し|ふらつ[きくい]";

/** 欄の文に、その項目のことが出てくるか（`mentions`）・今の状態まで言い切っているか（`states`） */
export function topicInText(topic: FormAiTopic, text: string): { readonly mentions: boolean; readonly states: boolean } {
  const words = TOPIC_WORDS[topic];
  return {
    mentions: new RegExp(words).test(text),
    states: new RegExp(`(?:${words})[^、。\\n]{0,8}?(?:${STATE_WORDS})`, "m").test(text),
  };
}

/** trouble = 困っている・手助けが要る / ok = 問題ない・自分でできる */
export type TopicDirection = "trouble" | "ok";

/** 札を付ける文 1 つ（`key` = 材料、`line` = 材料の中の行、`start` = 行の中の位置） */
export type TagSentence = { readonly key: string; readonly line: number; readonly start: number; readonly text: string };

/** 札 1 つ。`from`〜`to` は行の中の位置。`topic` が other は、外してはいけない別の事柄の印にだけ使う */
export type TopicTag = {
  readonly key: string;
  readonly line: number;
  readonly from: number;
  readonly to: number;
  readonly topic: FormAiTopic | "other";
  readonly direction: TopicDirection;
};

/** 行を文に分ける（。！？と改行の後ろで切る） */
export function splitSentences(key: string, line: number, text: string): TagSentence[] {
  const out: TagSentence[] = [];
  for (const m of text.matchAll(/[^。！？\n]+[。！？]*/g)) {
    if (m[0].trim() !== "") out.push({ key, line, start: m.index, text: m[0] });
  }
  return out;
}

/** 空白を無視して `part` を `text` の中で探す。無ければ null */
export function findIgnoringSpaces(text: string, part: string): { readonly from: number; readonly to: number } | null {
  const at: number[] = [];
  let packed = "";
  for (let i = 0; i < text.length; i++) {
    if (/\s/.test(text[i]!)) continue;
    at.push(i);
    packed += text[i];
  }
  const want = part.replace(/\s+/g, "");
  const i = want === "" ? -1 : packed.indexOf(want);
  return i < 0 ? null : { from: at[i]!, to: at[i + want.length - 1]! + 1 };
}

export const TAG_TOOL_NAME = "tag_sentences";
/** 札を付ける文の上限（新しい記録から。超えた分は札なし = 外さない） */
export const TAG_MAX_SENTENCES = 200;
export const TAG_MAX_TOKENS = 6000;
/** 札の呼び出しの時間の上限（やり直しを含む） */
export const TAG_DEADLINE_MS = 15_000;

const TAG_SYSTEM = `介護の記録の文に、どの項目の、どちら向きの文かの札を付けます。使うかどうかの判断はしません。

- 札は、その文が本人のふだんの様子として直接述べている項目だけに付ける。原因や影響の推測では付けない
- 向き direction: trouble（困っている・できない・手助けが要る）/ ok（困っていない・自分でできる）
- その日に実施した・参加した・訓練をしたという事実だけの文には付けない（「歩行訓練を行った」は歩行の札にしない）
- 項目の一覧に無い困りごとは topic を other にする
- 1 つの文に複数の事柄があれば、事柄ごとに札を分け、part にその事柄を述べている部分だけを原文のまま抜き出す
- 札の要らない文は返さない`;

/** 札を付ける要求（system / messages / tools）。`topics` は「正」の値が在る項目だけを渡す */
export function buildTagRequest(sentences: readonly TagSentence[], topics: readonly FormAiTopic[]) {
  return {
    system: TAG_SYSTEM,
    max_tokens: TAG_MAX_TOKENS,
    messages: [
      {
        role: "user" as const,
        content: [
          "項目:",
          ...topics.map((t) => `- ${t} = ${FORM_AI_TOPICS[t].label}（${FORM_AI_TOPICS[t].hint}）`),
          "",
          "文:",
          ...sentences.map((s, i) => `${i + 1}. ${s.text.trim()}`),
        ].join("\n"),
      },
    ],
    tools: [
      {
        name: TAG_TOOL_NAME,
        description: "文に付けた札を返す",
        input_schema: {
          type: "object" as const,
          properties: {
            tags: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  n: { type: "integer", description: "文の番号" },
                  topic: { type: "string", enum: [...topics, "other"] },
                  direction: { type: "string", enum: ["trouble", "ok"] },
                  part: { type: "string", description: "その事柄を述べている部分（原文のまま）" },
                },
                required: ["n", "topic", "direction", "part"],
              },
            },
          },
          required: ["tags"],
        },
      },
    ],
    tool_choice: { type: "tool" as const, name: TAG_TOOL_NAME },
  };
}
export type TagRequest = ReturnType<typeof buildTagRequest>;

export type TagReply = {
  readonly content?: readonly { readonly type: string; readonly name?: string; readonly input?: unknown }[];
  readonly stop_reason?: string | null;
};

const replySchema = z.object({ tags: z.array(z.unknown()) });
const tagSchema = z.object({
  n: z.number().int().positive(),
  topic: z.string(),
  direction: z.enum(["trouble", "ok"]),
  part: z.string().min(1),
});

/** 札の返しを読む。形が違えば null。知らない項目・番号・元の文に無い抜き出しは、その札だけ捨てる */
export function parseTagReply(
  reply: TagReply,
  sentences: readonly TagSentence[],
  topics: readonly FormAiTopic[],
): TopicTag[] | null {
  if (reply.stop_reason === "max_tokens") return null;
  const parsed = replySchema.safeParse(reply.content?.find((b) => b.type === "tool_use" && b.name === TAG_TOOL_NAME)?.input);
  if (!parsed.success) return null;
  const allowed = new Set<string>([...topics, "other"]);
  const out: TopicTag[] = [];
  for (const raw of parsed.data.tags) {
    const t = tagSchema.safeParse(raw);
    if (!t.success || !allowed.has(t.data.topic)) continue;
    const s = sentences[t.data.n - 1];
    const at = s ? findIgnoringSpaces(s.text, t.data.part) : null;
    if (!s || !at) continue;
    out.push({
      key: s.key,
      line: s.line,
      from: s.start + at.from,
      to: s.start + at.to,
      topic: t.data.topic as TopicTag["topic"],
      direction: t.data.direction,
    });
  }
  return out;
}

/** done = 付けた / skipped = 付ける文か項目が無い / timeout・failed = 付けられなかった（何も外さない） */
export type TaggingStatus = "done" | "skipped" | "timeout" | "failed";
export type TaggingResult = { readonly status: TaggingStatus; readonly tags: readonly TopicTag[] };

/**
 * 札を付ける。失敗したら 1 回だけやり直し、時間の上限（やり直しを含む）を超えたら待たずに返す。例外は投げない。
 * 上限で見切った呼び出しは裏で終わるまで続き、使用量は計量の口が記録する。`retryable` が false を返す失敗はやり直さない（混雑）。
 */
export async function runTopicTagging(opts: {
  readonly sentences: readonly TagSentence[];
  readonly topics: readonly FormAiTopic[];
  readonly call: (req: TagRequest) => Promise<TagReply>;
  readonly deadlineMs?: number;
  readonly retryable?: (e: unknown) => boolean;
}): Promise<TaggingResult> {
  const sentences = opts.sentences.slice(0, TAG_MAX_SENTENCES);
  if (sentences.length === 0 || opts.topics.length === 0) return { status: "skipped", tags: [] };
  const req = buildTagRequest(sentences, opts.topics);
  let expired = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const deadline = new Promise<TaggingResult>((resolve) => {
    timer = setTimeout(() => {
      expired = true;
      resolve({ status: "timeout", tags: [] });
    }, opts.deadlineMs ?? TAG_DEADLINE_MS);
  });
  const attempt = async (): Promise<TaggingResult> => {
    for (let i = 0; i < 2 && !expired; i++) {
      try {
        const tags = parseTagReply(await opts.call(req), sentences, opts.topics);
        if (tags) return { status: "done", tags };
      } catch (e) {
        if (opts.retryable && !opts.retryable(e)) break;
      }
    }
    return { status: "failed", tags: [] };
  };
  try {
    return await Promise.race([attempt(), deadline]);
  } finally {
    clearTimeout(timer);
  }
}
