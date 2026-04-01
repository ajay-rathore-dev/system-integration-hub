import { useState } from "react";
import { Link } from "wouter";
import { useListCampaigns, useGetCampaignStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { format } from "date-fns";
import { Plus, Target, Users, CheckCircle, AlertTriangle } from "lucide-react";

export default function Campaigns() {
  const { data: stats, isLoading: loadingStats } = useGetCampaignStats({ query: { queryKey: ["campaigns", "stats"] } });
  const { data: campaigns, isLoading: loadingCampaigns } = useListCampaigns({}, { query: { queryKey: ["campaigns", "list"] } });

  return (
    <div className="flex-1 p-8 h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Attestation Campaigns</h1>
          <p className="text-muted-foreground mt-1">Track policy acknowledgement and quiz completion rates.</p>
        </div>
        <Button asChild>
          <Link href="/campaigns/new" className="flex items-center">
            <Plus className="w-4 h-4 mr-2" />
            New Campaign
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card className="shadow-sm border-zinc-200">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Campaigns</p>
                <p className="text-3xl font-bold">{stats?.totalActive || 0}</p>
              </div>
              <Target className="w-5 h-5 text-primary" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-zinc-200">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg. Completion</p>
                <p className="text-3xl font-bold">{stats?.averageCompletionRate || 0}%</p>
              </div>
              <CheckCircle className="w-5 h-5 text-green-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-zinc-200">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completed This Month</p>
                <p className="text-3xl font-bold">{stats?.completedThisMonth || 0}</p>
              </div>
              <Users className="w-5 h-5 text-blue-500" />
            </div>
          </CardContent>
        </Card>
        <Card className="shadow-sm border-zinc-200">
          <CardContent className="p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Overdue Assignments</p>
                <p className="text-3xl font-bold text-red-600">{stats?.overdueAssignments || 0}</p>
              </div>
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl shadow-sm flex-1 overflow-hidden flex flex-col">
        <div className="p-5 border-b border-zinc-200 bg-zinc-50/50">
          <h2 className="font-semibold text-lg">All Campaigns</h2>
        </div>
        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader className="bg-zinc-50 sticky top-0 z-10 shadow-sm">
              <TableRow>
                <TableHead className="font-semibold text-zinc-900 w-[300px]">Campaign Name</TableHead>
                <TableHead className="font-semibold text-zinc-900">Status</TableHead>
                <TableHead className="font-semibold text-zinc-900">Type</TableHead>
                <TableHead className="font-semibold text-zinc-900">Progress</TableHead>
                <TableHead className="font-semibold text-zinc-900">Target / Completed</TableHead>
                <TableHead className="font-semibold text-zinc-900 text-right">Due Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loadingCampaigns ? (
                <TableRow><TableCell colSpan={6} className="h-32 text-center text-muted-foreground">Loading campaigns...</TableCell></TableRow>
              ) : !campaigns?.data.length ? (
                <TableRow><TableCell colSpan={6} className="h-32 text-center text-muted-foreground">No campaigns found.</TableCell></TableRow>
              ) : (
                campaigns.data.map((campaign) => (
                  <TableRow key={campaign.id} className="cursor-pointer hover:bg-zinc-50/80 transition-colors group">
                    <TableCell className="font-medium">
                      <Link href={`/campaigns/${campaign.id}`} className="block text-zinc-900 hover:text-primary transition-colors">
                        {campaign.name}
                        <div className="text-xs text-muted-foreground font-normal mt-0.5">{campaign.policyTitle}</div>
                      </Link>
                    </TableCell>
                    <TableCell><StatusBadge status={campaign.status} /></TableCell>
                    <TableCell className="text-sm text-zinc-600">{campaign.attestationType}</TableCell>
                    <TableCell className="w-[200px]">
                      <div className="flex items-center gap-3">
                        <Progress value={campaign.completionRate} className="h-2 flex-1" />
                        <span className="text-xs font-medium w-9 text-right">{campaign.completionRate}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-zinc-600">
                      {campaign.completedCount} / {campaign.targetCount}
                    </TableCell>
                    <TableCell className="text-sm text-zinc-600 text-right">
                      {format(new Date(campaign.dueDate), 'MMM d, yyyy')}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
