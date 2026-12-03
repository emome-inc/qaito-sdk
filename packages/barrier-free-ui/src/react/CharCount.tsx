
export function CharCount({ id, count, max, label, unit = "字" }: {
  id?: string;
  count: number;
  max: number;
  /** 数の単位（既定「字」。行で数える欄は「行」） */
  unit?: string;
  /** 何の字数か（複数の欄の合計のとき。例: 「6 欄の合計」） */
  label?: string;
}) {
  const over = count > max;
  return (
    <p id={id} className="bf-char-count" data-over={over || undefined}>
      {label ? `${label} ` : ""}
      {count} / {max}{unit}
      {}
      <span role="status">{over ? `（${count - max}${unit}多い）` : ""}</span>
    </p>
  );
}
