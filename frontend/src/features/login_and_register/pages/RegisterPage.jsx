import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { fetchStores, registerUser } from '../../../services/api.service.js';
import AuthMascot from '../../../components/mascot/AuthMascot';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [stores, setStores] = useState([]);
  const [storeStatus, setStoreStatus] = useState('loading');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [successMsg, setSuccessMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [form, setForm] = useState({
    role: 'pic_cabang',
    nama_lengkap: '',
    email: '',
    no_whatsapp: '',
    id_store: '',
    password: '',
    confirm_password: '',
  });

  useEffect(() => {
    const controller = new AbortController();
    fetchStores({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setStores(data);
        setStoreStatus('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStoreStatus('error');
      });
    return () => controller.abort();
  }, []);

  // Hitung kekuatan kata sandi (4 bar seperti mockup)
  const getPasswordStrength = (pwd) => {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
  };
  const strength = getPasswordStrength(form.password);

  const validateClient = () => {
    const errs = {};
    if (!form.nama_lengkap.trim()) errs.nama_lengkap = 'Nama lengkap wajib diisi.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = 'Masukkan alamat email yang valid.';
    }
    if (!/^08[0-9]{8,12}$/.test(form.no_whatsapp.trim())) {
      errs.no_whatsapp = 'Nomor WhatsApp harus diawali 08 (10-14 digit).';
    }
    if (form.role === 'pic_cabang' && !form.id_store) {
      errs.id_store = 'Pilih cabang yang kamu pegang.';
    }
    if (form.password.length < 8) {
      errs.password = 'Kata sandi minimal 8 karakter.';
    }
    if (form.confirm_password !== form.password) {
      errs.confirm_password = 'Belum sama dengan kata sandi di sebelah.';
    }
    if (!agreed) {
      errs.agreed = 'Centang persetujuan terlebih dahulu.';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccessMsg('');

    if (!validateClient()) return;

    try {
      setLoading(true);
      const res = await registerUser(form);
      setSuccessMsg(res.message);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setServerError(err.message);
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-grey-nasi font-sans">
      {/* Panel Kiri */}
      <div className="order-2 lg:order-1 relative overflow-hidden bg-green-joelid text-white p-8 lg:p-14 flex flex-col justify-between border-t-4 lg:border-t-0 lg:border-r-4 border-yellow-joelid">
        <div className="pointer-events-none absolute -top-16 -right-16 w-72 h-72 rounded-full border-[28px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full border-[32px] border-white/5" />

        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/logo_main.png"
            alt="Logo Sambal Joelid"
            className="w-12 h-12 rounded-full bg-yellow-joelid p-1 object-contain shadow-md"
          />
          <span className="font-heading font-extrabold text-xl text-yellow-joelid">
            Sambal Joelid
          </span>
        </div>

        <div className="relative z-10 my-10 space-y-5">
          {[
            'Customer, PIC Cabang, atau Admin Pusat terdaftar sesuai hak akses.',
            'Data stok, keuangan, dan pesanan setiap cabang tersimpan aman.',
            'PIC mengisi laporan cabang, Admin memantau seluruh cabang.',
          ].map((text, idx) => (
            <div key={idx} className="flex items-center gap-4">
              <span className="w-8 h-8 rounded-full bg-yellow-joelid text-arang font-heading font-bold text-xs flex items-center justify-center shrink-0">
                {idx + 1}
              </span>
              <p className="text-sm text-white/95">{text}</p>
            </div>
          ))}
        </div>

        <p className="relative z-10 text-xs text-white/80">
          Sistem Manajemen Operasional & Pemesanan Sambal Joelid
        </p>
      </div>

      {/* Panel Kanan: Form Daftar Akun */}
      <div className="order-1 lg:order-2 flex items-center justify-center px-6 pb-10 pt-24 lg:p-10">        <div className="relative w-full max-w-lg">
          <AuthMascot
            error={serverError || (Object.keys(fieldErrors).length > 0 ? fieldErrors : null)}
            busy={loading}
            success={Boolean(successMsg)}
            spice={strength / 4}
          />
          <div className="w-full bg-green-joelid text-white rounded-2xl p-7 lg:p-8 shadow-xl border-b-4 border-yellow-joelid">
            <h1 className="font-heading text-2xl font-bold text-white">Daftar Akun</h1>
            <p className="text-xs text-white/85 mt-1">
              Pilih peran akun Anda untuk mengakses dashboard operasional atau pemesanan.
            </p>

            {serverError && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 border border-red-300 px-3.5 py-2.5 text-xs font-medium text-red-cabai">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            {successMsg && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-yellow-joelid text-arang px-3.5 py-2.5 text-xs font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
              {/* Pilihan Role */}
              <div>
                <span className="block text-xs font-semibold text-white mb-2">Kamu daftar sebagai</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    { id: 'customer', title: 'Customer', desc: 'Pesan menu & transaksi' },
                    { id: 'pic_cabang', title: 'PIC Cabang', desc: 'Isi laporan harian cabang' },
                    { id: 'admin_pusat', title: 'Admin Pusat', desc: 'Memantau semua cabang' },
                  ].map((item) => {
                    const active = form.role === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setForm({ ...form, role: item.id, id_store: '' })}
                        className={`text-left rounded-lg p-3 border-2 transition cursor-pointer ${
                          active
                            ? 'bg-white text-arang border-yellow-joelid shadow'
                            : 'bg-white/90 text-arang/80 border-transparent hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                              active ? 'border-green-joelid' : 'border-gray-400'
                            }`}
                          >
                            {active && <span className="w-2 h-2 rounded-full bg-green-joelid" />}
                          </span>
                          <span className="font-heading font-bold text-xs">{item.title}</span>
                        </div>
                        <p className="text-[11px] text-gray-600 mt-1 leading-snug">{item.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nama Lengkap */}
              <div>
                <label className="block text-xs font-semibold text-white mb-1">Nama lengkap</label>
                <input
                  type="text"
                  placeholder="Masukkan nama lengkap"
                  value={form.nama_lengkap}
                  onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
                  className="w-full rounded-lg bg-white text-arang px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-joelid"
                />
                {fieldErrors.nama_lengkap && (
                  <p className="mt-1 text-[11px] font-medium text-yellow-joelid">{fieldErrors.nama_lengkap}</p>
                )}
              </div>

              {/* Email & Nomor WhatsApp */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Email</label>
                  <input
                    type="email"
                    placeholder="nama@email.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-lg bg-white text-arang px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-joelid"
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-[11px] font-medium text-yellow-joelid">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Nomor WhatsApp</label>
                  <input
                    type="tel"
                    placeholder="08xxxxxxxxxx"
                    value={form.no_whatsapp}
                    onChange={(e) => setForm({ ...form, no_whatsapp: e.target.value })}
                    className="w-full rounded-lg bg-white text-arang px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-joelid"
                  />
                  {fieldErrors.no_whatsapp && (
                    <p className="mt-1 text-[11px] font-medium text-yellow-joelid">{fieldErrors.no_whatsapp}</p>
                  )}
                </div>
              </div>

              {/* Dropdown Cabang (Hanya muncul jika role === pic_cabang) */}
              {form.role === 'pic_cabang' && (
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">
                    Cabang yang kamu pegang
                  </label>
                  <select
                    value={form.id_store}
                    disabled={stores.length === 0}
                    onChange={(e) => setForm({ ...form, id_store: e.target.value })}
                    className="w-full rounded-lg bg-white text-arang px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-joelid"
                  >
                    <option value="">
                      {storeStatus === 'loading' && 'Memuat daftar cabang…'}
                      {storeStatus === 'error' && 'Daftar cabang gagal dimuat'}
                      {storeStatus === 'ready' && (stores.length ? 'Pilih cabang' : 'Belum ada cabang tersedia')}
                    </option>
                    {stores.map((s) => (
                      <option key={s.id_store} value={s.id_store}>
                        {s.nama_cabang}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-white/80 mt-1">
                    Kamu hanya bisa melihat dan mengisi laporan cabang ini.
                  </p>
                  {fieldErrors.id_store && (
                    <p className="mt-1 text-[11px] font-medium text-yellow-joelid">{fieldErrors.id_store}</p>
                  )}
                </div>
              )}

              {/* Kata Sandi & Ulangi Kata Sandi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Kata sandi</label>
                  <div className="relative" data-secret-field>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Minimal 8 karakter"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full rounded-lg bg-white text-arang pl-3.5 pr-10 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-joelid"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-arang cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.password && (
                    <p className="mt-1 text-[11px] font-medium text-yellow-joelid">{fieldErrors.password}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1">Ulangi kata sandi</label>
                  <div className="relative" data-secret-field>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Ulangi kata sandi"
                      value={form.confirm_password}
                      onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
                      className={`w-full rounded-lg bg-white text-arang pl-3.5 pr-10 py-2 text-sm focus:outline-none focus:ring-2 ${
                        fieldErrors.confirm_password ? 'ring-2 ring-red-cabai' : 'focus:ring-yellow-joelid'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Lihat konfirmasi kata sandi'}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-arang cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {fieldErrors.confirm_password && (
                    <p className="mt-1 text-[11px] font-semibold bg-red-50 text-red-cabai px-2 py-0.5 rounded">
                      {fieldErrors.confirm_password}
                    </p>
                  )}
                </div>
              </div>

              {/* Indikator Kekuatan Password */}
              <div className="grid grid-cols-4 gap-1.5 pt-1">
                {[1, 2, 3, 4].map((level) => (
                  <div
                    key={level}
                    className={`h-1.5 rounded-full transition-colors ${
                      strength >= level
                        ? strength <= 2
                          ? 'bg-red-cabai'
                          : 'bg-yellow-joelid'
                        : 'bg-white/25'
                    }`}
                  />
                ))}
              </div>

              {/* Checkbox Persetujuan */}
              <div>
                <label className="flex items-start gap-2.5 text-xs text-white/95 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-yellow-joelid rounded"
                  />
                  <span>
                    Saya paham data yang saya isi dipakai untuk sistem operasional dan transaksi Sambal Joelid.
                  </span>
                </label>
                {fieldErrors.agreed && (
                  <p className="mt-1 text-[11px] font-medium text-yellow-joelid">{fieldErrors.agreed}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-red-cabai hover:bg-red-700 disabled:opacity-60 text-white font-heading font-bold text-sm py-3 shadow-md transition cursor-pointer"
              >
                {loading ? 'Mendaftarkan...' : 'Daftar'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-white/90">
              Sudah punya akun?{' '}
              <Link to="/login" className="text-yellow-joelid font-bold underline hover:text-white">
                Masuk di sini
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
