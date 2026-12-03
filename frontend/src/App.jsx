// Root page component: menampilkan landing page pelanggan pada route "/".
// Penambahan route halaman lain dikelola melalui src/routes/Router.jsx.

import "./App.css";
import { RouterProvider } from "react-router-dom";
import router from "./routes/Router";

function App() {
  return <RouterProvider router={router} />;
}

export default App;