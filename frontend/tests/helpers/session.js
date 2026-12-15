const encode = (value) => btoa(JSON.stringify(value)).replaceAll("=", "");

// Token tiruan dengan bentuk JWT. Server tetap yang memeriksa tanda tangannya.
export function loginAs(role, { expiresIn = 3600, ...user } = {}) {
  const exp = Math.floor(Date.now() / 1000) + expiresIn;
  localStorage.setItem("sj_token", `${encode({ alg: "HS256" })}.${encode({ role, exp })}.tanda-tangan`);
  localStorage.setItem("sj_user", JSON.stringify({ role, nama_lengkap: "Budi Santoso", ...user }));
}
