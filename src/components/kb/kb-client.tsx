"use client";

import * as React from "react";
import { BookOpen, Plus, Search, Trash2 } from "lucide-react";
import {
  createKbArticleAction,
  deleteKbArticleAction,
} from "@/app/actions/kb";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export interface KbItem {
  id: string;
  title: string;
  category: string;
  content: string;
  createdAt: string;
}

export function KbClient({
  articles,
  canEdit,
}: {
  articles: KbItem[];
  canEdit: boolean;
}) {
  const [query, setQuery] = React.useState("");
  const [category, setCategory] = React.useState("ALL");
  const [open, setOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      if (category !== "ALL" && a.category !== category) return false;
      if (q) {
        return (
          a.title.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q) ||
          a.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [articles, query, category]);

  function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const res = await createKbArticleAction(formData);
      if (res?.error) setError(res.error);
      else setOpen(false);
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      await deleteKbArticleAction(id);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Base de Conocimiento
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Guías rápidas y soluciones frecuentes antes de abrir un ticket.
          </p>
        </div>

        {canEdit && (
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            Nuevo artículo
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar soluciones, guías o palabras clave..."
            className="pl-9"
          />
        </div>
        <Select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="sm:w-52"
        >
          <option value="ALL">Todas las categorías</option>
          <option value="Soporte General">Soporte General</option>
          <option value="Infraestructura">Infraestructura</option>
          <option value="Aplicacion">Aplicación</option>
          <option value="Accesos">Accesos</option>
          <option value="Seguridad">Seguridad</option>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No se encontraron artículos con esa búsqueda.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((article) => (
            <Card key={article.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="info">{article.category}</Badge>
                  {canEdit && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleDelete(article.id)}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      title="Eliminar artículo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <CardTitle className="mt-2 flex items-start gap-2 text-base">
                  <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  <span>{article.title}</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-600">
                  {article.content}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Publicar artículo en Base de Conocimiento"
        description="Será visible para todos los clientes, agentes y administradores."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700" htmlFor="kb-title">
              Título
            </label>
            <Input
              id="kb-title"
              name="title"
              placeholder="Ej. Cómo restablecer tu token VPN"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700" htmlFor="kb-cat">
              Categoría
            </label>
            <Select id="kb-cat" name="category" defaultValue="Soporte General">
              <option value="Soporte General">Soporte General</option>
              <option value="Infraestructura">Infraestructura</option>
              <option value="Aplicacion">Aplicación</option>
              <option value="Accesos">Accesos</option>
              <option value="Seguridad">Seguridad</option>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-700" htmlFor="kb-content">
              Contenido / Pasos
            </label>
            <Textarea
              id="kb-content"
              name="content"
              placeholder="Describe los pasos de solución..."
              required
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Publicando..." : "Publicar"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
