import { updatePaymentsData, updatePaymentsViews } from "./lifecycle-payments.js?v=1";
import { updateOperationsData, updateOperationsViews } from "./lifecycle-operations.js?v=5";

const snapshotTag = /(<script\b(?=[^>]*\bid="snapshot")[^>]*>)([\s\S]*?)(<\/script\s*>)/i;
const appCases = {
  "а": "тренерского приложения",
  "у": "тренерскому приложению",
  "ом": "тренерским приложением",
  "е": "тренерском приложении",
  "ии": "тренерском приложении",
  "ию": "тренерскому приложению",
  "ием": "тренерским приложением",
  "ия": "тренерского приложения",
  "ие": "тренерское приложение",
  "": "тренерское приложение",
};
const app = appCases[""];
const telegram = "(?:Telegram|Teleram|Телеграмм?)";
const miniApp = "(?:(?:" + telegram + ")\\s*[-–—]?\\s*)?Mini[\\s-]*App";
const telegramBot = telegram + "[\\s‑–—-]*бот";
const capital = value => value[0].toUpperCase() + value.slice(1);
const sameCase = (matched, replacement) => /^[А-ЯЁ]/.test(matched) ? capital(replacement) : replacement;

function applicationTerms(value) {
  return value
    .replace(new RegExp(`(тренерск[а-яё]+ приложени[а-яё]+)(?:\\s*\\(${telegramBot}\\)|\\s*[—–-]\\s*${telegramBot}|\\s+(?:в|из)\\s+${telegram})`, "gi"), "$1")
    .replace(new RegExp(`(вход[а-яё]*|работ[а-яё]*|роль назначается после входа) в ${miniApp}`, "gi"), "$1 в " + appCases.е)
    .replace(new RegExp(`(Откройте) (?:${miniApp}|мини[‑–— -]приложение)\\s+(?:в|из)\\s+${telegram}`, "gi"), "$1 " + app)
    .replace(new RegExp(`(в|через)\\s+${miniApp}(?![a-z])`, "gi"), (_m, prep) => prep + " " + (prep.toLowerCase() === "в" ? appCases.е : app))
    .replace(new RegExp(`(из|для)\\s+${miniApp}(?![a-z])`, "gi"), "$1 " + appCases.а)
    .replace(new RegExp(`(?:тренерск[а-яё]+\\s+)?${miniApp}(?![a-z])`, "gi"), (match, offset, source) =>
      /^[А-ЯЁ]/.test(match) || !offset || /[:.!?]\s*$/.test(source.slice(0, offset)) ? capital(app) : app)
    .replace(new RegExp(`(?:тренерск[а-яё]+\\s+)?${telegramBot}(ом|а|у|е)?(?![а-яё])(?:\\s+(?:для\\s+)?тренеров)?`, "gi"),
      (match, ending, offset, source) => {
        if (!ending && /в\s+$/.test(source.slice(0, offset))) return app;
        const phrase = appCases[(ending || "").toLowerCase()];
        return !offset || /[.!?]\s*$/.test(source.slice(0, offset)) ? capital(phrase) : sameCase(match, phrase);
      })
    .replace(/мини[‑–— -]приложен(иями|ием|иях|ии|ию|ия|ие)(?![а-яё])/gi,
      (match, ending) => sameCase(match, appCases[ending.toLowerCase()] || app));
}

function appInstructions(value) {
  return value
    .replace(/Нажмите «Поделиться в Telegram» или «Копировать» и передайте ссылку тренеру\. Тренер должен открыть её в своём Telegram\./gi,
      "Скопируйте ссылку-приглашение и передайте её тренеру лично. По ссылке тренер подключается к приложению.")
    .replace(/и попросите открыть её в Telegram\./gi, "для подключения к тренерскому приложению.")
    .replace(/Отметки «Ещё не вошёл в Telegram» и «Заблокировал бота»[^\n]*\./gi,
      "Проверьте, что сотрудник завершил вход в приложение и у него есть доступ к нужному клубу.")
    .replace(/Отметки «Доступ отключён», «Бот заблокирован» и «Ещё не вошёл в Telegram»[^\n]*\./gi,
      "Проверьте состояние доступа к клубу и завершён ли вход в приложение.")
    .replace(/Нажмите «Получить Excel»\. После сообщения[^\n]*чат с ботом: туда придёт файл по закреплённым за вами клубам\./gi,
      "Нажмите «Получить Excel», чтобы запросить отчёт по закреплённым за вами клубам.")
    .replace(/Нажмите «Запросить отчёт»\. После сообщения[^\n]*чат с ботом: туда придёт Excel-файл\./gi,
      "Нажмите «Запросить отчёт», чтобы сформировать выгрузку посещаемости в Excel.")
    .replace(/\(имя, Telegram, клубы\)/gi, "(имя и клубы)");
}

