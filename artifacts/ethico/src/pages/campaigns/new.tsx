import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useCreateCampaign, useListPolicies } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Target, CalendarIcon } from "lucide-react";

export default function CreateCampaign() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createCampaign = useCreateCampaign();
  const { data: policies } = useListPolicies({ status: 'PUBLISHED' }, { query: { queryKey: ["policies", "PUBLISHED"] } });
  
  const [formData, setFormData] = useState({
    name: "",
    policyId: "",
    attestationType: "",
    startDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 14 days from now
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.policyId || !formData.attestationType || !formData.startDate || !formData.dueDate) {
      toast({ title: "Validation Error", description: "All fields are required.", variant: "destructive" });
      return;
    }
    
    try {
      const result = await createCampaign.mutateAsync({ data: formData });
      toast({ title: "Campaign Created", description: "Campaign configured successfully." });
      setLocation(`/campaigns/${result.id}`);
    } catch (err) {
      toast({ title: "Error", description: "Failed to create campaign.", variant: "destructive" });
    }
  };

  return (
    <div className="flex-1 p-8 max-w-3xl mx-auto w-full">
      <div className="mb-6 flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild className="rounded-full">
          <Link href="/campaigns"><ArrowLeft className="w-5 h-5" /></Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Launch Campaign</h1>
          <p className="text-muted-foreground mt-1">Configure a new attestation rollout.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 bg-white border border-zinc-200 p-8 rounded-xl shadow-sm">
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-sm font-semibold">Campaign Name <span className="text-destructive">*</span></Label>
            <Input 
              id="name" 
              placeholder="e.g. Q3 Security Awareness Update" 
              value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              className="h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="policyId" className="text-sm font-semibold">Target Policy <span className="text-destructive">*</span></Label>
            <Select value={formData.policyId} onValueChange={(v) => setFormData({...formData, policyId: v})}>
              <SelectTrigger className="h-11"><SelectValue placeholder="Select published policy" /></SelectTrigger>
              <SelectContent>
                {policies?.data.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.title}</SelectItem>
                ))}
                {!policies?.data.length && <SelectItem value="none" disabled>No published policies available</SelectItem>}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="attestationType" className="text-sm font-semibold">Attestation Requirement <span className="text-destructive">*</span></Label>
            <Select value={formData.attestationType} onValueChange={(v) => setFormData({...formData, attestationType: v})}>
              <SelectTrigger className="h-11"><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="CHECKBOX">Simple Acknowledgment (Checkbox)</SelectItem>
                <SelectItem value="SIGNATURE">Digital Signature</SelectItem>
                <SelectItem value="QUIZ">Comprehension Quiz</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="startDate" className="text-sm font-semibold">Start Date <span className="text-destructive">*</span></Label>
              <div className="relative">
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input 
                  id="startDate" 
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({...formData, startDate: e.target.value})}
                  className="h-11 pl-10"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="dueDate" className="text-sm font-semibold">Due Date <span className="text-destructive">*</span></Label>
              <div className="relative">
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input 
                  id="dueDate" 
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                  className="h-11 pl-10"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-6 border-t border-zinc-100">
          <Button variant="outline" asChild>
            <Link href="/campaigns">Cancel</Link>
          </Button>
          <Button type="submit" disabled={createCampaign.isPending} className="px-6">
            <Target className="w-4 h-4 mr-2" />
            {createCampaign.isPending ? "Creating..." : "Create Campaign"}
          </Button>
        </div>
      </form>
    </div>
  );
}
