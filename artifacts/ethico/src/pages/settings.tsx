import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default function Settings() {
  return (
    <div className="flex-1 p-8 h-full flex flex-col max-w-4xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Organization Settings</h1>
        <p className="text-muted-foreground mt-1">Manage system configurations and compliance defaults.</p>
      </div>

      <div className="space-y-6">
        <Card className="shadow-sm border-zinc-200">
          <CardHeader>
            <CardTitle>Company Profile</CardTitle>
            <CardDescription>Primary organizational details used in policy documents.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Organization Name</Label>
                <Input defaultValue="Acme Corp Global" readOnly />
              </div>
              <div className="space-y-2">
                <Label>Industry</Label>
                <Input defaultValue="Financial Services" readOnly />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-zinc-200">
          <CardHeader>
            <CardTitle>Compliance Frameworks</CardTitle>
            <CardDescription>Active frameworks mapped to policy controls.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 border border-zinc-200 rounded-lg bg-zinc-50">
                <div>
                  <p className="font-semibold text-sm">SOC 2 Type II</p>
                  <p className="text-xs text-muted-foreground">Active • Next audit: Oct 2024</p>
                </div>
                <Button variant="outline" size="sm">Manage</Button>
              </div>
              <div className="flex items-center justify-between p-3 border border-zinc-200 rounded-lg bg-zinc-50">
                <div>
                  <p className="font-semibold text-sm">GDPR / CCPA</p>
                  <p className="text-xs text-muted-foreground">Active • Privacy Controls</p>
                </div>
                <Button variant="outline" size="sm">Manage</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end pt-4">
          <Button disabled>Save Changes</Button>
        </div>
      </div>
    </div>
  );
}
