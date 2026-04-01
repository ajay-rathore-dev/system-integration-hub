import { useParams, Link } from "wouter";
import { useGetPolicy, useSubmitPolicyForApproval, usePublishPolicy, useArchivePolicy, getGetPolicyQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { ArrowLeft, Edit, Send, CheckCircle, Archive, FileText, Clock, History } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Separator } from "@/components/ui/separator";

export default function PolicyDetail() {
  const params = useParams();
  const id = params.id as string;
  const { data: policy, isLoading } = useGetPolicy(id, { query: { enabled: !!id, queryKey: getGetPolicyQueryKey(id) }});
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const submitMutation = useSubmitPolicyForApproval();
  const publishMutation = usePublishPolicy();
  const archiveMutation = useArchivePolicy();

  const handleAction = async (action: 'submit' | 'publish' | 'archive') => {
    try {
      if (action === 'submit') await submitMutation.mutateAsync({ id });
      if (action === 'publish') await publishMutation.mutateAsync({ id });
      if (action === 'archive') await archiveMutation.mutateAsync({ id });
      
      toast({ title: "Success", description: `Policy status updated.` });
      queryClient.invalidateQueries({ queryKey: getGetPolicyQueryKey(id) });
    } catch (e) {
      toast({ title: "Error", description: "Failed to update policy.", variant: "destructive" });
    }
  };

  if (isLoading || !policy) {
    return <div className="p-8">Loading policy...</div>;
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-zinc-50/50">
      {/* Header */}
      <div className="bg-white border-b border-zinc-200 p-8 pt-10">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-4 mb-4">
            <Button variant="ghost" size="icon" asChild className="-ml-2 text-muted-foreground hover:text-foreground">
              <Link href="/policies"><ArrowLeft className="w-5 h-5" /></Link>
            </Button>
            <div className="flex gap-2">
              <Badge variant="secondary" className="font-medium bg-primary/10 text-primary border-transparent rounded-sm">
                {policy.type}
              </Badge>
              {policy.department && (
                <Badge variant="outline" className="font-medium rounded-sm">
                  {policy.department}
                </Badge>
              )}
            </div>
            <div className="flex-1" />
            <StatusBadge status={policy.status} className="text-sm px-3 py-1 rounded-full" />
          </div>
          
          <div className="flex justify-between items-start gap-8">
            <div>
              <h1 className="text-4xl font-bold tracking-tight text-zinc-900 mb-2">{policy.title}</h1>
              <p className="text-lg text-zinc-500 max-w-3xl">{policy.description}</p>
            </div>
            
            <div className="flex gap-3 shrink-0">
              {policy.status === 'DRAFT' && (
                <>
                  <Button variant="outline" className="gap-2">
                    <Edit className="w-4 h-4" /> Edit
                  </Button>
                  <Button className="gap-2" onClick={() => handleAction('submit')} disabled={submitMutation.isPending}>
                    <Send className="w-4 h-4" /> Submit for Review
                  </Button>
                </>
              )}
              {policy.status === 'APPROVED' && (
                <Button className="gap-2 bg-green-600 hover:bg-green-700" onClick={() => handleAction('publish')} disabled={publishMutation.isPending}>
                  <CheckCircle className="w-4 h-4" /> Publish Policy
                </Button>
              )}
              {policy.status !== 'ARCHIVED' && (
                <Button variant="ghost" className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => handleAction('archive')} disabled={archiveMutation.isPending}>
                  <Archive className="w-4 h-4" /> Archive
                </Button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-6 mt-8 text-sm text-zinc-500">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4" /> Version {policy.version}
            </div>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-zinc-200 rounded-full flex items-center justify-center text-xs font-bold text-zinc-700">{policy.ownerName[0]}</div>
              Owner: {policy.ownerName}
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" /> Last updated {format(new Date(policy.updatedAt), 'MMM d, yyyy')}
            </div>
          </div>
        </div>
      </div>

      {/* Content Body */}
      <div className="flex-1 overflow-auto p-8">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="md:col-span-2 bg-white rounded-xl border border-zinc-200 shadow-sm p-8 min-h-[500px]">
            <h3 className="text-lg font-semibold border-b border-zinc-100 pb-4 mb-6">Policy Document</h3>
            <div className="prose prose-zinc max-w-none prose-headings:font-bold prose-h1:text-2xl prose-h2:text-xl">
              {policy.content ? (
                <div dangerouslySetInnerHTML={{ __html: policy.content.replace(/\n/g, '<br/>') }} />
              ) : (
                <p className="text-zinc-400 italic">No content provided for this policy.</p>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-6">
              <h3 className="font-semibold text-sm uppercase tracking-wider text-zinc-500 mb-4">Metadata</h3>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-zinc-500 mb-1">Effective Date</dt>
                  <dd className="font-medium">{policy.effectiveDate ? format(new Date(policy.effectiveDate), 'MMMM d, yyyy') : 'Not set'}</dd>
                </div>
                <Separator />
                <div>
                  <dt className="text-zinc-500 mb-1">Tags</dt>
                  <dd className="flex flex-wrap gap-2 mt-2">
                    {policy.tags?.map(tag => (
                      <Badge key={tag} variant="secondary" className="text-xs bg-zinc-100 text-zinc-600">{tag}</Badge>
                    ))}
                    {!policy.tags?.length && <span className="text-muted-foreground italic">No tags</span>}
                  </dd>
                </div>
              </dl>
            </div>

            {policy.relatedPolicies && policy.relatedPolicies.length > 0 && (
              <div className="bg-white rounded-xl border border-zinc-200 shadow-sm p-6">
                <h3 className="font-semibold text-sm uppercase tracking-wider text-zinc-500 mb-4">Related Policies</h3>
                <div className="space-y-3">
                  {policy.relatedPolicies.map(ref => (
                    <Link key={ref.id} href={`/policies/${ref.id}`} className="block group">
                      <div className="p-3 rounded-lg border border-zinc-100 bg-zinc-50 group-hover:border-primary/30 group-hover:bg-primary/5 transition-colors">
                        <p className="font-medium text-sm text-zinc-900 mb-1 line-clamp-1">{ref.title}</p>
                        <StatusBadge status={ref.status} className="text-[10px] px-2 py-0" />
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
