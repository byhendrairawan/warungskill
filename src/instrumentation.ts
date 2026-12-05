// Catat setiap error di server (halaman, API, server action) sebagai satu baris JSON di log Vercel.
// "digest" sama dengan kode yang tampil di halaman error, jadi mudah dicocokkan.
import type { Instrumentation } from "next";

export function register() {}

export const onRequestError: Instrumentation.onRequestError = (err, request, context) => {
  const e = err as Error & { digest?: string };
  console.error(
    JSON.stringify({
      tipe: "galat-server",
      digest: e.digest,
      pesan: `${e.name}: ${e.message}`.slice(0, 500),
      tumpukan: e.stack?.slice(0, 2000),
      metode: request.method,
      url: request.path.split("?")[0],
      rute: context.routePath,
      jenis: context.routeType,
      rilis: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7),
    }),
  );
};
