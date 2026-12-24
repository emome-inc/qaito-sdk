"use client";

import { useState, useTransition, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { BigSelect, type SelectOption } from "./BigSelect";
import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { FacilityMark } from "./FacilityMark";
import { Feedback } from "./Feedback";
import { Field } from "./Field";

export type FacilityPickerProps = {
  /** 選べる事業所（1 つなら切り替えられないので名前だけ出す） */
  options: SelectOption[];
  /** 今の設定事業所 */
  value: string | null;
  /** 保存する。できたら true */
  save: (facilityId: string) => Promise<boolean>;
  /** 保存したあと（画面を読み直すなど） */
  onSaved: () => void;
  /** モーダルの中で使う: 確かめを、ダイアログを重ねずその場に出す */
  inModal?: boolean;
};

export function FacilityPicker({ options, value, save, onSaved, inModal = false }: FacilityPickerProps) {
  const [isPending, startTransition] = useTransition();
  const current = value ?? options[0]?.value ?? "";
  const [picked, setPicked] = useState(current);
  const [confirming, setConfirming] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);

  const first = options[0];
  if (!first) return null;
  const labelOf = (id: string) => options.find((o) => o.value === id)?.label ?? "";
  const currentLabel = labelOf(current) || first.label;
  if (options.length === 1) {
    return <div style={{ fontSize: "var(--bf-font-base)", fontWeight: 700, color: "var(--bf-fg)" }}>{first.label}</div>;
  }
  const changed = picked !== current;

  const confirm = () => {
    setFailed(false);
    startTransition(async () => {
      if (!(await save(picked).catch(() => false))) {
        setFailed(true);
        return;
      }
      setConfirming(false);
      setSaved(true);
      onSaved();
    });
  };
  const cancel = () => {
    if (isPending) return;
    setConfirming(false);
    setFailed(false);
  };

  const question = `設定事業所を「${currentLabel}」から「${labelOf(picked)}」に変更しますか？ 各アプリの表示・入力と、マイジョブ報告の事業所がこの事業所になります。`;
  const confirmBody = (
    <>
      {failed && <Feedback tone="error">設定事業所を変更できませんでした。時間をおいてもう一度お試しください。</Feedback>}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--bf-space-2)" }}>
        <Button variant="secondary" onClick={cancel} disabled={isPending}>
          キャンセル
        </Button>
        <Button loading={isPending} onClick={confirm}>
          変更する
        </Button>
      </div>
    </>
  );

  if (inModal && confirming) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--bf-space-4)" }}>
        <p style={{ margin: 0 }}>{question}</p>
        {confirmBody}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--bf-space-4)" }}>
      <div>
        <div style={{ fontSize: "var(--bf-font-sm)", color: "var(--bf-muted-fg)" }}>現在の設定事業所</div>
        <div style={{ fontSize: "var(--bf-font-lg)", fontWeight: 700, color: "var(--bf-fg)" }}>{currentLabel}</div>
      </div>

      {saved && !changed && <Feedback tone="success">設定事業所を変更しました。</Feedback>}

      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: "var(--bf-space-3)" }}>
        {}
        <div style={{ width: "min(calc(24rem * var(--bf-scale)), 100%)" }}>
          <Field label="変更先の事業所">
            {({ id }) => (
              <BigSelect
                id={id}
                options={options}
                value={picked}
                onChange={(next) => {
                  setPicked(next);
                  setSaved(false);
                }}
                ariaLabel={`変更先の事業所（現在: ${currentLabel}）`}
                disabled={isPending}
              />
            )}
          </Field>
        </div>
        <Button
          onClick={() => {
            setFailed(false);
            setConfirming(true);
          }}
          disabled={!changed || isPending}
        >
          変更する
        </Button>
      </div>

      {confirming && (
        <Dialog open title="設定事業所を変更" description={question} onClose={cancel}>
          {confirmBody}
        </Dialog>
      )}
    </div>
  );
}

/** 選べる事業所と今の値。空の `options` は「切り替えが無い」 */
export type FacilitySwitcherSelection = { options: SelectOption[]; value: string | null };

export type FacilitySwitcherProps = {
  /** 今の事業所の名前（吹き出し・読み上げ名） */
  name: string;
  /** 開いたときに一覧を読む。読めなければ null */
  load: () => Promise<FacilitySwitcherSelection | null>;
  save: FacilityPickerProps["save"];
  onSaved: () => void;
  /** 選びの上に出す知らせ（URL の事業所で開いているとき など） */
  notice?: ReactNode;
};

export function FacilitySwitcher({ name, load, save, onSaved, notice }: FacilitySwitcherProps) {
  const [host, setHost] = useState<Element | null>(null);
  const [selection, setSelection] = useState<FacilitySwitcherSelection | "loading" | null>("loading");

  const open = (button: HTMLElement) => {
    setHost(button.closest("[class*='bf-theme-'], .bf-root") ?? document.body);
    setSelection("loading");
    load().then(setSelection, () => setSelection(null));
  };

  return (
    <>
      <FacilityMark name={name} onSelect={open} />
      {host
        ? createPortal(
            <Dialog
              open
              title="設定事業所"
              description="ここで選んだ事業所が、各アプリでの表示・入力の対象になります。"
              onClose={() => setHost(null)}
              body={
                selection === "loading" ? (
                  <p style={{ margin: 0, color: "var(--bf-muted-fg)" }} aria-busy="true">
                    読み込んでいます
                  </p>
                ) : selection === null ? (
                  <Feedback tone="error">事業所の一覧を読み込めませんでした。時間をおいてもう一度お試しください。</Feedback>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "var(--bf-space-4)" }}>
                    {notice}
                    {selection.options.length > 1 ? (
                      <FacilityPicker options={selection.options} value={selection.value} save={save} onSaved={onSaved} inModal />
                    ) : (
                      <>
                        <strong>{selection.options[0]?.label ?? name}</strong>
                        <Feedback tone="info">選べる事業所が 1 つだけなので、切り替えはありません。</Feedback>
                      </>
                    )}
                  </div>
                )
              }
            >
              <Button variant="secondary" onClick={() => setHost(null)}>
                閉じる
              </Button>
            </Dialog>,
            host,
          )
        : null}
    </>
  );
}
