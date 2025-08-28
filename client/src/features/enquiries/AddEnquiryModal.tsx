import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/apiFetch";

export default function AddEnquiryModal({open, onOpenChange, onCreated}:{open:boolean;onOpenChange:(v:boolean)=>void;onCreated:()=>void}) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ company:"", contact:"", phone:"", email:"", service:"" });

  async function submit() {
    setSaving(true);
    try {
      await apiFetch("/api/enquiries", {
        method: "POST",
        body: JSON.stringify(form),
        headers: { "Content-Type":"application/json" }
      });
      onCreated();
      onOpenChange(false);
    } finally { setSaving(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} modal>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>New Enquiry</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Input placeholder="Company" value={form.company} onChange={e=>setForm(v=>({...v, company:e.target.value}))}/>
          <Input placeholder="Contact Person" value={form.contact} onChange={e=>setForm(v=>({...v, contact:e.target.value}))}/>
          <Input placeholder="Phone" value={form.phone} onChange={e=>setForm(v=>({...v, phone:e.target.value}))}/>
          <Input placeholder="Email" value={form.email} onChange={e=>setForm(v=>({...v, email:e.target.value}))}/>
          <Input placeholder="Service" value={form.service} onChange={e=>setForm(v=>({...v, service:e.target.value}))}/>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={()=>onOpenChange(false)}>Cancel</Button>
            <Button onClick={submit} disabled={saving}>Create</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}