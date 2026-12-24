const assetPath = "/assets/trainers.enc";
const text = new TextEncoder();
const associatedData = text.encode("xfit-baza.ru/trainer-directory/v1");

export async function deriveTrainerKey(siteKey) {
  const parent = await crypto.subtle.importKey("raw", text.encode(siteKey), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: text.encode("xfit-baza.ru"), info: associatedData },
    parent, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
  );
}

export async function loadTrainerDirectory(key) {
  const response = await fetch(assetPath, { cache: "no-cache" });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Справочник тренеров недоступен.");
  const envelope = new Uint8Array(await response.arrayBuffer());
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: envelope.slice(0, 12), additionalData: associatedData },
    key, envelope.slice(12)
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

export function prepareTrainerDirectory(key) {
  if (!new URL(location.href).searchParams.has("prepare-trainers")) return;
  const panel = document.createElement("section");
  panel.className = "section";
  const label = document.createElement("label");
  label.textContent = "Подготовить зашифрованный справочник тренеров ";
  const file = document.createElement("input");
  file.type = "file";
  file.accept = ".json,application/json";
  label.append(file);
  const status = document.createElement("div");
  status.setAttribute("role", "status");
  const paste = document.createElement("textarea");
  paste.rows = 2;
  paste.placeholder = "Вставьте локальный JSON для шифрования";
  paste.setAttribute("aria-label", paste.placeholder);
  const seal = document.createElement("button");
  seal.type = "button";
  seal.className = "btn";
  seal.textContent = "Зашифровать вставленные данные";
  panel.append(label, paste, seal, status);
  const view = document.getElementById("view");
  if (!view) return;
  view.before(panel);
  async function encryptJson(json) {
    try {
      const data = JSON.parse(json);
      if (!Array.isArray(data.audit) || !Array.isArray(data.roster?.records)) {
        throw new Error("Некорректный формат справочника.");
      }
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const encrypted = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData: associatedData },
        key, text.encode(JSON.stringify(data))
      );
      const link = document.createElement("a");
      const url = URL.createObjectURL(new Blob([iv, encrypted], { type: "application/octet-stream" }));
      link.href = url;
      link.download = "trainers.enc";
      panel.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      status.textContent = `Справочник зашифрован. Записей реестра — ${data.roster.records.length}.`;
    } catch (error) {
      status.textContent = error.message || "Не удалось подготовить справочник.";
    }
  }
  file.addEventListener("change", async () => {
    const source = file.files[0];
    if (source) await encryptJson(await source.text());
    file.value = "";
  });
  seal.addEventListener("click", async () => {
    const json = paste.value;
    paste.value = "";
    if (json) await encryptJson(json);
  });
}
