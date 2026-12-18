// Dua pita spanduk yang menyilang di bawah hero, gayanya meniru spanduk warung tenda pecel lele.
// Pita kuning: lauk utama + mie beserta harganya, langsung dari menu. Pita merah: slogan dari mural cabang.
// Isinya diulang biar jalannya nyambung terus, jadi seluruh band disembunyikan dari pembaca layar
// (menu & harga yang sama sudah ada di section Menu).

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const SLOGAN = "Pedesnya kelewatan dan bikin nagih!";
const FALLBACK = "Sambal khas Joelid";

function spandukItems(menuItems) {
  const lauk = menuItems.filter((item) => item.category === "Lauk").slice(0, 4);
  const mie = menuItems.filter((item) => item.category === "Mie");
  return [...lauk, ...mie].map((item) => ({ id: item.id, name: item.name, price: rupiah.format(Number(item.price)) }));
}

// Satu putaran isi pita. Dirender dua kali; animasinya geser -50% supaya sambungannya tidak kelihatan.
function StripRun({ children }) {
  return (
    <>
      <span className="spanduk-run">{children}</span>
      <span className="spanduk-run">{children}</span>
    </>
  );
}

export default function SpandukBand({ menuItems = [] }) {
  const items = spandukItems(menuItems);
  // Diulang dua kali di dalam satu putaran supaya pita tetap penuh di layar lebar
  const menuRun = items.length > 0
    ? [0, 1].flatMap((round) => items.map((item) => (
      <span className="spanduk-item" key={`${round}-${item.id}`}>
        {item.name} <b>{item.price}</b>
      </span>
    )))
    : [0, 1, 2, 3].map((round) => <span className="spanduk-item" key={round}>{FALLBACK}</span>);

  return (
    <div className="spanduk-band" aria-hidden="true">
      <div className="spanduk-strip spanduk-strip--slogan">
        <div className="spanduk-track">
          <StripRun>
            {[0, 1, 2, 3].map((round) => <span className="spanduk-item" key={round}>{SLOGAN}</span>)}
          </StripRun>
        </div>
      </div>
      <div className="spanduk-strip spanduk-strip--menu">
        <div className="spanduk-track">
          <StripRun>{menuRun}</StripRun>
        </div>
      </div>
    </div>
  );
}
