import { useGetDashboardSummary, useGetComplianceOverview, useGetRecentActivity, useGetPendingApprovals } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FileText, CheckCircle, Clock, AlertTriangle } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis } from "recharts";
import { StatusBadge } from "@/components/ui/status-badge";
import { format } from "date-fns";

export default function Dashboard() {
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary({ query: { queryKey: ["dashboard-summary"] } });
  const { data: compliance, isLoading: loadingCompliance } = useGetComplianceOverview({ query: { queryKey: ["compliance-overview"] } });
  const { data: activity, isLoading: loadingActivity } = useGetRecentActivity({ limit: 5 }, { query: { queryKey: ["recent-activity"] } });
  const { data: approvals, isLoading: loadingApprovals } = useGetPendingApprovals({ query: { queryKey: ["pending-approvals"] } });

  if (loadingSummary || loadingCompliance || loadingActivity || loadingApprovals) {
    return <div className="p-8 flex items-center justify-center h-full"><div className="text-muted-foreground animate-pulse font-medium">Loading terminal data...</div></div>;
  }

  const COLORS = ['#8B5CF6', '#10B981', '#F59E0B', '#EF4444'];

  const complianceData = [
    { name: 'Compliant', value: summary?.overallComplianceRate || 0 },
    { name: 'Non-Compliant', value: 100 - (summary?.overallComplianceRate || 0) }
  ];

  return (
    <div className="flex-1 p-8 overflow-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Command Center</h1>
        <p className="text-muted-foreground mt-1">Overview of organizational compliance and pending actions.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <MetricCard title="Total Policies" value={summary?.totalPolicies || 0} subtitle={`${summary?.publishedPolicies || 0} published`} icon={<FileText className="w-5 h-5" />} trend={`+${summary?.policiesThisMonth || 0} this month`} />
        <MetricCard title="Pending Approvals" value={summary?.pendingApprovals || 0} subtitle="Require your review" icon={<Clock className="w-5 h-5 text-amber-500" />} />
        <MetricCard title="Active Campaigns" value={summary?.activeCampaigns || 0} subtitle={`${summary?.campaignsThisMonth || 0} new this month`} icon={<CheckCircle className="w-5 h-5 text-blue-500" />} />
        <MetricCard title="Overdue Attestations" value={summary?.overdueAttestations || 0} subtitle="Require follow-up" icon={<AlertTriangle className="w-5 h-5 text-red-500" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <Card className="lg:col-span-2 shadow-sm border-zinc-200">
          <CardHeader>
            <CardTitle>Department Compliance Rate</CardTitle>
            <CardDescription>Attestation completion across business units</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={compliance?.byDepartment || []} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <XAxis type="number" domain={[0, 100]} />
                <YAxis dataKey="department" type="category" width={100} tick={{ fontSize: 12 }} />
                <Tooltip cursor={{fill: 'transparent'}} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="complianceRate" fill="#8B5CF6" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-zinc-200">
          <CardHeader>
            <CardTitle>Overall Compliance</CardTitle>
            <CardDescription>Organization-wide rate</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center h-[300px]">
            <div className="h-[200px] w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={complianceData}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {complianceData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={index === 0 ? '#10B981' : '#F3F4F6'} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex items-center justify-center flex-col">
                <span className="text-3xl font-bold">{summary?.overallComplianceRate || 0}%</span>
                <span className="text-xs text-muted-foreground font-medium uppercase">Compliant</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-sm border-zinc-200">
          <CardHeader>
            <CardTitle>Pending Approvals Queue</CardTitle>
            <CardDescription>Workflows awaiting your action</CardDescription>
          </CardHeader>
          <CardContent>
            {approvals?.data && approvals.data.length > 0 ? (
              <div className="space-y-4">
                {approvals.data.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-4 bg-zinc-50/50 rounded-lg border border-zinc-100">
                    <div>
                      <h4 className="font-semibold text-sm">{item.policyTitle}</h4>
                      <p className="text-xs text-muted-foreground mt-1">Step {item.currentStep} of {item.totalSteps}: {item.currentStepName}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <StatusBadge status={item.slaStatus} />
                      <span className="text-xs text-muted-foreground">{item.dueDate ? `Due ${format(new Date(item.dueDate), 'MMM d')}` : 'No due date'}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                <CheckCircle className="w-8 h-8 mb-2 opacity-50" />
                <p className="text-sm font-medium">All caught up</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm border-zinc-200">
          <CardHeader>
            <CardTitle>Activity Feed</CardTitle>
            <CardDescription>Recent system events</CardDescription>
          </CardHeader>
          <CardContent>
             {activity?.data && activity.data.length > 0 ? (
              <div className="space-y-5">
                {activity.data.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="mt-0.5">
                      <div className="w-2 h-2 rounded-full bg-primary/40 ring-4 ring-primary/10" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-foreground">
                        <span className="font-semibold">{item.actor}</span> {item.action.toLowerCase()} <span className="font-semibold">{item.target}</span>
                      </p>
                      <span className="text-xs text-muted-foreground">{format(new Date(item.timestamp), 'MMM d, h:mm a')}</span>
                    </div>
                  </div>
                ))}
              </div>
             ) : (
               <div className="text-sm text-muted-foreground text-center py-8">No recent activity</div>
             )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({ title, value, subtitle, icon, trend }: { title: string, value: string | number, subtitle: string, icon: React.ReactNode, trend?: string }) {
  return (
    <Card className="shadow-sm border-zinc-200">
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <p className="text-3xl font-bold tracking-tight">{value}</p>
          </div>
          <div className="p-2 bg-zinc-100 rounded-lg">{icon}</div>
        </div>
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{subtitle}</span>
          {trend && <span className="text-primary font-medium">{trend}</span>}
        </div>
      </CardContent>
    </Card>
  );
}
