// Measures the page's own ranking on hand-written questions that avoid the FAQ title's wording.
// usage: node check.mjs   (reads site/docs.json written by build.py)
import { readFileSync } from "node:fs";
import { buildIndex, search, status } from "./src/search.js";

const docs = JSON.parse(readFileSync(new URL("./site/docs.json", import.meta.url), "utf8"));
const ix = buildIndex(docs);
// [question in a visitor's own words, gold FAQ ids]
const QA = [
  ["강아지랑 공원 산책해도 돼요?", ["19009"]],
  ["공원 문 몇 시에 닫아요", ["18985"]],
  ["차 대면 10분에 얼마예요", ["19019"]],
  ["공연 보러 가는데 주차비 할인 있나요", ["19023"]],
  ["몽촌토성역에서 가는 길", ["18989"]],
  ["담배 피울 수 있는 곳 있나요", ["19003"]],
  ["공연 보고 지갑을 잃어버렸어요", ["18987"]],
  ["드론 날려도 되나요", ["19040"]],
  ["분수는 언제 틀어요", ["19005"]],
  ["물 마실 곳", ["18999"]],
  ["웨딩 촬영하려면 돈 내야 하나요", ["18982"]],
  ["장미 보러 가려면 미리 신청해야 하나요", ["18975"]],
  ["장미 제일 예쁠 때가 언제예요", ["18974"]],
  ["미사 경정공원 들어갈 때 돈 내나요", ["18992"]],
  ["미사경정공원에서 고기 구워 먹어도 돼요", ["18995"]],
  ["미사경정공원 텐트", ["18994"]],
  ["장애인 주차 자리", ["19022"]],
  ["반창고 살 수 있어요", ["19029"]],
  ["매점 몇 시까지 해요", ["19030"]],
  ["인라인 빌릴 수 있나요", ["19013"]],
];
const n = QA.length;
let hit1 = 0, hit3 = 0, rr = 0;
const misses = [];
for (const [q, gold] of QA) {
  const ranked = search(ix, q, 10).map((h) => h.doc.id);
  const r = ranked.findIndex((id) => gold.includes(id));
  if (r === 0) hit1++;
  if (r >= 0 && r < 3) hit3++;
  if (r >= 0) rr += 1 / (r + 1);
  if (r < 0 || r >= 3) misses.push(`${q} -> rank ${r < 0 ? "none" : r + 1}`);
}
const ended = docs.filter((d) => status(d, "2026-11-28") === "ended").length;
const dated = docs.filter((d) => d.end).length;
console.log(JSON.stringify({ n, "hit@1": +(hit1 / n).toFixed(3), "hit@3": +(hit3 / n).toFixed(3), mrr: +(rr / n).toFixed(3),
  noise: `n=${n}: one question moves hit@k by ${(100 / n).toFixed(1)} points`, misses,
  ended_notices: `${ended}/${dated} dated notices already ended on 2026-11-28` }, null, 1));
