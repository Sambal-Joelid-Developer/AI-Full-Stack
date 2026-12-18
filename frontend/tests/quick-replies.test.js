import { expect, test } from "vitest";
import { QUICK_REPLIES } from "../src/data/quickReplies";

// Domain situs bisa berganti (domain sendiri atau vercel.app), jadi balasan cepat tidak boleh menyebut domain yang sudah mati.
test("balasan cepat GoFood menyebut alamat situs yang sedang dipakai", () => {
  const gofood = QUICK_REPLIES.find((reply) => reply.includes("GoFood"));
  expect(gofood).toContain(window.location.host);
  expect(gofood).not.toContain("web.id");
});
