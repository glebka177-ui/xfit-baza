import { applyRetentionRevision } from "./lifecycle-retention.js?v=1";

const transitions = {
  "A3.6": "С-A3.1",
  "A4.3": "С-A4.1",
  "A5.2": "С-A5.1",
  "A5.3": "С-A5.2",
  "A5.4": "С-A5.3",
};

const analytics = {
  stage: "A5", ord: 20, code: "A5.5", title: "Ежемесячная аналитика эффективности голосовых роботов",
  audience: "rop", status: "Действует", version: "1",
  purpose: "Оценить затраты и дополнительный результат голосовых роботов по каждому сценарию и по сети.",
  trigger: "Закрытие календарного месяца",
  deadline: "Ежемесячно после сверки выгрузок, платежей и счетов поставщиков",
  text: `## Данные и сверка
— CCO выгружает звонки, минуты, результаты и версии сценариев из платформы телефонии, заявки и статусы из Bitrix24, визиты из СКУД и подтверждённые платежи и возвраты из платёжной системы.
— Свяжите события по ID клиента и сценарию. Считайте попытки и уникальных клиентов отдельно. Повторные звонки, пересечения сценариев и оплату одного клиента учитывайте без дублей. Зафиксируйте период, когорту, окно измерения и дату выгрузки.
## Затраты и результат
— По каждому сценарию рассчитайте затраты: минуты и тарификация звонков, стоимость платформы, поддержка и разовые доработки. Зафиксируйте правило распределения общих затрат. Стоимость SMS показывайте отдельной строкой.
— Покажите попытки, дозвоны, завершённые диалоги, целевые результаты и воронку по сценарию. Для «Анны» и сценарного робота считайте восстановленные платежи и сумму оплат за вычетом возвратов. Для «Марии» считайте возвраты к визитам и последующее продление или оплату в согласованном окне.
## Расчёт дополнительного эффекта
1. Сравните клиентов, назначенных на звонок, с одновременной контрольной группой без звонка. Стратифицируйте по клубу, сценарию и исходному статусу. Делите целевые результаты на число всех клиентов в группе, включая недозвоны.
2. Дополнительные результаты = размер группы с назначенным звонком × (конверсия группы со звонком − конверсия контроля).
3. Дополнительный денежный вклад = размер группы со звонком × разница среднего вклада на клиента между группами. Для показателя вклада вычтите возвраты и относимые переменные расходы. Учитывайте подтверждённые поступления и вклад по отдельности. Визиты без подтверждённых поступлений покажите отдельно.
4. Чистый эффект = дополнительный денежный вклад − затраты на роботов. ROI = чистый эффект ÷ затраты × 100 %. Стоимость дополнительного результата = затраты ÷ число дополнительных результатов. При нулевых затратах или неположительном числе дополнительных результатов соответствующий показатель отметьте как неприменимый.
5. Если контрольной группы нет, публикуйте затраты и наблюдаемый результат. Сравнение с прошлым месяцем указывайте как ориентир с оговоркой о сезонности, изменениях базы и других касаниях. Отразите малую выборку и пропущенные данные.
## Корректировки сценариев
— CCO разбирает примеры диалогов и причины отказов, выделяет проблемную ветку, фиксирует гипотезу, метрику, ответственного и срок. Сценарий и версию зафиксируйте в разделе «Скрипты» соответствующей стадии.
— Проверьте согласие на канал, правила остановки звонков, передачу на сотрудника и запись статусов перед запуском. Проведите пробный прогон и сравнение с контрольной группой. После проверки примите решение о раскатке, доработке или откате. В следующем отчёте сопоставьте результат до и после изменения.`,
};

function renamePosition(value) {
  const cases = { "ий": "ый менеджер", "его": "ого менеджера", "ему": "ому менеджеру", "им": "ым менеджером", "ем": "ом менеджере", "ие": "ые менеджеры", "их": "ых менеджеров", "ими": "ыми менеджерами" };
  return value.replace(/управляющ(ими|его|ему|ий|им|ем|ие|их)(?:[ \t]+клуб(?:ами|ом|ов|а|ы))?(?![а-яё])/gi,
    (match, ending) => (/^[А-ЯЁ]/.test(match) ? "Территориальн" : "территориальн") + cases[ending.toLowerCase()]);
}

function replaceReferences(value) {
  return value.replace(/(?<![А-Яа-я\w])(?:A3\.6|A4\.3|A5\.[234])(?!\d)/g, code => transitions[code])
    .replace(/(?<![СC]-)A5\.1\b/g, "«Управление и контроль» A5")
    .replace(/(?:регламент[а-яё]*\s+)?(?<![СC]-)(?:\(?A3\.1\)?)(?!\d)/gi, "тренерское приложение")
    .replace(/(тренерск[а-яё]+ приложени[а-яё]+)(?:\s*[:—-]?\s*(?:\(тренерское приложение\)|тренерское приложение))+/gi, "$1");
}

