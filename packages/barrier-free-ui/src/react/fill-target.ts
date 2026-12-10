import { useEffect, useRef, type RefObject } from "react";

export type FillTarget = {
  kind: "select";
  /** 今の値（選んでいなければ ""） */
  read: () => string;
  /** 選べる物（値と画面の名前） */
  options: () => readonly { value: string; label: string; disabled?: boolean }[];
  /** 値を入れる。入れられない値（選択肢に無い・無効）は false */
  set: (value: string) => boolean;
};

const targets = new WeakMap<Element, FillTarget>();

/** 根の要素に口を登録する（呼ぶたびに今の関数を読む）。根には `data-bf-fill` を付けておく */
export function useFillTarget(ref: RefObject<HTMLElement | null>, target: FillTarget): void {
  const live = useRef(target);
  useEffect(() => {
    live.current = target;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const proxy: FillTarget = {
      kind: live.current.kind,
      read: () => live.current.read(),
      options: () => live.current.options(),
      set: (v) => live.current.set(v),
    };
    targets.set(el, proxy);
    return () => {
      targets.delete(el);
    };
  }, [ref]);
}

/** 要素の口（無ければ undefined） */
export function fillTargetOf(el: Element): FillTarget | undefined {
  return targets.get(el);
}
