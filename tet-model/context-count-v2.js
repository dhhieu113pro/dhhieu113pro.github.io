// Web session context, not model memory. Only supported menu slots are carried.
const numbers = {một:1, hai:2, ba:3, bốn:4, năm:5, sáu:6, bảy:7, tám:8, chín:9, mười:10};
const titleRegion = {bắc:"Bắc", trung:"Trung", nam:"Nam"};
const clean = text => text.toLocaleLowerCase("vi").normalize("NFC").trim()
  .replace(/[.,!?;:]+/g, " ").replace(/\s+/g, " ").trim();

function parse(text) {
  const q = clean(text);
  const count = q.match(/(?:^| )(10|[1-9]|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười) món(?: |$)/)?.[1];
  const day = q.match(/(?:^| )mùng ([1-5]|một|hai|ba|bốn|năm)(?: |$)/)?.[1];
  const region = q.match(/(?:^| )miền (bắc|trung|nam)(?: |$)/)?.[1];
  const diet = /(?:^| )không (?:ăn )?chay(?: |$)/.test(q) ? "mặn"
    : /(?:^| )(?:món |ăn )?chay(?: |$)/.test(q) ? "chay"
    : /(?:^| )(?:món|ăn) mặn(?: |$)/.test(q) ? "mặn" : undefined;
  const slots = {};
  if (count) slots.count = numbers[count] || Number(count);
  if (day) slots.day = numbers[day] || Number(day);
  if (region) slots.region = titleRegion[region];
  if (diet) slots.diet = diet;
  const f = q
    .replace(/\bmùng (?:[1-5]|một|hai|ba|bốn|năm)(?= |$)/gu, " ")
    .replace(/(?:^| )miền (?:bắc|trung|nam)(?= |$)/gu, " ")
    .replace(/(?:^| )(?:10|[1-9]|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười) món(?= |$)/gu, " ")
    .replace(/(?:^| )(?:không (?:ăn )?chay|(?:món |ăn )?chay|(?:món|ăn) mặn)(?= |$)/gu, " ")
    .replace(/\s+/g, " ").trim();
  const followup = Object.keys(slots).length > 0 &&
    /^(?:(?:mình|tôi|nhà mình|còn|vậy|đổi|sang|qua|thành|ở|cho|chỉ|lấy|thôi|nhé|nha|thì sao|thì thế nào|thử|đi)(?: |$))*$/u.test(f);
  const menu = /gợi ý|ăn gì|món gì|mâm tết|thực đơn|(?:^| )cho (?:mình |tôi )?(?:10|[1-9]) món/.test(q);
  // Unknown constraints (allergies, budget, quoted text etc.) must not vanish in a rewrite.
  const simple = /^(?:(?:hi|hello|xin chào|chào bạn|chào mây|mình|tôi|bạn|gợi ý|cho|ở|ăn gì|món gì|ngày tết|dịp tết|mâm tết|thực đơn|tết|ngày|ăn|món|cho cả nhà|cả nhà|nhé|nha)(?: |$))*$/u.test(f);
  return {slots,followup,menu,simple};
}

function format({count,day,region,diet}) {
  return `Gợi ý ${count ?? 3} món Tết${diet ? " " + diet : ""}${day ? " cho mùng " + day : ""}${region ? " ở miền " + region : ""}.`;
}

export function applyContext(text, previous) {
  const {slots,followup,menu,simple} = parse(text);
  if (followup && previous) {
    const next = {...previous, ...slots};
    return {text:format(next), next, reused:true};
  }
  // Incomplete follow-up without an anchor or change of topic stays raw.
  // Greetings don't need context but preserve an active menu.
  return {text, next:menu && simple ? slots
    : /^(?:hi|hey|hello|xin chào|chào|chào bạn|chào mây|cảm ơn(?: bạn| mây)?|thanks|thank you)[.!? ]*$/iu.test(text)
      ? previous : null, reused:false};
}
