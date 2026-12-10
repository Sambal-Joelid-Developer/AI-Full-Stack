// Section landing memberi tahu maskot lewat event window, jadi komponen section tidak perlu
// tahu maskotnya ada di mana (atau sedang tampil atau tidak). Reaksi yang dipakai:
//   cheer = menu ditambahkan, shake = cabang tidak ketemu, nod = FAQ dibuka, wave = tombol WhatsApp

const EVENT_NAME = "joelid:buddy";

export function emitBuddy(reaction) {
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: reaction }));
}

export function onBuddy(handler) {
  const listener = (event) => handler(event.detail);
  window.addEventListener(EVENT_NAME, listener);
  return () => window.removeEventListener(EVENT_NAME, listener);
}
