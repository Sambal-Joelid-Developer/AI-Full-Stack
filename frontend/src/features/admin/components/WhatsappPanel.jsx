// Panel chat dari server lain, dipakai kalau WHATSAPP_PANEL_URL di backend diisi.
// Panelnya cuma mau tampil di website yang sudah online, jadi di localhost tetap memakai inbox biasa.
// Judul dan jarak tepinya sudah ada di dalam panel, jadi bingkainya memenuhi area isi halaman.
export default function WhatsappPanel({ url }) {
  return (
    <div className="-mx-3.5 -mt-5 -mb-10 h-[calc(100dvh-4.3125rem)] sm:-mx-6 lg:mx-[calc(-1*clamp(18px,3vw,44px))] lg:-mt-7 lg:-mb-15 lg:h-dvh">
      <iframe
        src={url}
        title="Panel WhatsApp pelanggan"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"
        allow="clipboard-write"
        className="block size-full border-0"
      />
    </div>
  );
}
