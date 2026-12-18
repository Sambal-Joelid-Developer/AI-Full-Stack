import { createContext, useContext } from "react";

export const ToastContext = createContext(() => {});

// Memunculkan pesan singkat di pojok layar. tone: "success" atau "error".
export default function useToast() {
  return useContext(ToastContext);
}
