import { useState } from "react";
import { Eye } from "lucide-react";
import { ClientPortal } from "@/components/plants/client-portal";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function ClientPreviewDialog({ clientId, name, initialPlantId, onClose }: {
  clientId: string; name: string; initialPlantId?: string; onClose: () => void;
}) {
  const [selectedId, setSelectedId] = useState(initialPlantId);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="admin-dialog flex max-h-[calc(100dvh-24px)] w-[calc(100vw-24px)] max-w-6xl flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border bg-primary/10 p-4 pr-12 text-left sm:p-5 sm:pr-12">
          <DialogTitle className="flex items-center gap-2"><Eye className="h-5 w-5 shrink-0 text-primary" /> Peržiūra kliento akimis</DialogTitle>
          <DialogDescription className="break-words">Matote kliento „{name}“ savitarną. Tik peržiūra – kliento vardu užklausos nesiunčiamos.</DialogDescription>
        </DialogHeader>
        <div className="min-h-0 overflow-y-auto">
          <ClientPortal key={clientId} userId="administrator-preview" previewClientId={clientId}
            {...(selectedId ? { selectedId } : {})} onSelect={setSelectedId} />
        </div>
        <div className="shrink-0 border-t border-border bg-background p-3 text-right">
          <Button variant="outline" className="h-11" onClick={onClose}>Baigti peržiūrą</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}