import { getInitials } from "../../../utils/initials";
import { contactName } from "../../../utils/phone";
import { formatChatTime } from "../../../utils/reportFormatters";

const TYPE_LABELS = { image: "Gambar", audio: "Pesan suara", video: "Video", document: "Dokumen", sticker: "Stiker", location: "Lokasi" };

function preview({ direction, type, text, fromAi }) {
  const body = text || (TYPE_LABELS[type] ? `[${TYPE_LABELS[type]}]` : "[Pesan]");
  if (direction !== "keluar") return body;
  return `${fromAi ? "AI" : "Kamu"}: ${body}`;
}

export default function ConversationList({ conversations, bot, selectedId, onSelect }) {
  return (
    <ul aria-label="Daftar percakapan" className="grid content-start divide-y divide-dash-line">
      {conversations.map((conversation) => {
        const { id, unread, done, needsReply, mode, lastMessage } = conversation;
        const active = id === selectedId;
        const name = contactName(conversation);
        return (
          <li key={id}>
            <button
              type="button"
              aria-current={active ? "true" : undefined}
              onClick={() => onSelect(id)}
              className={`flex w-full items-start gap-3 px-4 py-3 text-left transition focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dash-green ${active ? "bg-pill-yellow-bg" : "hover:bg-dash-head/70"}`}
            >
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-pill-green-bg text-xs font-bold text-pill-green">
                {conversation.name ? getInitials(conversation.name) : "#"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={`truncate text-sm ${unread ? "font-bold" : "font-semibold"}`}>{name}</span>
                  <span className="shrink-0 text-[11px] text-dash-muted tabular">{formatChatTime(lastMessage.at)}</span>
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2">
                  <span className={`truncate text-[13px] ${unread ? "text-dash-ink" : "text-dash-muted"}`}>{preview(lastMessage)}</span>
                  {unread > 0 ? (
                    <span className="grid min-w-5 shrink-0 place-items-center rounded-full bg-chart-actual px-1.5 text-[11px] font-bold text-white tabular">
                      <span className="sr-only">Belum dibaca:</span>{" "}<span>{unread}</span>
                    </span>
                  ) : done ? (
                    <span className="shrink-0 text-[11px] font-medium text-pill-green">Selesai</span>
                  ) : needsReply ? (
                    <span className="shrink-0 text-[11px] font-medium text-pill-yellow">{mode === "menunggu" ? "Menunggu admin" : "Perlu dibalas"}</span>
                  ) : bot && mode === "ai" && (
                    <span className="shrink-0 text-[11px] font-medium text-pill-blue">AI aktif</span>
                  )}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
