
type Box = { type: string; start: number; body: number; end: number };

/** WebCodecs の primaries（TS の DOM の型は古く smpte432・bt2020 を持たないので自前で持つ） */
export type HeicPrimaries = "bt709" | "bt2020" | "smpte432";

type Item = {
  id: number;
  type: string;
  props: Box[];
  extents: { method: number; offset: number; length: number }[];
  refs: { type: string; to: number[] }[];
};

export type ParsedHeif = {
  bytes: Uint8Array;
  view: DataView;
  items: Map<number, Item>;
  primaryId: number;
  data: (item: Item) => Uint8Array;
  prop: (item: Item, type: string) => Box | undefined;
};

const u8 = (v: DataView, o: number) => v.getUint8(o);
const u16 = (v: DataView, o: number) => v.getUint16(o);
const u32 = (v: DataView, o: number) => v.getUint32(o);
const uN = (v: DataView, o: number, n: number) =>
  n === 0 ? 0 : n === 1 ? u8(v, o) : n === 2 ? u16(v, o) : n === 4 ? u32(v, o) : Number(v.getBigUint64(o));
const fourcc = (v: DataView, o: number) => String.fromCharCode(u8(v, o), u8(v, o + 1), u8(v, o + 2), u8(v, o + 3));

function* boxes(v: DataView, start: number, end: number): Generator<Box> {
  let o = start;
  while (o + 8 <= end) {
    let size = u32(v, o);
    const type = fourcc(v, o + 4);
    let header = 8;
    if (size === 1) {
      size = Number(v.getBigUint64(o + 8));
      header = 16;
    }
    if (size === 0) size = end - o;
    if (size < header || o + size > end) throw new Error(`heic: broken box ${type}`);
    yield { type, start: o, body: o + header, end: o + size };
    o += size;
  }
}

function child(v: DataView, parent: Box, type: string, skip = 0): Box | undefined {
  for (const b of boxes(v, parent.body + skip, parent.end)) if (b.type === type) return b;
  return undefined;
}

/** HEIF の箱を読む（純関数。DOM を使わない） */
export function parseHeif(bytes: Uint8Array): ParsedHeif {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let meta: Box | undefined;
  for (const b of boxes(v, 0, bytes.byteLength)) if (b.type === "meta") meta = b;
  if (!meta) throw new Error("heic: no meta");
  const FULL = 4;

  const pitm = child(v, meta, "pitm", FULL);
  if (!pitm) throw new Error("heic: no pitm");
  const primaryId = u8(v, pitm.body) === 0 ? u16(v, pitm.body + 4) : u32(v, pitm.body + 4);

  const items = new Map<number, Item>();
  const iinf = child(v, meta, "iinf", FULL);
  if (!iinf) throw new Error("heic: no iinf");
  for (const infe of boxes(v, iinf.body + 4 + (u8(v, iinf.body) === 0 ? 2 : 4), iinf.end)) {
    const version = u8(v, infe.body);
    if (version < 2) continue;
    let p = infe.body + 4;
    const id = version === 2 ? u16(v, p) : u32(v, p);
    p += (version === 2 ? 2 : 4) + 2;
    items.set(id, { id, type: fourcc(v, p), props: [], extents: [], refs: [] });
  }

  const iloc = child(v, meta, "iloc", FULL);
  if (!iloc) throw new Error("heic: no iloc");
  {
    const version = u8(v, iloc.body);
    let p = iloc.body + 4;
    const a = u8(v, p);
    const b = u8(v, p + 1);
    p += 2;
    const offSize = a >> 4;
    const lenSize = a & 15;
    const baseSize = b >> 4;
    const idxSize = version >= 1 ? b & 15 : 0;
    const count = version < 2 ? u16(v, p) : u32(v, p);
    p += version < 2 ? 2 : 4;
    for (let i = 0; i < count; i++) {
      const id = version < 2 ? u16(v, p) : u32(v, p);
      p += version < 2 ? 2 : 4;
      let method = 0;
      if (version >= 1) {
        method = u16(v, p) & 15;
        p += 2;
      }
      p += 2;
      const base = uN(v, p, baseSize);
      p += baseSize;
      const n = u16(v, p);
      p += 2;
      const item = items.get(id);
      for (let e = 0; e < n; e++) {
        p += idxSize;
        const offset = uN(v, p, offSize);
        p += offSize;
        const length = uN(v, p, lenSize);
        p += lenSize;
        item?.extents.push({ method, offset: base + offset, length });
      }
    }
  }
  const idat = child(v, meta, "idat", FULL);

  const iref = child(v, meta, "iref", FULL);
  if (iref) {
    const wide = u8(v, iref.body) !== 0;
    for (const ref of boxes(v, iref.body + 4, iref.end)) {
      let p = ref.body;
      const from = wide ? u32(v, p) : u16(v, p);
      p += wide ? 4 : 2;
      const n = u16(v, p);
      p += 2;
      const to: number[] = [];
      for (let i = 0; i < n; i++) {
        to.push(wide ? u32(v, p) : u16(v, p));
        p += wide ? 4 : 2;
      }
      items.get(from)?.refs.push({ type: ref.type, to });
    }
  }

  const iprp = child(v, meta, "iprp", FULL);
  const ipco = iprp ? child(v, iprp, "ipco") : undefined;
  if (!iprp || !ipco) throw new Error("heic: no iprp");
  const properties = [...boxes(v, ipco.body, ipco.end)];
  for (const ipma of boxes(v, iprp.body, iprp.end)) {
    if (ipma.type !== "ipma") continue;
    const version = u8(v, ipma.body);
    const flags = u32(v, ipma.body) & 0xffffff;
    let p = ipma.body + 4;
    const count = u32(v, p);
    p += 4;
    for (let i = 0; i < count; i++) {
      const id = version < 1 ? u16(v, p) : u32(v, p);
      p += version < 1 ? 2 : 4;
      const n = u8(v, p);
      p += 1;
      for (let k = 0; k < n; k++) {
        let index: number;
        if (flags & 1) {
          index = u16(v, p) & 0x7fff;
          p += 2;
        } else {
          index = u8(v, p) & 0x7f;
          p += 1;
        }
        const box = properties[index - 1];
        if (index > 0 && box) items.get(id)?.props.push(box);
      }
    }
  }

  const data = (item: Item): Uint8Array => {
    const parts = item.extents.map((e) => {
      if (e.method === 1) {
        if (!idat) throw new Error("heic: no idat");
        return bytes.subarray(idat.body + e.offset, idat.body + e.offset + e.length);
      }
      return bytes.subarray(e.offset, e.offset + e.length);
    });
    if (parts.length === 1) return parts[0]!;
    const out = new Uint8Array(parts.reduce((s, x) => s + x.length, 0));
    let o = 0;
    for (const x of parts) {
      out.set(x, o);
      o += x.length;
    }
    return out;
  };
  const prop = (item: Item, type: string) => item.props.find((b) => b.type === type);
  return { bytes, view: v, items, primaryId, data, prop };
}

