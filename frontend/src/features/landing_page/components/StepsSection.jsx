import { useRef } from "react";
import { SectionHeading } from "./LandingParts";
import { visitSteps } from "../../../data/visitSteps";
import useInViewOnce from "../../../hooks/useInViewOnce";

// Tiga langkah dari lihat menu sampai makan di cabang. Lingkaran nomor dan garis penghubungnya
// terisi berurutan sekali saat section ini masuk layar (cuma transisi CSS, ringan untuk HP).
export default function StepsSection() {
  const listRef = useRef(null);
  const shown = useInViewOnce(listRef);

  return (
    <section className="steps-section section-shell" id="cara">
      <div className="content-container">
        <SectionHeading
          className="steps-heading"
          eyebrow="Cara menikmati"
          title="Dari layar sampai ke meja makan"
        />
        <ol
          ref={listRef}
          className={`visit-steps${shown ? " is-shown" : ""}`}
          aria-label="Langkah ke cabang Sambal Joelid"
        >
          {visitSteps.map((step, index) => (
            <li className="visit-step" key={step.title} style={{ "--step": index }}>
              <span className="visit-step-number" aria-hidden="true">{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
              {step.link && <a className="text-link" href={step.link.href}>{step.link.label}</a>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