export function updateOperationsData(data) {
  for (const [id, record] of Object.entries(data.regs)) {
    if (transitions[record.code]) {
      const code = transitions[record.code];
      data.scripts[id] = {stage: record.stage, code, title: record.title, status: record.status,
        when: record.trigger, channel: record.code === "A5.2" ? "SMS" : record.code === "A3.6" || record.code === "A4.3" ? "Звонок и SMS" : "Звонок",
        text: record.text || record.order || ""};
      delete data.regs[id];
      continue;
    }
    if (["A3.1", "A5.1"].includes(record.code)) {
      delete data.regs[id];
      continue;
    }
    const roles = String(record.audience || "").split(",").map(value => value.trim()).filter(Boolean);
    let allowed = roles.filter(id => id !== "integ" && id !== "twin" && id !== "owner"
      && (id !== "rop" || record.code === "A3.5"));
    if (record.code === "A3.9") {
      allowed = ["upr"];
      record.title = "Настройка тренерского приложения — инструкция территориального менеджера";
    }
    if (record.code === "A3.7") allowed = allowed.filter(id => id !== "upr" && id !== "trs");
    if (record.code === "A3.8") allowed = [...new Set([...allowed, "upr", "trs"])];
    if (roles.length && !allowed.length) delete data.regs[id];
    else record.audience = allowed.join(",");
  }
  data.regs.voiceRobotMonthly = { ...analytics };
  const reactivation = Object.values(data.regs).find(record => record.code === "A6.1");
  if (reactivation?.text) {
    const blocks = reactivation.text.split(/(?=^## )/m);
    const scriptBlocks = blocks.filter(block => /^## (Звонок менеджера|Голосовой робот)/.test(block));
    scriptBlocks.forEach((text, index) => {
      const title = text.split("\n", 1)[0].replace(/^## /, "");
      data.scripts["reactivation-" + index] = {
        stage: "A6", code: "С-A6." + (index + 1), title, channel: "Звонок", status: reactivation.status,
        when: index ? "Автоматическая волна после приёмки A5, проверки воронки, согласий и контрольной группы" : "Тёплый сегмент 11–30 дней",
        text
      };
    });
    reactivation.text = blocks.filter(block => !scriptBlocks.includes(block)).join("")
      .replace("по сценарию звонка ниже", "по сценарию на вкладке «Скрипты»");
  }

  for (const [id, risk] of Object.entries(data.risks)) {
    if (risk.kind !== "Риск") delete data.risks[id];
  }
  for (const record of Object.values(data.controls)) {
    record.freq = "Ежемесячно";
  }
  for (const record of Object.values(data.rhythm)) {
    record.level = "Месяц";
    record.time = "Ежемесячно";
  }

  if (data.steps["A3-s05"]) {
    Object.assign(data.steps["A3-s05"], {
      action: "Тренерское приложение назначает вводную автоматически по очереди клуба. Территориальный менеджер подключается, только когда карточка получила статус «Не распределена». Он вручную назначает тренера и указывает причину в карточке. Исход связи фиксирует назначенный тренер.",
      trigger: "Статус «Не распределена» → задача территориальному менеджеру. Ручное назначение фиксируется в журнале.",
    });
  }
  if (data.raci["A3-r05"]) data.raci["A3-r05"].action = "Карточка «Не распределена»: территориальный менеджер назначает тренера вручную";
  for (const [collection, records] of Object.entries(data)) {
    if (collection === "changelog") continue;
    for (const record of Object.values(records)) {
      for (const [key, value] of Object.entries(record)) {
        if (typeof value !== "string" || ["code", "id"].includes(key)) continue;
        record[key] = replaceReferences(renamePosition(value))
          .replace(/«Не распределена» и «Не удалось связаться»/gi, "«Не распределена»")
          .replace(/«Не удалось связаться»\s*→\s*территориальному менеджеру/gi, "«Не удалось связаться» → тренер фиксирует итог связи")
          .replace(/«Не удалось связаться»: карточка уходит территориальному менеджеру\./gi,
            "«Не удалось связаться»: тренер фиксирует этот итог в карточке.")
          .replace(/,?\s*если очередь исчерпана или клиент не ответил/gi, ", только если заявка не распределена автоматически");
      }
    }
  }
  applyRetentionRevision(data);
  const renameNetworkAdministrator = value => value.replace(/администратор(ом|ами|ов|ам|а|у|е|ы)? сети/gi,
    (match, ending) => {
      const replacement = {"": "территориальный менеджер", а: "территориального менеджера", у: "территориальному менеджеру",
        ом: "территориальным менеджером", е: "территориальном менеджере", ы: "территориальные менеджеры",
        ов: "территориальных менеджеров", ам: "территориальным менеджерам", ами: "территориальными менеджерами"}[ending?.toLowerCase() || ""];
      return /^[А-ЯЁ]/.test(match) ? replacement[0].toUpperCase() + replacement.slice(1) : replacement;
    });
  for (const [collection, records] of Object.entries(data)) {
    if (collection === "changelog") continue;
    for (const [id, record] of Object.entries(records)) {
      for (const [key, value] of Object.entries(record)) {
        if (typeof value !== "string" || ["id", "code"].includes(key)) continue;
        record[key] = renameNetworkAdministrator(value).replace(/регламент (С-A[3-6]\.\d+)/gi, "скрипт $1");
        if (collection === "steps" && id === "A3-s06") {
          record[key] = record[key].replace(/\(скрипт С-A3\.1\.(?!\d)/g, "(скрипт С-A3.1).");
        }
      }
    }
  }
  return data;
}

function viewTrainers() {
  const registry = location.hash === "#ref.trainers.registry";
  const data = document.querySelector("#trainer-directory-data");
  let h = `<div class="pagehead"><span class="eyebrow">Справочник</span><h1>Тренеры</h1></div>
    <div class="tabs" role="tablist"><a class="tab" role="tab" aria-selected="${!registry}" href="#ref.trainers">Аудит тренеров</a><a class="tab" role="tab" aria-selected="${registry}" href="#ref.trainers.registry">Реестр тренеров</a></div>`;
  if (!data) return h + '<div class="note">Данные справочника ещё не загружены.</div>';
  const {audit, roster} = JSON.parse(data.textContent);
  if (!registry) {
    return h + '<p class="note">Заполненных аудитов: ' + audit.filter(record => record.title !== "Сводка").length + '</p><div class="doclist">' + audit.map(record =>
      `<details class="doc"><summary><span class="t">${esc(record.title)}</span></summary><div class="tablewrap"><table><tbody>${record.rows.map(row => "<tr>" + row.map(value => "<td>" + esc(value) + "</td>").join("") + "</tr>").join("")}</tbody></table></div></details>`
    ).join("") + '</div>';
  }
  return h + '<p class="note">Записей в реестре: ' + roster.records.length
    + ' · С фото: ' + roster.records.filter(record => record.photo).length + '</p><div class="tablewrap"><table><thead><tr>' + roster.headers.map(label => "<th>" + esc(label) + "</th>").join("") + '</tr></thead><tbody>'
    + roster.records.map(record => "<tr>" + record.values.map((value, i) => i === roster.photoIndex && record.photo
      ? '<td><img loading="lazy" width="72" height="72" style="object-fit:cover;border-radius:6px" alt="Фото тренера" src="' + esc(record.photo) + '"></td>'
      : "<td>" + esc(value) + "</td>").join("") + "</tr>").join("") + '</tbody></table></div>';
}

export function updateOperationsViews(html, publishedAt) {
  return replaceReferences(renamePosition(html))
    .replace('["regs","Регламенты"],', '["regs","Регламенты"],["scripts","Скрипты"],')
    .replace('regs:["regs"],control:', 'regs:["regs"],scripts:["scripts"],control:')
    .replace(/ && !\(id === "(?:A5|CLUB)" && k === "scripts"\)/g, '')
    .replace('!(id === "A5" && (k === "motivation" || k === "scripts"))', '!(id === "A5" && k === "motivation")')
    .replace('["risks","Риски и вопросы"]', '["risks","Риски"]')
    .replaceAll("Риски и открытые вопросы", "Риски")
    .replace('["ddx","Практики DDX"],', '["ddx","Практики DDX"],["trainers","Тренеры"],')
    .replace('b === "distr")) return', 'b === "distr" || b === "trainers")) return')
    .replace('function viewRef(col){', viewTrainers.toString() + '\nfunction viewRef(col){\n  if (col === "trainers") return viewTrainers();')
    .replace('function table(col, list, cols, opts = {}){',
      'function table(col, list, cols, opts = {}){\n  cols = cols.filter(c => c.label !== "Норма" && (col !== "risks" || c.k !== "status"));')
    .replace('if (sch.fields.some(x => x.k === "status")) h += sel', 'if (col !== "risks" && sch.fields.some(x => x.k === "status")) h += sel')
    .replaceAll('level:"Неделя"', 'level:"Месяц"')
    .replaceAll('class="script" style="grid-column:1/-1">${esc(s.text)}', 'class="regbody" style="grid-column:1/-1">${regMd(s.text)}')
    .replaceAll(" по стандарту ДИ (Общ.6)", "")
    .replaceAll('c.label !== "Норма"', 'c.k !== "norm"')
    .replaceAll("формула, норма и ответственный", "формула и ответственный")
    .replaceAll("Территориальный менеджер подключается, если очередь исчерпана или клиент не ответил.",
      "Территориальный менеджер подключается только к карточке «Не распределена» и назначает тренера вручную.")
    .replaceAll("управляющий клубом", "территориальный менеджер")
    .replaceAll("Управляющий клубом", "Территориальный менеджер")
    .replace(/const SNAP_DATE = [^;]+;/, 'const SNAP_DATE = ' + JSON.stringify(publishedAt) + ';');
}
