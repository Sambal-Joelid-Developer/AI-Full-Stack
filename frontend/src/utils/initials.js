// "Sari Wulandari" menjadi "SW", untuk avatar bulat.
export function getInitials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toLocaleUpperCase("id-ID");
}
