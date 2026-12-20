import { useEffect, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { ChevronLeft, MessageCircle, MessageSquarePlus, WifiOff } from "lucide-react";
import Button from "../../../components/dashboard/Button";
import { DataState, EmptyState, LoadingState } from "../../../components/dashboard/Feedback";
import PageHeader from "../../../components/dashboard/PageHeader";
import SearchInput from "../../../components/dashboard/SearchInput";
import StatusPill from "../../../components/dashboard/StatusPill";
import Tabs from "../../../components/dashboard/Tabs";
import useApi from "../../../hooks/useApi";
import useToast from "../../../hooks/useToast";
import {
  getMessages, markConversationRead, sendMessage, simulateIncoming, updateConversation,
} from "../../../services/adminApi";
import { contactName, formatPhone } from "../../../utils/phone";
import ChatThread from "../components/ChatThread";
import ConversationList from "../components/ConversationList";
import CustomerPanel from "../components/CustomerPanel";
import ReplyBox from "../components/ReplyBox";
import SimulationModal from "../components/SimulationModal";
import WhatsappPanel from "../components/WhatsappPanel";

const REFRESH = 3000;
const FILTERS = {
  all: () => true,
  needsReply: ({ needsReply }) => needsReply,
  done: ({ done }) => done,
};

export default function AdminInboxPage() {
  const { inbox } = useOutletContext();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [simulating, setSimulating] = useState(false);
  const selectedId = params.get("chat");

  const conversations = inbox.data?.conversations ?? [];
  const selected = conversations.find(({ id }) => id === selectedId);
  const messages = useApi(({ signal }) => getMessages({ signal, id: selectedId }), {
    key: selectedId ?? "", interval: REFRESH, enabled: Boolean(selected),
  });
  const updateInbox = inbox.update;
  const unread = selected?.unread ?? 0;

  // Begitu percakapan dibuka (atau ada pesan baru saat sedang dibuka), tandai sudah dibaca.
  useEffect(() => {
    if (!selectedId || !unread) return;
    markConversationRead(selectedId)
      .then(() => updateInbox((data) => ({
        ...data, conversations: data.conversations.map((item) => (item.id === selectedId ? { ...item, unread: 0 } : item)),
      })))
      .catch(() => {});
  }, [selectedId, unread, updateInbox]);

  const query = search.trim().toLocaleLowerCase("id-ID");
  const counts = Object.fromEntries(Object.entries(FILTERS).map(([id, test]) => [id, conversations.filter(test).length]));
  const visible = conversations.filter((item) => FILTERS[filter](item) && (
    !query || [item.name, item.phone, formatPhone(item.phone)].some((value) => value?.toLocaleLowerCase("id-ID").includes(query))
  ));

  const select = (id) => setParams(id ? { chat: id } : {});
  const replaceConversation = (updated) => updateInbox((data) => ({
    ...data,
    conversations: data.conversations.some(({ id }) => id === updated.id)
      ? data.conversations.map((item) => (item.id === updated.id ? updated : item))
      : [updated, ...data.conversations],
  }));

  async function reply(text) {
    const message = await sendMessage(selectedId, text);
    messages.update((list) => [...list, message]);
    inbox.reload();
    if (message.status === "failed") toast(message.failReason || "Pesan gagal terkirim.", "error");
  }

  async function toggleDone() {
    try {
      replaceConversation(await updateConversation(selectedId, { selesai: !selected.done }));
    } catch (error) {
      toast(error.message, "error");
    }
  }

  async function changeMode(mode) {
    try {
      replaceConversation(await updateConversation(selectedId, { mode }));
    } catch (error) {
      toast(error.message, "error");
    }
  }

  async function saveNote(catatan) {
    try {
      replaceConversation(await updateConversation(selectedId, { catatan }));
      toast("Catatan disimpan.");
    } catch (error) {
      toast(error.message, "error");
    }
  }

  async function simulate(values) {
    const conversation = await simulateIncoming(values);
    replaceConversation(conversation);
    setSimulating(false);
    setFilter("all");
    select(conversation.id);
  }

  const connected = inbox.data?.connected;
  const problem = connected ? inbox.data.problem : null;

  if (inbox.data?.panelUrl) return <WhatsappPanel url={inbox.data.panelUrl} />;

  return (
    <>
      <PageHeader
        compact
        title="WhatsApp"
        description="Baca dan balas pesan pelanggan dari sini. Pesan baru muncul sendiri tiap beberapa detik."
        actions={inbox.data && (
          <>
            {connected && (problem ? <StatusPill tone="red">Terputus</StatusPill> : <StatusPill tone="green">Tersambung</StatusPill>)}
            {!connected && <StatusPill tone="yellow">Mode simulasi</StatusPill>}
            {!connected && <Button variant="accent" icon={MessageSquarePlus} onClick={() => setSimulating(true)}>Simulasikan pesan masuk</Button>}
          </>
        )}
      />

      {inbox.data && !connected && (
        <p className="mb-4 flex gap-2.5 rounded-2xl border border-pill-yellow/20 bg-pill-yellow-bg px-4 py-3 text-sm text-pill-yellow">
          <WifiOff aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>Nomor WhatsApp bisnis belum tersambung ke server. Sementara ini inbox memakai pesan simulasi, yang tidak dikirim ke WhatsApp sungguhan.</span>
        </p>
      )}
      {problem && (
        <p role="status" className="mb-4 flex gap-2.5 rounded-2xl border border-pill-red/20 bg-pill-red-bg px-4 py-3 text-sm text-pill-red">
          <WifiOff aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{problem} Pesan baru tidak masuk dan balasan tidak terkirim sampai ini beres.</span>
        </p>
      )}
      {inbox.staleError && <p role="status" className="mb-4 text-sm text-dash-danger">Koneksi terputus. Mencoba lagi…</p>}

      <DataState loading={inbox.loading} error={inbox.error} onRetry={inbox.reload}>
        <div className="grid overflow-hidden rounded-2xl border border-dash-line bg-white shadow-ledge lg:h-[max(34rem,calc(100dvh-17rem))] lg:grid-cols-[21.5rem_1fr] xl:grid-cols-[21.5rem_1fr_16rem]">
          <section aria-label="Percakapan" className={`min-h-0 flex-col border-dash-line lg:flex lg:border-r ${selected ? "hidden" : "flex"}`}>
            <div className="grid gap-3 border-b border-dash-line p-3">
              <SearchInput label="Cari nama atau nomor" value={search} onChange={(event) => setSearch(event.target.value)} />
              <Tabs
                label="Saring percakapan"
                compact
                value={filter}
                onChange={setFilter}
                tabs={[
                  { id: "all", label: "Semua", count: counts.all },
                  { id: "needsReply", label: "Perlu dibalas", count: counts.needsReply },
                  { id: "done", label: "Selesai", count: counts.done },
                ]}
              />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              {visible.length
                ? <ConversationList conversations={visible} bot={inbox.data?.bot} selectedId={selectedId} onSelect={select} />
                : (
                  <EmptyState icon={MessageCircle} title={conversations.length ? "Tidak ada yang cocok" : "Belum ada pesan masuk"}>
                    {conversations.length ? "Coba saringan lain." : "Pesan pelanggan ke nomor WhatsApp bisnis akan muncul di sini."}
                  </EmptyState>
                )}
            </div>
          </section>

          {selected ? (
            <>
              <section aria-label="Isi percakapan" className="flex min-h-[70dvh] flex-col lg:min-h-0">
                <header className="flex items-center gap-3 border-b border-dash-line px-4 py-3">
                  <button type="button" onClick={() => select(null)} aria-label="Kembali ke daftar percakapan" className="-ml-2 rounded-lg p-1.5 hover:bg-dash-head lg:hidden">
                    <ChevronLeft aria-hidden="true" className="size-5" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-sm font-semibold">{contactName(selected)}</h2>
                    <p className="text-xs text-dash-muted tabular">{formatPhone(selected.phone)}</p>
                  </div>
                  <Button size="sm" variant={selected.done ? "outline" : "green"} onClick={toggleDone}>
                    {selected.done ? "Buka lagi" : "Tandai selesai"}
                  </Button>
                </header>
                {messages.data
                  ? <ChatThread name={contactName(selected)} messages={messages.data} />
                  : <div className="flex-1"><DataState loading={messages.loading} error={messages.error} onRetry={messages.reload} /></div>}
                <ReplyBox key={selected.id} conversation={selected} onSend={reply} />
              </section>
              <div className="border-t border-dash-line lg:col-start-2 lg:overflow-y-auto xl:col-start-auto xl:border-t-0 xl:border-l">
                <CustomerPanel key={selected.id} conversation={selected} bot={inbox.data?.bot} onChangeMode={changeMode} onSaveNote={saveNote} />
              </div>
            </>
          ) : (
            <div className="hidden items-center justify-center lg:flex xl:col-span-2">
              {selectedId && inbox.loading ? <LoadingState /> : (
                <EmptyState icon={MessageCircle} title="Pilih percakapan">Pilih chat di sebelah kiri untuk membaca dan membalas.</EmptyState>
              )}
            </div>
          )}
        </div>
      </DataState>

      {simulating && <SimulationModal onSend={simulate} onClose={() => setSimulating(false)} />}
    </>
  );
}
