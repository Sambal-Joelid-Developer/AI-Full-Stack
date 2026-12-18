import { useState } from "react";
import { ArrowRightIcon } from "./LandingIcons";
import { BuddySpot, SectionHeading } from "./LandingParts";
import { faqs } from "../../../data/faqData";
import { emitBuddy } from "../../../components/mascot/buddyEvents";

export default function FaqSection() {
  const [activeFaq, setActiveFaq] = useState(0);

  return (
    <section className="faq-section section-shell" id="faq">
      <div className="content-container faq-layout">
        <div className="faq-intro">
          <SectionHeading
            eyebrow="FAQ"
            title={<>Masih ada<br />yang ditanyakan?</>}
            description="Temukan jawaban singkat seputar pemesanan, harga, dan cabang Sambal Joelid."
          />
          <div className="faq-help">
            <span>Belum menemukan jawabannya?</span>
            {/* tulisannya ikut bagian Bantuan: WhatsApp kalau nomornya sudah diisi */}
            <a href="#bantuan">
              {import.meta.env.VITE_WHATSAPP_NUMBER ? "Chat via WhatsApp" : "Lihat bantuan"} <ArrowRightIcon diagonal size={13} />
            </a>
          </div>
        </div>

        <div className="faq-list">
          <BuddySpot name="faq" />
          {faqs.map((faq, index) => {
            const isOpen = activeFaq === index;
            return (
              <article className={`faq-item${isOpen ? " is-open" : ""}`} key={faq.question}>
                <button
                  type="button"
                  className="faq-question"
                  aria-expanded={isOpen}
                  onClick={() => {
                    if (!isOpen) emitBuddy("nod");
                    setActiveFaq((current) => current === index ? null : index);
                  }}
                >
                  <span>{faq.question}</span>
                  <i aria-hidden="true">{isOpen ? "−" : "+"}</i>
                </button>
                {isOpen && <p className="faq-answer">{faq.answer}</p>}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
