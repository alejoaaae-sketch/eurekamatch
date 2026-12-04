import { useNavigate } from 'react-router-dom';
import { ArrowRightLeft, Clock, Heart, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Pick } from '@/hooks/usePicks';
import { ACTIVE_SELECTION_LIMIT, daysRemaining, EXTRA_SELECTION_COST, FREE_SELECTION_LIMIT } from '@/lib/selection-rules';
import { useState } from 'react';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';

export default function SelectionList({ picks, onDelete }: { picks: Pick[]; onDelete: (id: string) => Promise<void> }) {
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState<Pick | null>(null);
  const [busy, setBusy] = useState(false);

  const renderPick = (pick: Pick) => (
    <article key={pick.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground">{pick.picked_name.charAt(0).toUpperCase()}</div>
      <div className="min-w-0 flex-1">
        <Button variant="link" className="h-auto max-w-full justify-start p-0 text-foreground" onClick={() => navigate(`/pick/${pick.id}`)}><span className="truncate">{pick.picked_name}</span></Button>
        <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground"><Clock className="h-3 w-3" />{pick.selection_kind === 'extra' ? 'Hueco extra · ' : ''}{daysRemaining(pick.expires_at ?? '')} días restantes</p>
      </div>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="icon" aria-label={`Cambiar ${pick.picked_name}`} title="Cambiar elección · 1 crédito" onClick={() => navigate(`/add?replace=${pick.id}`)}><ArrowRightLeft className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" aria-label={`Eliminar ${pick.picked_name}`} title="Eliminar gratis" onClick={() => setDeleting(pick)}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
      </div>
    </article>
  );

  const addLabel = picks.length < FREE_SELECTION_LIMIT
    ? (picks.length === 0 ? 'Añadir primera elección · Gratis' : 'Añadir segunda elección · Gratis')
    : `Añadir hueco extra · ${EXTRA_SELECTION_COST} créditos`;

  return <div className="mx-auto max-w-2xl space-y-5 pb-20">
    <div className="flex items-baseline justify-between gap-3"><h2 className="text-xl font-semibold text-foreground">Mis elecciones activas</h2><span className="text-sm text-muted-foreground">{picks.length} de {ACTIVE_SELECTION_LIMIT}</span></div>
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground"><Heart className="h-4 w-4 text-primary" />Personas elegidas</h3>
      {picks.map(renderPick)}
      {picks.length < ACTIVE_SELECTION_LIMIT && <Button variant="outline" className="w-full justify-start gap-2" onClick={() => navigate('/add')}><Plus className="h-4 w-4" />{addLabel}</Button>}
    </section>
    <p className="text-xs leading-relaxed text-muted-foreground">Tus 2 primeras elecciones son gratis. Sustituir cuesta 1 crédito y cada hueco extra cuesta 3. Consigue más créditos invitando amigos.</p>
    <AlertDialog open={Boolean(deleting)} onOpenChange={open => { if (!open && !busy) setDeleting(null); }}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>¿Eliminar a {deleting?.picked_name}?</AlertDialogTitle><AlertDialogDescription>Es gratis. Esta elección dejará de participar en nuevas coincidencias. Las coincidencias anteriores se mantienen.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel><Button disabled={busy} variant="destructive" onClick={async () => { if (!deleting) return; setBusy(true); try { await onDelete(deleting.id); setDeleting(null); } finally { setBusy(false); } }}>Eliminar gratis</Button></AlertDialogFooter></AlertDialogContent>
    </AlertDialog>
  </div>;
}