function replaceAppBot(value) {
  return value
    .replace(/Бот тренеров, связанный с Bitrix24/gi, "Отдельное тренерское приложение, связанное с Bitrix24")
    .replace(/Бот и система клиенту автоматически не пишут/gi, "Тренерское приложение автоматически не отправляет сообщения клиенту")
    .replace(/(^|[^а-яёa-z-])бот(ом|а|у|е)?(?![а-яё])/gi, (match, boundary, ending) => {
      const term = { "": "приложение", "ом": "приложением", "а": "приложения", "у": "приложению", "е": "приложении" }[(ending || "").toLowerCase()];
      return boundary + sameCase(match.slice(boundary.length), term);
    });
}

function updateSnapshot(data) {
  const removeCard = record => record.stage === "A3" && /^A3\.4$/i.test(record.code || "");
  for (const [id, record] of Object.entries(data.regs)) {
    if (removeCard(record)) delete data.regs[id];
  }

  for (const [collection, records] of Object.entries(data)) {
    for (const [id, record] of Object.entries(records)) {
      const appGuide = collection === "regs" && /^A3\.[789]$/.test(record.code);
      const appStandard = collection === "regs" && record.code === "A3.1";
      const inApplicationContext = record.stage === "A3" || (collection === "stages" && id === "A3")
        || ["A2-s06", "CLUB-s14", "reg55", "ctl215", "rh37", "risk_cl11", "gl31"].includes(id)
        || (collection === "roles" && ["tr", "upr", "trs"].includes(id));
      for (const [key, value] of Object.entries(record)) {
        if (typeof value !== "string" || (collection === "ddx" && key === "ddx")) continue;
        let updated = value;
        if (appGuide || appStandard) updated = appInstructions(updated);
        updated = applicationTerms(updated);
        if (inApplicationContext && collection !== "changelog") updated = replaceAppBot(updated);
        if (collection !== "changelog") updated = updated.replace(/,\s*памятки\s+A3\.4\b/gi, "");
        record[key] = updated;
      }
    }
  }
  return data;
}

function roleRegulationGroups(regulations, renderCard = regCard) {
  const groups = new Map();
  const defaultGroups = {
    tr: "Тренер",
    upr: "Территориальный менеджер",
    "unassigned": "Регламенты без назначенной должности",
  };
  for (const regulation of regulations) {
    const roleIds = new Set(String(regulation.audience || "").split(",").map(value => value.trim()).filter(Boolean));
    if (!roleIds.size) roleIds.add("unassigned");
    for (const id of roleIds) {
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(regulation);
    }
  }
  const label = id => defaultGroups[id] || role(id)?.name || roleShort(id);
  const preferred = ["tr", "upr"];
  const priority = id => id === "unassigned" ? preferred.length + 1 : (preferred.includes(id) ? preferred.indexOf(id) : preferred.length);
  const ordered = [...groups].sort(([a], [b]) => priority(a) - priority(b) || label(a).localeCompare(label(b), "ru"));
  return ordered.map(([id, list]) => `<section class="section" data-regulation-role="${esc(id)}"><div class="sechead"><h2>${esc(label(id))}</h2></div><div class="doclist">${list.slice().sort((a, b) => a.code.localeCompare(b.code, "ru", {numeric: true})).map(renderCard).join("")}</div></section>`).join("");
}

function registryCard(regulation) {
  return regCard(regulation).replace(
    '<span class="tag">' + esc(regulation.code),
    `<span class="tag stage">${esc(stageLabel(regulation.stage))}</span><span class="tag">${esc(regulation.code)}`
  );
}

function updateViews(html) {
  return applicationTerms(html)
    .replaceAll("Отметки тренеров в боте онбординга", "Отметки тренеров в тренерском приложении")
    .replace('`<div class="doclist">${list.map(regCard).join("")}</div>`', 'roleRegulationGroups(list)')
    .replace(/case "regs": h \+= list\.length \? [^\n]+ : emptyBlock\(col\); break;/,
      'case "regs": h += list.length ? roleRegulationGroups(list, registryCard) : emptyBlock(col); break;')
    .replace("function regCard(r){",
      roleRegulationGroups.toString() + "\n" + registryCard.toString() + "\nfunction regCard(r){");
}

export function updateLifecycleHtml(html, publishedAt, trainers) {
  const match = snapshotTag.exec(html);
  if (!match) throw new Error("Снимок базы не найден.");
  const [whole, open, json, close] = match;
  const snapshot = JSON.stringify(updatePaymentsData(updateOperationsData(updateSnapshot(JSON.parse(json))))).replaceAll("<", "\\u003c");
  const head = html.slice(0, match.index);
  const tail = updatePaymentsViews(updateOperationsViews(updateViews(html.slice(match.index + whole.length)), publishedAt));
  if (!tail.includes('list.length ? roleRegulationGroups(list)') ||
      !tail.includes('case "regs": h += list.length ? roleRegulationGroups(list,')) {
    throw new Error("Не найдены разделы регламентов.");
  }
  const directory = trainers ? '<script id="trainer-directory-data" type="application/json">'
    + JSON.stringify(trainers).replaceAll("<", "\\u003c") + '</script>' : "";
  return head + open + snapshot + close + directory + tail;
}
