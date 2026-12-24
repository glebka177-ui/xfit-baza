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
