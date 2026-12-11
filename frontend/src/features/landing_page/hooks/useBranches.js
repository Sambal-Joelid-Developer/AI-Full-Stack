import { useEffect, useState } from "react";
import { fetchStores } from "../../../services/api.service";

export default function useBranches() {
  const [branches, setBranches] = useState([]);
  const [status, setStatus] = useState("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    fetchStores({ signal: controller.signal })
      .then((stores) => {
        if (controller.signal.aborted) return;
        setBranches(stores);
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("error");
      });

    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setStatus("loading");
    setAttempt((previous) => previous + 1);
  }

  return { branches, status, retry };
}
