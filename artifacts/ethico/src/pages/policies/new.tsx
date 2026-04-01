import { useState } from "react";
import { useLocation, Link } from "wouter";
import { useCreatePolicy } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Save } from "lucide-react";

export default function CreatePolicy() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const createPolicy = useCreatePolicy();
  
  const [formData, setFormData] = useState({
    title: "",
    type: "",
    department: "",
    description: "",
    content: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.type) {
      toast({ title: "Validation Error", description: "Title and type are required.", variant: "destructive" });
      return;
    }
    
    try {
      const result = await createPolicy.mutateAsync({ data: formData });
      toast({ title: "Policy Created", description: "Draft policy created successfully." });
      setLocation(`/policies/${result.id}`);
    } catch (err) {
      toast({ title: "Error", description: "Failed to create policy.", variant: "destructive" });
    }
  };

  return (
    <div className="flex-1 p-8 max-w-4xl mx-auto w-full">
      <div className="mb-6 flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild className="rounded-full">
          <Link href="/policies"><ArrowLeft className="w-5 h-5" /></Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Create Policy Draft</h1>
          <p className="text-muted-foreground mt-1">Start drafting a new organizational policy.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8 bg-white border border-zinc-200 p-8 rounded-xl shadow-sm">
        <div className="grid grid-cols-2 gap-6">
          <div className="col-span-2 space-y-2">
            <Label htmlFor="title" className="text-sm font-semibold">Policy Title <span className="text-destructive">*</span></Label>
            <Input 
              id="title" 
              placeholder="e.g. Acceptable Use of IT Resources" 
              value={formData.title}
              onChange={(e) => setFormData({...formData, title: e.target.value})}
              className="h-11"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="type" className="text-sm font-semibold">Policy Type <span className="text-destructive">*</span></Label>
            <Select value={formData.type} onValueChange={(v) => setFormData({...formData, type: v})}>
              <SelectTrigger className="h-11"><SelectValue placeholder="Select type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="SECURITY">Security</SelectItem>
                <SelectItem value="HR">Human Resources</SelectItem>
                <SelectItem value="COMPLIANCE">Compliance</SelectItem>
                <SelectItem value="PRIVACY">Privacy</SelectItem>
                <SelectItem value="IT">IT</SelectItem>
                <SelectItem value="FINANCIAL">Financial</SelectItem>
                <SelectItem value="GENERAL">General</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="department" className="text-sm font-semibold">Department (Optional)</Label>
            <Select value={formData.department} onValueChange={(v) => setFormData({...formData, department: v})}>
              <SelectTrigger className="h-11"><SelectValue placeholder="Select department" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ENGINEERING">Engineering</SelectItem>
                <SelectItem value="HR">HR</SelectItem>
                <SelectItem value="FINANCE">Finance</SelectItem>
                <SelectItem value="LEGAL">Legal</SelectItem>
                <SelectItem value="SALES">Sales</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="col-span-2 space-y-2">
            <Label htmlFor="description" className="text-sm font-semibold">Short Description</Label>
            <Textarea 
              id="description" 
              placeholder="A brief summary of the policy's purpose..." 
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              className="resize-none h-20"
            />
          </div>

          <div className="col-span-2 space-y-2">
            <Label htmlFor="content" className="text-sm font-semibold">Policy Content (Markdown)</Label>
            <Textarea 
              id="content" 
              placeholder="# Policy Overview..." 
              value={formData.content}
              onChange={(e) => setFormData({...formData, content: e.target.value})}
              className="min-h-[300px] font-mono text-sm bg-zinc-50"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100">
          <Button variant="outline" asChild>
            <Link href="/policies">Cancel</Link>
          </Button>
          <Button type="submit" disabled={createPolicy.isPending}>
            <Save className="w-4 h-4 mr-2" />
            {createPolicy.isPending ? "Saving..." : "Save Draft"}
          </Button>
        </div>
      </form>
    </div>
  );
}
