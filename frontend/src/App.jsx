// Root page component: menampilkan landing page pelanggan pada route "/".
// Penambahan route halaman lain dikelola melalui src/routes/Router.jsx.

import "./App.css";
import { RouterProvider } from "react-router-dom";
import router from "./routes/Router";
import IntroSplash from "./components/mascot/IntroSplash";

function App() {
  return (
    <>
      <RouterProvider router={router} />
      {/* Animasi pembuka di luar router supaya tampil di halaman mana pun yang pertama dibuka */}
      <IntroSplash />
    </>
  );
}

export default App;