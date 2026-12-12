import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ClipboardList, BarChart3, Sparkles, AlertCircle } from 'lucide-react';
import { loginUser } from '../../../services/api.service.js';
import AuthMascot from '../../../components/mascot/AuthMascot';

export default function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', remember_me: false });
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    // Validasi sisi klien agar input kosong langsung ditolak
    if (!form.email.trim() || !form.password) {
      setErrorMsg('Email dan kata sandi tidak boleh kosong.');
      return;
    }

    try {
      setLoading(true);
      const res = await loginUser(form);
      const { access_token, role, id_store, nama_lengkap, redirect_url } = res.data;

      localStorage.setItem('sj_token', access_token);
      localStorage.setItem('sj_user', JSON.stringify({ role, id_store, nama_lengkap }));

      navigate(redirect_url);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-grey-nasi font-sans">
      {/* Panel Branding & Informasi Peran (Footer di Mobile, Panel Kiri di Desktop) */}
      <div className="order-2 lg:order-1 relative overflow-hidden bg-green-joelid text-white p-8 lg:p-14 flex flex-col justify-between border-t-4 lg:border-t-0 lg:border-r-4 border-yellow-joelid">
        {/* Dekorasi lingkaran halus seperti referensi */}
        <div className="pointer-events-none absolute -top-16 -right-16 w-72 h-72 rounded-full border-[28px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full border-[32px] border-white/5" />

        <div className="relative z-10 flex items-center gap-3">
          <img
            src="/logo_main.png"
            alt="Logo Sambal Joelid"
            className="w-12 h-12 rounded-full bg-yellow-joelid p-1 object-contain shadow-md"
          />
          <div>
            <span className="font-heading font-extrabold text-xl tracking-tight text-yellow-joelid block">
              Sambal Joelid
            </span>
            <span className="text-xs text-white/80">Sistem Operasional & Pemesanan Terpusat</span>
          </div>
        </div>

        <div className="relative z-10 my-8 lg:my-10 space-y-5 lg:space-y-6">
          <div className="flex items-start gap-4">
            <span className="w-10 h-10 rounded-full bg-yellow-joelid text-arang flex items-center justify-center shrink-0 shadow">
              <ClipboardList className="w-5 h-5" />
            </span>
            <p className="text-sm leading-relaxed text-white/95 pt-1.5">
              <strong className="text-yellow-joelid">PIC Cabang:</strong> Isi Buka Toko, Kiriman, dan Closing harian secara digital.
            </p>
          </div>

          <div className="flex items-start gap-4">
            <span className="w-10 h-10 rounded-full bg-yellow-joelid text-arang flex items-center justify-center shrink-0 shadow">
              <BarChart3 className="w-5 h-5" />
            </span>
            <p className="text-sm leading-relaxed text-white/95 pt-1.5">
              <strong className="text-yellow-joelid">Admin Pusat:</strong> Pantau seluruh 6 cabang, lihat rekap, dan ekspor laporan ke Excel.
            </p>
          </div>

          <div className="flex items-start gap-4">
            <span className="w-10 h-10 rounded-full bg-yellow-joelid text-arang flex items-center justify-center shrink-0 shadow">
              <Sparkles className="w-5 h-5" />
            </span>
            <p className="text-sm leading-relaxed text-white/95 pt-1.5">
              <strong className="text-yellow-joelid">AI Assistant:</strong> Ringkasan laporan otomatis & prediksi kebutuhan stok berbasis data.
            </p>
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/85">
          Ingin melihat daftar menu terlebih dahulu?{' '}
          <Link to="/" className="text-yellow-joelid font-semibold underline hover:text-white">
            Ke halaman utama
          </Link>
        </p>
      </div>

      {/* Panel Kartu Form Login (Tampil Pertama di Mobile, Panel Kanan di Desktop) */}
      <div className="order-1 lg:order-2 flex items-center justify-center px-6 pb-10 pt-24 lg:p-12">
        <div className="relative w-full max-w-md">
          <AuthMascot error={errorMsg || null} busy={loading} />
          <div className="w-full bg-green-joelid text-white rounded-2xl p-8 shadow-xl border-b-4 border-yellow-joelid relative overflow-hidden">
            <div className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full border-[18px] border-white/5" />

            <div className="relative z-10">
              <h1 className="font-heading text-2xl font-bold text-white">Masuk ke Akun</h1>
              <p className="text-xs text-white/85 mt-1">
                Halaman Customer, PIC Cabang, atau Admin Pusat otomatis diarahkan sesuai peran akun.
              </p>

              {/* Alert Error jika data kosong / salah */}
              {errorMsg && (
                <div
                  role="alert"
                  className="mt-4 flex items-center gap-2.5 rounded-lg bg-red-50 border border-red-300 px-3.5 py-2.5 text-xs font-medium text-red-cabai"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-white mb-1.5">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    placeholder="nama@email.com"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-lg bg-white text-arang px-3.5 py-2.5 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-joelid"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-xs font-semibold text-white mb-1.5">
                    Kata sandi
                  </label>
                  <div className="relative" data-secret-field>
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Minimal 8 karakter"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="w-full rounded-lg bg-white text-arang px-3.5 py-2.5 pr-16 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-joelid"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-green-joelid hover:underline flex items-center gap-1"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {showPassword ? 'Tutup' : 'Lihat'}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-white/95 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.remember_me}
                    onChange={(e) => setForm({ ...form, remember_me: e.target.checked })}
                    className="w-4 h-4 accent-yellow-joelid rounded"
                  />
                  Ingat saya di perangkat ini
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-lg bg-red-cabai hover:bg-red-700 disabled:opacity-60 text-white font-heading font-bold text-sm py-3 shadow-md transition cursor-pointer"
                >
                  {loading ? 'Memverifikasi...' : 'Masuk'}
                </button>
              </form>

              <div className="mt-6 pt-4 border-t border-white/15 text-center space-y-1.5 text-xs">
                <p className="text-white/90">
                  Belum punya akun?{' '}
                  <Link to="/register" className="text-yellow-joelid font-bold underline hover:text-white">
                    Daftar sekarang
                  </Link>
                </p>
                <p className="text-white/75">Kesulitan masuk? Hubungi Admin Pusat.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}