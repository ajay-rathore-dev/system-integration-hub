import { useParams, Link } from "wouter";
import { useGetCampaign, useActivateCampaign, getGetCampaignQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft, Play, Calendar, Users, FileText, CheckCircle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function CampaignDetail() {
  const params = useParams();
  const id = params.id as string;
  const { data: campaign, isLoading } = useGetCampaign(id, { query: { enabled: !!id, queryKey: getGetCampaignQueryKey(id) } });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const activateMutation = useActivateCampaign();

  const handleActivate = async () => {
    try {
      await activateMutation.mutateAsync({ id });
      toast({ title: "Campaign Activated", description: "Notifications sent to target audience." });
      queryClient.invalidateQueries({ queryKey: getGetCampaignQueryKey(id) });
    } catch (e) {
      toast({ title: "Error", description: "Failed to activate campaign.", variant: "destructive" });
    }
  };

  if (isLoading || !campaign) {
    return <div className="p-8">Loading campaign...</div>;
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-zinc-50/50">
      <div className="bg-white border-b border-zinc-200 p-8 pt-10">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center gap-4 mb-4">
            <Button variant="ghost" size="icon" asChild className="-ml-2 text-muted-foreground hover:text-foreground">
              <Link href="/campaigns"><ArrowLeft className="w-5 h-5" /></Link>
            </Button>
            <Badge variant="secondary" className="font-medium rounded-sm bg-zinc-100 text-zinc-600">
              {campaign.attestationType}
            </Badge>
            <div className="flex-1" />
            <StatusBadge status={campaign.status} className="text-sm px-3 py-1 rounded-full" />
          </div>
          
          <div className="flex justify-between items-start gap-8">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-zinc-900 mb-2">{campaign.name}</h1>
              <p className="text-lg text-zinc-500 flex items-center gap-2">
                <FileText className="w-5 h-5" />
                <Link href={`/policies/${campaign.policyId}`} className="hover:text-primary underline decoration-primary/30 underline-offset-4">
                  {campaign.policyTitle}
                </Link>
              </p>
            </div>
            
            <div className="flex gap-3 shrink-0">
              {campaign.status === 'DRAFT' && (
                <Button className="gap-2 bg-primary hover:bg-primary/90" onClick={handleActivate} disabled={activateMutation.isPending}>
                  <Play className="w-4 h-4" /> Activate Campaign
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-8">
        <div className="max-w-6xl mx-auto space-y-8">
          
          <Card className="shadow-sm border-zinc-200 overflow-hidden">
            <div className="bg-zinc-50 p-6 border-b border-zinc-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex-1 w-full max-w-xl">
                <div className="flex justify-between text-sm font-semibold mb-2">
                  <span>Overall Completion</span>
                  <span className="text-primary">{campaign.completionRate}%</span>
                </div>
                <Progress value={campaign.completionRate} className="h-3 bg-zinc-200" />
                <div className="flex justify-between text-xs text-muted-foreground mt-2">
                  <span>{campaign.completedCount} completed</span>
                  <span>{campaign.targetCount} total targeted</span>
                </div>
              </div>

              <div className="flex gap-8 text-sm md:border-l md:border-zinc-200 md:pl-8">
                <div>
                  <p className="text-muted-foreground mb-1 flex items-center gap-1"><Calendar className="w-4 h-4" /> Launch Date</p>
                  <p className="font-semibold text-zinc-900">{format(new Date(campaign.startDate), 'MMM d, yyyy')}</p>
                </div>
                <div>
                  <p className="text-muted-foreground mb-1 flex items-center gap-1"><Calendar className="w-4 h-4 text-red-500" /> Due Date</p>
                  <p className="font-semibold text-zinc-900">{format(new Date(campaign.dueDate), 'MMM d, yyyy')}</p>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-zinc-200">
              <div className="p-6 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-3">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <p className="text-3xl font-bold text-zinc-900">{campaign.completedCount}</p>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mt-1">Completed</p>
              </div>
              <div className="p-6 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mb-3">
                  <Clock className="w-6 h-6" />
                </div>
                <p className="text-3xl font-bold text-zinc-900">{campaign.pendingCount}</p>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mt-1">Pending</p>
              </div>
              <div className="p-6 flex flex-col items-center justify-center text-center">
                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-red-600 mb-3">
                  <Users className="w-6 h-6" />
                </div>
                <p className="text-3xl font-bold text-red-600">{campaign.overdueCount}</p>
                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider mt-1">Overdue</p>
              </div>
            </div>
          </Card>

          <Card className="shadow-sm border-zinc-200">
            <CardHeader>
              <CardTitle>Configuration</CardTitle>
              <CardDescription>Campaign execution rules</CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6 text-sm">
                <div>
                  <dt className="text-muted-foreground mb-1">Reminder Schedule</dt>
                  <dd className="font-medium">{campaign.reminderSchedule.join(', ')} days before due</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground mb-1">Distribution</dt>
                  <dd className="font-medium">{campaign.waves} Waves (Automated spacing)</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}
