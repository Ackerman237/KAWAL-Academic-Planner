export interface SplashVariantProps {
  /** Dipanggil saat layar di bawah mulai tersingkap: layar itu boleh mulai animasi masuk. */
  onReveal?: () => void;
  /** Dipanggil saat splash selesai dan boleh dilepas. */
  onFinish: () => void;
}
