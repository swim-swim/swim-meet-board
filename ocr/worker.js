/* 手書きの文字を読む係（申込書の読み取り）。画面とは別に動くので、計算中も画面は止まらない
   文字認識モデル: 国立国会図書館 NDLOCR-Lite の parseq-ndl-24x256-30-tiny（CC BY 4.0 https://github.com/ndl-lab/ndlocr-lite ）
   動かす部品: onnxruntime-web 1.31.1（MIT）。どちらもこのフォルダに置き、計算はこの端末の中だけ。画像も結果も外へ送らない */
'use strict';
importScripts('ort.wasm.min.js');
const SEI = '佐藤サトウ 鈴木スズキ 高橋タカハシ 田中タナカ 伊藤イトウ 渡辺ワタナベ 山本ヤマモト 中村ナカムラ 小林コバヤシ 加藤カトウ 吉田ヨシダ 山田ヤマダ 佐々木ササキ 山口ヤマグチ 松本マツモト 井上イノウエ 木村キムラ 林ハヤシ 斎藤サイトウ 清水シミズ 山崎ヤマザキ 森モリ 池田イケダ 橋本ハシモト 阿部アベ 石川イシカワ 山下ヤマシタ 中島ナカジマ 石井イシイ 小川オガワ 前田マエダ 岡田オカダ 長谷川ハセガワ 藤田フジタ 後藤ゴトウ 近藤コンドウ 村上ムラカミ 遠藤エンドウ 青木アオキ 坂本サカモト 斉藤サイトウ 福田フクダ 太田オオタ 西村ニシムラ 藤井フジイ 金子カネコ 岡本オカモト 藤原フジワラ 三浦ミウラ 中野ナカノ 中川ナカガワ 原田ハラダ 松田マツダ 竹内タケウチ 小野オノ 田村タムラ 中山ナカヤマ 和田ワダ 石田イシダ 森田モリタ 上田ウエダ 原ハラ 内田ウチダ 柴田シバタ 酒井サカイ 宮崎ミヤザキ 横山ヨコヤマ 高木タカギ 安藤アンドウ 宮本ミヤモト 大野オオノ 小島コジマ 谷口タニグチ 今井イマイ 工藤クドウ 高田タカダ 増田マスダ 丸山マルヤマ 杉山スギヤマ 村田ムラタ 大塚オオツカ 新井アライ 小山コヤマ 平野ヒラノ 藤本フジモト 河野コウノ 上野ウエノ 野口ノグチ 武田タケダ 松井マツイ 千葉チバ 岩崎イワサキ 菅原スガワラ 木下キノシタ 久保クボ 佐野サノ 野村ノムラ 松尾マツオ 市川イチカワ 菊地キクチ 杉本スギモト 古川フルカワ 大西オオニシ 島田シマダ 水野ミズノ 桜井サクライ 高野タカノ 渡部ワタナベ 吉川ヨシカワ 山内ヤマウチ 西田ニシダ 飯田イイダ 菊池キクチ 西川ニシカワ 小松コマツ 北村キタムラ 安田ヤスダ 五十嵐イガラシ 川口カワグチ 平田ヒラタ 関セキ 中田ナカタ 久保田クボタ 服部ハットリ 東ヒガシ 岩田イワタ 土屋ツチヤ 川崎カワサキ 福島フクシマ 本田ホンダ 辻ツジ 樋口ヒグチ 秋山アキヤマ 田口タグチ 永井ナガイ 山中ヤマナカ 中西ナカニシ 吉村ヨシムラ 川上カワカミ 石原イシハラ 大橋オオハシ 松岡マツオカ 馬場ババ 浜田ハマダ 森本モリモト 星野ホシノ 矢野ヤノ 浅野アサノ 大久保オオクボ 吉岡ヨシオカ 荒井アライ 小池コイケ 松下マツシタ 大島オオシマ 黒田クロダ 熊谷クマガイ 松村マツムラ 田島タジマ 野田ノダ 堀ホリ 川村カワムラ 尾崎オザキ 望月モチヅキ 永田ナガタ 内藤ナイトウ 菅野カンノ 松浦マツウラ 岡崎オカザキ 小田オダ 荒木アラキ 西山ニシヤマ 広瀬ヒロセ 大川オオカワ 須藤スドウ 早川ハヤカワ 飯塚イイヅカ 石橋イシバシ 平井ヒライ 片山カタヤマ 沢田サワダ 岩本イワモト 鎌田カマタ 栗原クリハラ 本間ホンマ 川島カワシマ 三宅ミヤケ 関口セキグチ 成田ナリタ 松原マツバラ 富田トミタ 横田ヨコタ 南ミナミ 大谷オオタニ 北川キタガワ 児玉コダマ 小沢オザワ 高山タカヤマ 小野寺オノデラ 萩原ハギワラ 八木ヤギ 桑原クワハラ 今村イマムラ 上原ウエハラ 大石オオイシ 福井フクイ 松永マツナガ 西尾ニシオ 白井シライ 田辺タナベ 金田カネダ 堀内ホリウチ 岡オカ 奥村オクムラ 小森コモリ 天野アマノ 杉浦スギウラ 小泉コイズミ 榎本エノモト 川田カワダ 中井ナカイ 古賀コガ 根本ネモト 山川ヤマカワ 平山ヒラヤマ 相川アイカワ 三上ミカミ 角田ツノダ 大森オオモリ 河合カワイ 青山アオヤマ 三好ミヨシ 渡邉ワタナベ 渡邊ワタナベ 齋藤サイトウ 齊藤サイトウ 髙橋タカハシ 高島タカシマ 長田オサダ 長島ナガシマ 川本カワモト 滝沢タキザワ 相原アイハラ 井口イグチ 土井ドイ 植田ウエダ 岸キシ 笠原カサハラ 森下モリシタ 戸田トダ 神田カンダ 鶴田ツルタ 宮田ミヤタ 宮川ミヤガワ 小西コニシ 堀江ホリエ 稲垣イナガキ 稲葉イナバ 門田カドタ 落合オチアイ 梅田ウメダ 比嘉ヒガ 金城キンジョウ 大城オオシロ 篠原シノハラ 篠崎シノザキ 寺田テラダ 加納カノウ 片岡カタオカ 黒木クロキ 向井ムカイ 荻野オギノ 及川オイカワ 茂木モテギ 川端カワバタ 竹田タケダ 竹中タケナカ 高井タカイ 吉野ヨシノ 吉原ヨシハラ 長尾ナガオ 牧野マキノ 牧マキ 泉イズミ 谷タニ 滝タキ 柳ヤナギ 柳沢ヤナギサワ 柳田ヤナギダ 岩井イワイ 岩瀬イワセ 塚本ツカモト 塚田ツカダ 細川ホソカワ 坂井サカイ 坂口サカグチ 坂田サカタ 大木オオキ 大山オオヤマ 大田オオタ 大場オオバ 大竹オオタケ 小倉オグラ 小原オハラ 小西コニシ 三輪ミワ 三木ミキ 北野キタノ 西ニシ 西野ニシノ 西岡ニシオカ 東山ヒガシヤマ 新田ニッタ 川合カワイ 川井カワイ 川瀬カワセ 上村ウエムラ 下田シモダ 村井ムライ 村山ムラヤマ 村松ムラマツ 石崎イシザキ 石塚イシヅカ 石黒イシグロ 青柳アオヤギ 赤松アカマツ 白石シライシ 黒川クロカワ 金井カナイ 金沢カナザワ 神谷カミヤ 神山カミヤマ 福岡フクオカ 福原フクハラ 福本フクモト 藤岡フジオカ 藤川フジカワ 藤沢フジサワ 藤野フジノ 藤村フジムラ 安部アベ 安達アダチ 足立アダチ 有田アリタ 有馬アリマ 飯島イイジマ 飯野イイノ 池上イケガミ 市村イチムラ 今野コンノ 植木ウエキ 梅原ウメハラ 江口エグチ 海老原エビハラ 大沢オオサワ 大和田オオワダ 奥田オクダ 奥山オクヤマ 甲斐カイ 亀井カメイ 河村カワムラ 河原カワハラ 栗田クリタ 黒沢クロサワ 桜田サクラダ 志村シムラ 渋谷シブヤ 島崎シマザキ 島村シマムラ 杉田スギタ 杉原スギハラ 高瀬タカセ 高松タカマツ 武藤ムトウ 田代タシロ 田原タハラ 津田ツダ 土田ツチダ 露木ツユキ 遠山トオヤマ 徳永トクナガ 永野ナガノ 中尾ナカオ 中沢ナカザワ 中原ナカハラ 長野ナガノ 庭野ニワノ 野崎ノザキ 野中ノナカ 橋口ハシグチ 花田ハナダ 半田ハンダ 日野ヒノ 平川ヒラカワ 平松ヒラマツ 深沢フカザワ 古田フルタ 堀田ホッタ 本多ホンダ 前川マエカワ 松崎マツザキ 松島マツシマ 溝口ミゾグチ 宮下ミヤシタ 宮沢ミヤザワ 百瀬モモセ 諸星モロホシ 山岸ヤマギシ 山根ヤマネ 山村ヤマムラ 湯浅ユアサ 横井ヨコイ 米田ヨネダ 若林ワカバヤシ 鷲尾ワシオ'.split(' ').map(s => { const i = s.search(/[ァ-ヶ]/); return [s.slice(0, i), s.slice(i)]; });
const W = 256, H = 24, PX = W * H;
let se = null, chars = null, IX = null, kana = null, kanji = null, loading = null;
// 大きいファイルは、どこまで読めたかを知らせながら読む（最初の1回だけ。次からは端末に保存した物を使う）
async function big(u) {
  const r = await fetch(u); if (!r.ok) throw new Error('読み込めません: ' + r.status); const n = +r.headers.get('content-length') || 36738502; if (!r.body || !r.body.getReader) return new Uint8Array(await r.arrayBuffer());
  const rd = r.body.getReader(), L = []; let got = 0, last = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; L.push(value); got += value.length; const v = Math.min(1, got / n); if (v - last > .01) { last = v; postMessage({ type: 'progress', v }); } }
  const o = new Uint8Array(got); let i = 0; L.forEach(x => { o.set(x, i); i += x.length; }); return o;
}
function load() {
  if (loading) return loading;
  loading = (async () => {
    const b = new URL('./', self.location.href).href; ort.env.wasm.wasmPaths = b; ort.env.wasm.numThreads = 1;
    chars = [...await (await fetch(b + 'chars.txt')).text()];
    se = await ort.InferenceSession.create(await big(b + 'parseq.onnx'), { executionProviders: ['wasm'] });
    IX = new Map(chars.map((c, i) => [c, i + 1])); const n = chars.length + 1; kana = new Int32Array(n).fill(-1); kanji = new Uint8Array(n);
    chars.forEach((c, i) => { const u = c.charCodeAt(0); if (u >= 0x30A1 && u <= 0x30F6 || c === 'ー') kana[i + 1] = i + 1; else if (u >= 0x3041 && u <= 0x3096) kana[i + 1] = IX.get(String.fromCharCode(u + 96)) || -1; if (u >= 0x4E00 && u <= 0x9FFF || u >= 0x3041 && u <= 0x3096 || u >= 0x30A1 && u <= 0x30F6 || c === '々' || c === 'ー' || c.length > 1) kanji[i + 1] = 1; });
    // フリガナの欄では、形の似た漢字・記号もカタカナとして数える
    for (const [a, k] of [['一', 'ー'], ['—', 'ー'], ['―', 'ー'], ['二', 'ニ'], ['三', 'ミ'], ['八', 'ハ'], ['夕', 'タ'], ['口', 'ロ'], ['力', 'カ'], ['工', 'エ'], ['卜', 'ト'], ['千', 'チ'], ['才', 'オ'], ['ヶ', 'ケ']]) if (IX.has(a) && IX.has(k)) kana[IX.get(a)] = IX.get(k);
    await logits(new Uint8Array(PX).fill(255)); return true;      // 1回空で動かしておく（最初の1枚を待たせない）
  })(); loading.catch(() => { loading = null; }); return loading;
}
// 256×24 の濃さ（0〜255）→ 1文字ずつの確からしさ（対数）
async function logits(g) {
  const f = new Float32Array(3 * PX); for (let i = 0; i < PX; i++) f[i] = f[PX + i] = f[2 * PX + i] = g[i] / 127.5 - 1;
  const o = await se.run({ [se.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, H, W]) }), T = o[se.outputNames[0]], L = T.dims[1], V = T.dims[2], out = new Float32Array(T.data);
  for (let i = 0; i < L; i++) { let m = -1e9, s = 0; for (let k = 0; k < V; k++) if (out[i * V + k] > m) m = out[i * V + k]; for (let k = 0; k < V; k++) s += Math.exp(out[i * V + k] - m); const l = m + Math.log(s); for (let k = 0; k < V; k++) out[i * V + k] -= l; }
  return { p: out, L, V };
}
// 使える字だけで読む（mode: kana / kanji）
function decode(q, mode) {
  const { p, L, V } = q; let s = '', c = 1; const conf = [];
  for (let i = 0; i < L; i++) {
    let b = 0, bv = p[i * V], sum = null;
    if (mode === 'kana') { sum = new Map([[0, Math.exp(p[i * V])]]); for (let k = 1; k < V; k++) if (kana[k] > 0) { const e = Math.exp(p[i * V + k]); if (e > 1e-6) sum.set(kana[k], (sum.get(kana[k]) || 0) + e); } let t = 0; sum.forEach(v => { t += v; }); sum.forEach((v, k) => { if (v > (sum.get(b) || 0)) b = k; }); if (t < 1e-5) { for (let k = 1; k < V; k++) if (kana[k] > 0 && p[i * V + k] > bv) { bv = p[i * V + k]; b = kana[k]; } } conf.push((sum.get(b) || 0) / Math.max(t, 1e-9)); }
    else { let t = Math.exp(bv); for (let k = 1; k < V; k++) if (kanji[k]) { const z = p[i * V + k]; t += Math.exp(z); if (z > bv) { bv = z; b = k; } } conf.push(Math.exp(bv) / t); }
    if (!b) break; s += chars[b - 1];
  }
  conf.forEach(v => { c = Math.min(c, v); }); return { s, conf: s ? c : 0, each: conf };
}
const EPS = Math.log(1e-7);
// ある言葉がどれくらいありそうか（1文字ずつの対数を足す）
function score(q, word, mode, head) { const { p, V } = q, ix = IX; let t = 0, i = 0; for (const ch of word) { const k = ix.get(ch); let z = k ? p[i * V + k] : EPS; if (mode === 'kana' && k) { const h = ix.get(String.fromCharCode(ch.charCodeAt(0) - 96)); if (h) z = Math.max(z, p[i * V + h]); } t += Math.max(z, EPS); i++; } return head ? t : t + Math.max(p[i * V], EPS); }
function among(q, list) { const S = list.map(w => [w, score(q, w)]).sort((a, b) => b[1] - a[1]); let t = 0; S.forEach(x => { t += Math.exp(x[1] - S[0][1]); }); return { s: S[0][0], conf: Math.exp(S[0][1] / (S[0][0].length + 1)) / t }; }      // 候補の中の確からしさ × その字そのものの確からしさ
// 決まった字だけで自由に読む（電話番号・級・曜日）。形の似た字は数に入れるが、似ていない字が強ければ自信を下げる
const LIKE = { '0': 'OoＯ０〇○。', '1': 'lI|｜１Ｉ丨', '2': 'Z２Ｚ', '3': '３ヨ', '4': '４', '5': 'S５Ｓ', '6': '６b', '7': '７ク', '8': '８B', '9': '９q', '月': '', '火': '', '水': '', '木': '本', '金': '', '土': '士', '日': '曰' };
function only(q, set, max) {
  const { p, V } = q; let s = '', conf = 1; for (let i = 0; i < Math.min(q.L, max + 1); i++) { let b = '', bv = Math.exp(p[i * V]); const end = bv; for (const c of set) { let v = 0; for (const d of c + (LIKE[c] ? [...LIKE[c]].filter(x => !set.includes(x)).join('') : '')) { const k = IX.get(d); if (k) v += Math.exp(p[i * V + k]); } if (v > bv) { bv = v; b = c; } } if (!b) { conf = Math.min(conf, end); break; } if (i === max) { conf = 0; break; } s += b; conf = Math.min(conf, bv); }
  return { s, conf: s ? conf : 0 };
}
// 字の種類を決めずに読む（印刷の文章・クラブ名など）
function free(q) { const { p, L, V } = q; let s = '', c = 0, n = 0; for (let i = 0; i < L; i++) { let b = 0, bv = p[i * V]; for (let k = 1; k < V; k++) if (p[i * V + k] > bv) { bv = p[i * V + k]; b = k; } c += bv; n++; if (!b) break; s += chars[b - 1]; } return { s, conf: s ? Math.exp(c / n) : 0 }; }
const YEARS = [...'123456', ...[1, 2, 3, 4, 5, 6].map(i => '小' + i), ...[1, 2, 3].map(i => '中' + i), ...[1, 2, 3].map(i => '高' + i), '年少', '年中', '年長'];
const DAYS = [...'月火水木金土日'], GRADES = []; for (let i = 0, n = DAYS.length; i < n; i++) for (let j = i + 1; j < n; j++) DAYS.push(DAYS[i] + DAYS[j]);
for (let i = 10; i > 0; i--) GRADES.push(i + 'B', i + 'A', String(i), i + '青', i + '赤', i + '緑'); for (let i = 6; i > 0; i--) GRADES.push('S' + i); GRADES.push('R', 'R1', 'R2', 'R3', 'RI', 'RII', 'RIII', '育成');
const minc = (d, a, b) => { const e = d.each.slice(a, b === undefined ? [...d.s].length : b); return e.length ? Math.min(...e) : 0; };
const ed = (a, b) => { let p = b.map((_, i) => i + 1); p.unshift(0); a.forEach((x, i) => { const q = [i + 1]; b.forEach((y, j) => { q.push(Math.min(q[j] + 1, p[j + 1] + 1, p[j] + (x === y ? 0 : 1))); }); p = q; }); return p[b.length]; };
const near = (s, w) => { const a = [...s], b = [...w]; let n = b.length, v = 1e9; for (const j of [b.length, b.length - 1, b.length + 1]) if (j > 0 && j <= a.length) { const e = ed(a.slice(0, j), b); if (e < v) { v = e; n = j; } } return n; };
const pre = (q, word, mode) => score(q, word, mode, true);
// 名字: 行の先頭が、漢字とフリガナの両方でいちばん合う物。勝手に読んだ結果とかけ離れていれば使わない
function surname(qk, qf, dk, df) {
  let b = null, u = null; for (const [k, f] of SEI) { const a = qk ? pre(qk, k) / k.length : 0, c = qf ? pre(qf, f, 'kana') / f.length : 0, v = a * 2 + c * 3; const o = { k, f, a, c, v: v + (k.length + f.length) * .02 }; if (!b || o.v > b.v) { if (b && b.f !== f) u = b; b = o; } else if (o.f !== b.f && (!u || o.v > u.v)) u = o; }
  b.gap = b.v - (u ? u.v : -99); b.ok = !!(qk && qf) && b.gap > .6 && (b.a > -3.2 && b.c > -1.6 || b.a > -.7 && b.c > -4.5 || b.c > -.4 && b.a > -5.5); b.conf = b.ok ? Math.min(1, .7 + Math.min(.3, b.gap / 20)) : 0; return b;
}
// 同じ字を2通りの幅で読み、確からしい方を使う（1回目ではっきり読めたら、そこで終わり）
async function best(list, mode) { let b = null; for (const g of list || []) { if (!g) continue; const q = await logits(g), d = decode(q, mode), v = d.each.reduce((s, x) => s + Math.log(Math.max(x, 1e-6)), 0) / d.each.length; if (d.s && (!b || v > b.v)) b = { q, d, v }; if (b && b.d === d && Math.min(...d.each) > .93) break; } return b; }
// m: { kanji, kana: [濃さ…], age, year, month, day, wday, grade, tel: [濃さ×3], dist: [..], gapK, gapF: 名字と名前のすき間の場所（0〜1、なければ 0）, known: [[名字,名前,ミョウジ,ナマエ]…] }
async function read(m) {
  await load(); const out = { sei: null, mei: null, seiK: null, meiK: null };
  const K = await best(m.kanji, 'kanji'), F = await best(m.kana, 'kana'), dk = K && K.d, df = F && F.d, cutAt = (g, n) => g && n > 1 ? Math.max(1, Math.min(n - 1, Math.round(n * g))) : 0;
  let kn = null; if (K && F) for (const x of m.known || []) { const a = [...(x[0] + x[1])], b = x[2] + x[3]; if (!a.length || !b) continue; const v = score(K.q, a) / (a.length + 1) * 2 + score(F.q, b, 'kana') / (b.length + 1) * 3; if (!kn || v > kn.v) kn = { x, v }; }
  const d = K && F ? surname(K.q, F.q, dk, df) : { ok: false };
  if (kn && kn.v > -3) { const x = kn.x; [out.sei, out.mei, out.seiK, out.meiK] = x.map(s => ({ s, conf: .97 })); out.known = true; }
  else if (d.ok) { const i = near(dk.s, d.k), j = near(df.s, d.f); out.sei = { s: d.k, conf: d.conf }; out.seiK = { s: d.f, conf: d.conf }; out.mei = { s: [...dk.s].slice(i).join(''), conf: minc(dk, i) }; out.meiK = { s: df.s.slice(j), conf: minc(df, j) }; }
  else {
    if (dk) { const c = [...dk.s], i = cutAt(m.gapK, c.length); out.sei = { s: c.slice(0, i || c.length).join(''), conf: i ? minc(dk, 0, i) * .8 : 0 }; out.mei = { s: i ? c.slice(i).join('') : '', conf: i ? minc(dk, i) * .8 : 0 }; }
    if (df) { const j = cutAt(m.gapF, df.s.length); out.seiK = { s: df.s.slice(0, j || df.s.length), conf: j ? minc(df, 0, j) * .8 : 0 }; out.meiK = { s: j ? df.s.slice(j) : '', conf: j ? minc(df, j) * .8 : 0 }; }
  }
  // 下の名前は、すき間から右だけでも読んでみて、確からしい方を使う（名字の最後の字が混ざるのを防ぐ）
  if (!out.known) for (const [k, g, mode] of [['mei', m.kanjiR, 'kanji'], ['meiK', m.kanaR, 'kana']]) { if (!g || !out[k] || out[k].conf > .93) continue; const o = await best([g], mode); if (!o) continue; const c = minc(o.d, 0), was = out[k].s; if (c > out[k].conf || was.length > o.d.s.length && was.endsWith(o.d.s) && c > .3) out[k] = { s: o.d.s, conf: c }; }
  for (const k of ['seiK', 'meiK']) if (out[k]) out[k].s = out[k].s.replace(/^[ァィゥェォッャュョ]/, c => 'アイウエオツヤユヨ'['ァィゥェォッャュョ'.indexOf(c)]);
  const seq = (a, b, z) => { const o = []; for (let i = a; i <= b; i++) o.push(String(i).padStart(z || 1, '0')); return o; }, num = async (g, list) => g ? among(await logits(g), list) : { s: '', conf: 0 };
  out.age = await num(m.age, seq(3, 18)); out.year = await num(m.year, m.years || seq(5, 24, 2)); out.month = await num(m.month, seq(1, 12)); out.day = await num(m.day, seq(1, 31));
  const fr = async (g, set, max) => g ? only(await logits(g), set, max) : { s: '', conf: 0 };
  if (m.tel || m.grade || m.wday) {
    const one = m.tel && m.tel.length === 1, T = []; for (const g of m.tel || []) T.push(await fr(g, one ? '0123456789-' : '0123456789', one ? 13 : 5));
    if (one && T[0].s) { const d = T[0].s.replace(/-/g, ''), k = /^0[5789]0/.test(d) || d.length === 11 ? 3 : d.length === 10 ? (/^0[36]/.test(d) ? 2 : 3) : 0, h = T[0].s.split('-'); const s = h.length === 3 && h.every(Boolean) ? h.join('-') : k ? d.slice(0, k) + '-' + d.slice(k, -4) + '-' + d.slice(-4) : d, c = T[0].conf; T.length = 0; s.split('-').forEach(x => T.push({ s: x, conf: Math.cbrt(c) })); }
    const all = T.map(x => x.s).join('');
    out.tel = { s: T.map(x => x.s).filter(Boolean).join('-'), conf: T.length === 3 && T.every(x => x.s) && /^0\d{9,10}$/.test(all) && T[2].s.length === 4 ? T.reduce((v, x) => v * x.conf, 1) : 0 };
    const vs = async (g, list, set, max) => { if (!g) return { s: '', conf: 0 }; const q = await logits(g), a = among(q, list), b = only(q, set, max); return a.s === b.s ? a : b.conf > .9 ? b : { s: a.s, conf: Math.min(a.conf, .6) }; };
    out.wday = await vs(m.wday, DAYS, '月火水木金土日', 4); out.wday.s = [...out.wday.s].join('・'); out.grade = await vs(m.grade, m.grades && m.grades.length ? GRADES.concat(m.grades) : GRADES, '0123456789ABCDEFGHJKLMNPRSTUVWXYZ青赤緑育成', 4);
  }
  if (m.syear) out.syear = await num(m.syear, YEARS);
  if (m.club) { const q = await logits(m.club), a = m.clubs && m.clubs.length ? among(q, m.clubs) : null, b = free(q), n = Math.max(1, a ? a.s.length : 1); out.club = a && (a.s === b.s || ed([...a.s], [...b.s]) / n < .4) ? { s: a.s, conf: Math.max(a.conf, a.s === b.s ? .95 : .5) } : Object.assign(b, { conf: Math.min(b.conf, .6) }); }
  // 種目を字で書く欄: いろいろな書き方の中から、いちばん合う種目（m.events: [[書き方, 種目]…]）
  if (m.ev) { out.ev = []; for (const g of m.ev) { if (!g || !(m.events || []).length) { out.ev.push(null); continue; } const q = await logits(g), S = m.events.map(([w, e]) => ({ w, e, v: score(q, w) / (w.length + 1) })).sort((a, b) => b.v - a.v), u = S.find(x => x.e !== S[0].e), gap = u ? S[0].v - u.v : 3; out.ev.push({ s: S[0].e, conf: Math.exp(S[0].v) > .25 ? Math.min(1, gap * 1.4) * (Math.exp(S[0].v) > .6 ? 1 : .8) : 0, raw: free(q).s }); } }
  if (m.time) { out.time = []; for (const P of m.time) { if (!P || !P.some(Boolean)) { out.time.push(null); continue; } if (P.length === 3) { const d = []; for (const g of P) d.push(g ? await fr(g, '0123456789', 2) : { s: '', conf: 1 }); out.time.push(d[1].s ? { s: (d[0].s && +d[0].s ? +d[0].s + ':' : '') + d[1].s.padStart(2, '0') + '.' + (d[2].s || '0').padEnd(2, '0'), conf: d.reduce((v, x) => v * x.conf, 1) } : null); } else { const x = await fr(P[0], '0123456789:.', 8); out.time.push(x.s ? { s: x.s.replace(/^[:.]+|[:.]+$/g, ''), conf: x.conf } : null); } } }
  out.dist = []; for (let i = 0; i < Math.max(2, (m.dist || []).length); i++) out.dist.push(await num((m.dist || [])[i], (m.dists || [])[i] || ['25', '50', '100'])); return out;
}
// 印刷の文章: 切り出した行を順に読む（写真の申込書・名簿）
async function lines(m) { await load(); const out = []; for (let i = 0; i < m.g.length; i++) { out.push(free(await logits(m.g[i]))); if (i % 4 === 3) postMessage({ type: 'lines', id0: m.id, v: (i + 1) / m.g.length }); } return out; }
let chain = Promise.resolve();      // 届いた順に1つずつ（同時に動かすと認識の部品が止まる）
self.onmessage = e => { chain = chain.then(() => handle(e)); };
const handle = async e => { const m = e.data || {}; try { postMessage({ id: m.id, ok: true, res: m.type === 'load' ? await load() : m.type === 'lines' ? await lines(m) : await read(m) }); } catch (x) { postMessage({ id: m.id, ok: false, err: String(x && x.message || x) }); } };
