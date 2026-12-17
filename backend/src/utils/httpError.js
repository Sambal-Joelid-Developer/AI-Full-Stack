// Error yang pesannya boleh dibaca pengguna. Dijawab oleh penangkap error di app.js.
export const httpError = (statusCode, message, errors) => (
  Object.assign(new Error(message), { statusCode, errors })
);