/** hvcC から WebCodecs の codec 文字列を作る（ISO/IEC 14496-15 付属書 E） */
export function hevcCodecString(v: DataView, hvcC: Box): string {
  const p = hvcC.body;
  const b1 = u8(v, p + 1);
  const space = ["", "A", "B", "C"][b1 >> 6];
  const tier = (b1 >> 5) & 1 ? "H" : "L";
  const profile = b1 & 31;
  let compat = u32(v, p + 2);
  let reversed = 0;
  for (let i = 0; i < 32; i++) {
    reversed = (reversed << 1) | (compat & 1);
    compat >>>= 1;
  }
  const level = u8(v, p + 12);
  const constraints: number[] = [];
  for (let i = 0; i < 6; i++) constraints.push(u8(v, p + 6 + i));
  while (constraints.length && constraints[constraints.length - 1] === 0) constraints.pop();
  return `hvc1.${space}${profile}.${(reversed >>> 0).toString(16).toUpperCase()}.${tier}${level}${constraints
    .map((c) => "." + c.toString(16).toUpperCase())
    .join("")}`;
}

/** colr の色域を WebCodecs の primaries の名前で。ICC は名前（Display P3 / sRGB）で見分ける。分からなければ null */
export function primariesOf(h: ParsedHeif, item: Item): HeicPrimaries | null {
  const colr = h.prop(item, "colr");
  if (!colr) return null;
  const kind = fourcc(h.view, colr.body);
  if (kind === "nclx") {
    const code = u16(h.view, colr.body + 4);
    const byCode: Record<number, HeicPrimaries> = { 1: "bt709", 9: "bt2020", 12: "smpte432" };
    return byCode[code] ?? null;
  }
  if (kind === "prof" || kind === "rICC") {
    let text = "";
    for (let i = colr.body + 4; i < colr.end; i++) {
      const c = h.bytes[i]!;
      if (c >= 32 && c < 127) text += String.fromCharCode(c);
    }
    if (/Display P3/i.test(text)) return "smpte432";
    if (/sRGB/i.test(text)) return "bt709";
  }
  return null;
}

/** 解いたフレームを正しい色域で付け直す（デコーダーはビットストリームの VUI しか知らない） */
async function retag(frame: VideoFrame, primaries: HeicPrimaries): Promise<VideoFrame> {
  const rect = frame.visibleRect ?? { x: 0, y: 0, width: frame.codedWidth, height: frame.codedHeight };
  const options = { rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height } };
  const buffer = new Uint8Array(frame.allocationSize(options));
  const layout = await frame.copyTo(buffer, options);
  const cs = frame.colorSpace;
  const out = new VideoFrame(buffer, {
    format: frame.format!,
    codedWidth: rect.width,
    codedHeight: rect.height,
    layout,
    timestamp: frame.timestamp,
    colorSpace: {
      primaries: primaries as unknown as VideoColorPrimaries,
      transfer: "iec61966-2-1",
      matrix: cs.matrix ?? "bt709",
      fullRange: cs.fullRange ?? false,
    },
  });
  frame.close();
  return out;
}

