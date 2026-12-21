"use client";

import * as React from "react";
import { ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { loginAction, registerAction } from "@/app/actions/auth";
import { VortexLogo } from "@/components/brand/vortex-logo";
import { Footer } from "@/components/layout/footer";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export function LoginForm() {
  const [mode, setMode] = React.useState<"login" | "register">("login");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res =
        mode === "login"
          ? await loginAction(formData)
          : await registerAction(formData);
      if (res?.error) {
        setError(res.error);
      }
    });
  }

  function quickLogin(demoEmail: string) {
    setMode("login");
    setError(null);
    setEmail(demoEmail);
    setPassword("Vortex123!");

    const formData = new FormData();
    formData.set("email", demoEmail);
    formData.set("password", "Vortex123!");

    startTransition(async () => {
      const res = await loginAction(formData);
      if (res?.error) {
        setError(res.error);
      }
    });
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-4 py-12">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:22px_22px] opacity-45"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-sky-200/40 via-indigo-200/30 to-transparent blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <VortexLogo size="lg" showSubtitle />
          <p className="mt-3 max-w-sm text-sm text-slate-500">
            Mesa de ayuda local con SLA automático, máquina de estados estricta
            e hilo dual.
          </p>
        </div>

        <Card className="border-slate-200/90 shadow-lg shadow-slate-200/60">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg">
              {mode === "login" ? "Iniciar sesión" : "Crear cuenta de cliente"}
            </CardTitle>
            <CardDescription>
              {mode === "login"
                ? "Ingresa con tu correo o entra en 1 clic con un rol de prueba"
                : "Regístrate como Cliente para crear y seguir tus tickets"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <span>Entrar en 1 clic (Demo)</span>
                <span className="font-mono text-slate-400">Vortex123!</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => quickLogin("admin@vortexdesk.local")}
                  className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-violet-300 hover:bg-violet-50 hover:text-violet-900 disabled:opacity-50 cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4 text-violet-600" />
                  Admin
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => quickLogin("agente@vortexdesk.local")}
                  className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-sky-300 hover:bg-sky-50 hover:text-sky-900 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-sky-600" />
                  Agente
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => quickLogin("cliente@vortexdesk.local")}
                  className="flex flex-col items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  <UserCheck className="h-4 w-4 text-slate-600" />
                  Cliente
                </button>
              </div>
            </div>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="mx-3 shrink text-[11px] font-medium uppercase tracking-wider text-slate-400">
                o con credenciales
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "register" && (
                <div className="space-y-1.5">
                  <label
                    className="text-xs font-semibold text-slate-700"
                    htmlFor="name"
                  >
                    Nombre completo
                  </label>
                  <Input
                    id="name"
                    name="name"
                    placeholder="Ej. Ana García"
                    required
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  className="text-xs font-semibold text-slate-700"
                  htmlFor="email"
                >
                  Correo electrónico
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="usuario@vortexdesk.local"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label
                  className="text-xs font-semibold text-slate-700"
                  htmlFor="password"
                >
                  Contraseña
                </label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <Button type="submit" className="h-10 w-full" disabled={pending}>
                {pending
                  ? "Ingresando..."
                  : mode === "login"
                    ? "Entrar a VortexDesk"
                    : "Crear cuenta"}
              </Button>
            </form>

            <div className="text-center text-xs text-slate-500">
              {mode === "login" ? (
                <>
                  ¿No tienes cuenta?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("register");
                      setError(null);
                    }}
                    className="font-semibold text-sky-700 hover:underline cursor-pointer"
                  >
                    Regístrate como Cliente
                  </button>
                </>
              ) : (
                <>
                  ¿Ya tienes cuenta?{" "}
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError(null);
                    }}
                    className="font-semibold text-sky-700 hover:underline cursor-pointer"
                  >
                    Inicia sesión
                  </button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
      </div>
      <Footer />
    </div>
  );
}
