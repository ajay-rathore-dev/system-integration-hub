import { useState } from "react";
import { useListWorkflows, useListWorkflowInstances } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format } from "date-fns";
import { Clock, CheckCircle, AlertTriangle } from "lucide-react";

export default function Workflows() {
  const [tab, setTab] = useState("active");
  const { data: instances, isLoading: loadingInstances } = useListWorkflowInstances({}, { query: { queryKey: ["workflows", "instances"] } });
  const { data: workflows, isLoading: loadingTemplates } = useListWorkflows({ query: { queryKey: ["workflows", "templates"] } });

  return (
    <div className="flex-1 p-8 h-full flex flex-col">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Approval Workflows</h1>
        <p className="text-muted-foreground mt-1">Monitor policy reviews and track SLA compliance.</p>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col">
        <TabsList className="w-fit mb-6">
          <TabsTrigger value="active">Active Instances</TabsTrigger>
          <TabsTrigger value="templates">Workflow Templates</TabsTrigger>
        </TabsList>

        <TabsContent value="active" className="flex-1 m-0">
          <div className="bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden h-full flex flex-col">
            <div className="overflow-auto flex-1">
              <Table>
                <TableHeader className="bg-zinc-50 sticky top-0 z-10 shadow-sm">
                  <TableRow>
                    <TableHead className="font-semibold text-zinc-900 w-[300px]">Policy</TableHead>
                    <TableHead className="font-semibold text-zinc-900">Current Step</TableHead>
                    <TableHead className="font-semibold text-zinc-900">Assigned To</TableHead>
                    <TableHead className="font-semibold text-zinc-900">Submitted</TableHead>
                    <TableHead className="font-semibold text-zinc-900">Due Date</TableHead>
                    <TableHead className="font-semibold text-zinc-900 text-right">SLA Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loadingInstances ? (
                    <TableRow><TableCell colSpan={6} className="h-32 text-center text-muted-foreground">Loading workflows...</TableCell></TableRow>
                  ) : !instances?.data.length ? (
                    <TableRow><TableCell colSpan={6} className="h-32 text-center text-muted-foreground">No active workflow instances.</TableCell></TableRow>
                  ) : (
                    instances.data.map((instance) => (
                      <TableRow key={instance.id} className="hover:bg-zinc-50/80 transition-colors">
                        <TableCell className="font-medium text-zinc-900">{instance.policyTitle}</TableCell>
                        <TableCell>
                          <div className="text-sm font-medium">Step {instance.currentStep} of {instance.totalSteps}</div>
                          <div className="text-xs text-muted-foreground">{instance.currentStepName}</div>
                        </TableCell>
                        <TableCell className="text-sm text-zinc-600">{instance.assignedToName || 'Unassigned'}</TableCell>
                        <TableCell className="text-sm text-zinc-600">{format(new Date(instance.submittedAt), 'MMM d, yyyy')}</TableCell>
                        <TableCell className="text-sm text-zinc-600">
                          {instance.dueDate ? format(new Date(instance.dueDate), 'MMM d, yyyy') : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <StatusBadge 
                            status={instance.slaStatus} 
                            className={
                              instance.slaStatus === 'ON_TRACK' ? 'bg-green-100 text-green-800' :
                              instance.slaStatus === 'WARNING' ? 'bg-amber-100 text-amber-800' :
                              'bg-red-100 text-red-800'
                            } 
                          />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="templates" className="flex-1 m-0">
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
             {loadingTemplates ? (
               <div className="col-span-3 py-12 text-center text-muted-foreground">Loading templates...</div>
             ) : !workflows?.data.length ? (
               <div className="col-span-3 py-12 text-center text-muted-foreground">No templates configured.</div>
             ) : (
               workflows.data.map((template) => (
                 <Card key={template.id} className="shadow-sm border-zinc-200">
                   <CardHeader className="pb-3">
                     <div className="flex justify-between items-start">
                       <CardTitle className="text-lg">{template.name}</CardTitle>
                       {template.isDefault && <StatusBadge status="ACTIVE" className="bg-primary/10 text-primary border-transparent text-xs" />}
                     </div>
                     <CardDescription>{template.description || "Standard approval routing."}</CardDescription>
                   </CardHeader>
                   <CardContent>
                     <div className="flex justify-between items-center text-sm">
                       <div className="flex items-center text-zinc-600">
                         <CheckCircle className="w-4 h-4 mr-2" />
                         {template.steps} Steps
                       </div>
                       <div className="text-zinc-500">
                         {template.activeInstances} active
                       </div>
                     </div>
                   </CardContent>
                 </Card>
               ))
             )}
           </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
