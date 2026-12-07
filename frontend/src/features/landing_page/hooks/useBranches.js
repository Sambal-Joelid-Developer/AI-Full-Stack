import { useState } from "react";
import { branches } from "../data/branchData";

const INITIAL_BRANCH_COUNT = 4;

export default function useBranches() {
  const [branchQuery, setBranchQuery] = useState("");
  const [showAllBranches, setShowAllBranches] = useState(false);
  const [locationMessage, setLocationMessage] = useState("");

  const query = branchQuery.trim().toLocaleLowerCase("id-ID");
  const isSearching = query.length > 0;
  const matchingBranches = branches.filter(({ name, area, address }) => (
    `${name} ${area} ${address}`.toLocaleLowerCase("id-ID").includes(query)
  ));
  const filteredBranches = showAllBranches || isSearching
    ? matchingBranches
    : matchingBranches.slice(0, INITIAL_BRANCH_COUNT);

  function toggleAllBranches() {
    setShowAllBranches((current) => !current);
  }

  function requestLocation() {
    if (!navigator.geolocation) {
      setLocationMessage("Browser ini belum mendukung akses lokasi.");
      return;
    }

    // Peta masih ilustrasi. Koordinat pengguna belum digunakan untuk mengurutkan cabang.
    setLocationMessage("Meminta izin lokasi dari perangkat...");
    navigator.geolocation.getCurrentPosition(
      () => setLocationMessage("Lokasi berhasil dibaca. Data jarak cabang akan tersedia setelah koordinat cabang ditambahkan."),
      () => setLocationMessage("Lokasi belum dapat diakses. Kamu tetap bisa mencari cabang melalui kolom pencarian."),
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  }

  return {
    branchQuery, setBranchQuery, filteredBranches, isSearching,
    showAllBranches, toggleAllBranches, locationMessage, requestLocation,
  };
}
