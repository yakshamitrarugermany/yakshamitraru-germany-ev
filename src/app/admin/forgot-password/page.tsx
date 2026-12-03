import { AdminForgotPasswordForm } from "@/components/admin/AdminForgotPasswordForm";
import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Forgot Password",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function AdminForgotPasswordPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center bg-background px-4 py-12 [&_input::placeholder]:text-muted-foreground/70 [&_textarea::placeholder]:text-muted-foreground/70">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 sm:p-10 shadow-sm">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="relative h-12 w-12 overflow-hidden rounded-full bg-forest mb-4">
            <Image
              src="/images/logos/Yakshamitraru_e.V_Logo_Circle.png"
              alt="Yakshamitraru Germany e.V."
              fill
              className="object-cover"
            />
          </div>
          <p className="eyebrow text-ink-soft">Yakshamitraru Germany e.V.</p>
          <h1 className="mt-1.5 font-serif text-3xl text-forest-deep">
            Forgot Password
          </h1>
        </div>

        <AdminForgotPasswordForm />
      </div>
    </main>
  );
}