async function decodeTiles(h: ParsedHeif, tiles: Item[]): Promise<VideoFrame[]> {
  const first = tiles[0]!;
  const hvcC = h.prop(first, "hvcC");
  if (!hvcC) throw new Error("heic: no hvcC");
  const config: VideoDecoderConfig = {
    codec: hevcCodecString(h.view, hvcC),
    description: h.bytes.slice(hvcC.body, hvcC.end),
    optimizeForLatency: true,
  };
  const support = await VideoDecoder.isConfigSupported(config);
  if (!support.supported) throw new Error(`heic: HEVC is not supported here (${config.codec})`);
  const frames: VideoFrame[] = new Array(tiles.length);
  let failure: unknown = null;
  const decoder = new VideoDecoder({
    output: (frame) => {
      frames[Number(frame.timestamp)] = frame;
    },
    error: (e) => {
      failure = e;
    },
  });
  try {
    decoder.configure(config);
    tiles.forEach((item, i) => decoder.decode(new EncodedVideoChunk({ type: "key", timestamp: i, data: h.data(item) })));
    await decoder.flush();
  } finally {
    if (decoder.state !== "closed") decoder.close();
  }
  if (failure) {
    for (const f of frames) f?.close();
    throw failure;
  }
  const primaries = primariesOf(h, first);
  if (primaries && primaries !== "bt709") {
    for (let i = 0; i < frames.length; i++) frames[i] = await retag(frames[i]!, primaries);
  }
  return frames;
}

/** WebCodecs で HEVC を解けるブラウザか（解けるかの最終判断は `isConfigSupported`） */
export function canDecodeHeicWithWebCodecs(): boolean {
  return typeof VideoDecoder !== "undefined" && typeof VideoFrame !== "undefined";
}

/** HEIC のバイト列を canvas にする（切り抜き・回転・反転を当てたもの） */
export async function heicToCanvas(bytes: Uint8Array): Promise<HTMLCanvasElement> {
  if (!canDecodeHeicWithWebCodecs()) throw new Error("heic: WebCodecs is not available");
  const h = parseHeif(bytes);
  const primary = h.items.get(h.primaryId);
  if (!primary) throw new Error("heic: no primary item");
  let width: number;
  let height: number;
  let cols = 1;
  let tiles: Item[];
  if (primary.type === "grid") {
    const g = h.data(primary);
    const gv = new DataView(g.buffer, g.byteOffset, g.byteLength);
    const large = (u8(gv, 1) & 1) === 1;
    cols = u8(gv, 3) + 1;
    width = large ? u32(gv, 4) : u16(gv, 4);
    height = large ? u32(gv, 8) : u16(gv, 6);
    const dimg = primary.refs.find((r) => r.type === "dimg");
    if (!dimg) throw new Error("heic: grid without tiles");
    tiles = dimg.to.map((id) => {
      const tile = h.items.get(id);
      if (!tile) throw new Error("heic: missing tile");
      return tile;
    });
  } else if (primary.type === "hvc1") {
    const ispe = h.prop(primary, "ispe");
    if (!ispe) throw new Error("heic: no ispe");
    width = u32(h.view, ispe.body + 4);
    height = u32(h.view, ispe.body + 8);
    tiles = [primary];
  } else {
    throw new Error(`heic: unsupported item ${primary.type}`);
  }

  const frames = await decodeTiles(h, tiles);
  let canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("heic: canvas unavailable");
  frames.forEach((frame, i) => {
    const tw = frame.displayWidth;
    const th = frame.displayHeight;
    ctx.drawImage(frame, (i % cols) * tw, Math.floor(i / cols) * th, tw, th);
    frame.close();
  });

  const clap = h.prop(primary, "clap");
  if (clap) {
    const frac = (i: number) => h.view.getInt32(clap.body + i * 8) / h.view.getInt32(clap.body + i * 8 + 4);
    const cw = Math.round(frac(0));
    const ch = Math.round(frac(1));
    const left = Math.round(frac(2) + (width - 1) / 2 - (cw - 1) / 2);
    const top = Math.round(frac(3) + (height - 1) / 2 - (ch - 1) / 2);
    const cropped = document.createElement("canvas");
    cropped.width = cw;
    cropped.height = ch;
    cropped.getContext("2d")?.drawImage(canvas, left, top, cw, ch, 0, 0, cw, ch);
    canvas = cropped;
    width = cw;
    height = ch;
  }

  const irot = h.prop(primary, "irot");
  const imir = h.prop(primary, "imir");
  const angle = irot ? (u8(h.view, irot.body) & 3) * 90 : 0;
  const mirror = imir ? u8(h.view, imir.body) & 1 : null;
  if (!angle && mirror === null) return canvas;
  const out = document.createElement("canvas");
  const swap = angle === 90 || angle === 270;
  out.width = swap ? height : width;
  out.height = swap ? width : height;
  const o = out.getContext("2d");
  if (!o) throw new Error("heic: canvas unavailable");
  o.translate(out.width / 2, out.height / 2);
  if (mirror === 0) o.scale(-1, 1);
  if (mirror === 1) o.scale(1, -1);
  o.rotate((-angle * Math.PI) / 180);
  o.drawImage(canvas, -width / 2, -height / 2);
  return out;
}
