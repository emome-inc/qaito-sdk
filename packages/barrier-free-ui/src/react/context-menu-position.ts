
export type ContextMenuPoint = { readonly x: number; readonly y: number };

type Box = { readonly left: number; readonly top: number; readonly right: number; readonly bottom: number };

/**
 * メニューを出す位置。マウスはカーソルの所。キーボード（Shift+F10・メニューキー）は座標が 0 や要素の外で届くことがあるので、
 * そのときは押した要素の左下に出す
 */
export function pointFor(client: ContextMenuPoint, box: Box): ContextMenuPoint {
  const inside = client.x >= box.left && client.x <= box.right && client.y >= box.top && client.y <= box.bottom;
  return inside ? client : { x: box.left, y: box.bottom };
}

/** 画面の端からはみ出すときは、カーソルの反対側へ開く。それでも入らなければ画面の中に収める */
export function placeMenu(
  at: ContextMenuPoint,
  panel: { readonly width: number; readonly height: number },
  view: { readonly width: number; readonly height: number },
  margin = 8,
): { left: number; top: number } {
  const axis = (pos: number, size: number, max: number) => {
    const flipped = pos + size > max - margin ? pos - size : pos;
    return Math.max(margin, Math.min(flipped, max - margin - size));
  };
  return { left: axis(at.x, panel.width, view.width), top: axis(at.y, panel.height, view.height) };
}
