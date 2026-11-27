// Root page component: menampilkan landing page pelanggan pada route "/".
// Penambahan route halaman lain dikelola melalui src/routes/Router.jsx.
import "./App.css";
import LandingPage from "./features/landing_page/pages/LandingPage";

function App() {
  return <LandingPage />;
}

export default App;
