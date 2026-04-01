import { useState } from "react";
import { useListPolicies } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Search, Plus, Filter } from "lucide-react";
import { format } from "date-fns";

export default function Policies() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("ALL");
  const [type, setType] = useState<string>("ALL");

  const { data, isLoading } = useListPolicies({
    search: search || undefined,
    status: status !== "ALL" ? status : undefined,
    type: type !== "ALL" ? type : undefined,
    limit: 50
  }, { query: { queryKey: ["policies", search, status, type] } });

  return (
    <div className="flex-1 p-8 h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Policy Library</h1>
          <p className="text-muted-foreground mt-1">Manage and organize all organizational policies.</p>
        </div>
        <Button asChild>
          <Link href="/policies/new" className="flex items-center">
            <Plus className="w-4 h-4 mr-2" />
            Create Policy
          </Link>
        </Button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl flex-1 flex flex-col shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 flex items-center gap-4 bg-zinc-50/50">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search policies..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-[160px] bg-white">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PENDING_REVIEW">Pending Review</SelectItem>
                <SelectItem value="PUBLISHED">Published</SelectItem>
                <SelectItem value="ARCHIVED">Archived</SelectItem>
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="w-[160px] bg-white">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Types</SelectItem>
                <SelectItem value="SECURITY">Security</SelectItem>
                <SelectItem value="HR">HR</SelectItem>
                <SelectItem value="COMPLIANCE">Compliance</SelectItem>
                <SelectItem value="PRIVACY">Privacy</SelectItem>
                <SelectItem value="IT">IT</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader className="bg-zinc-50 sticky top-0 z-10 shadow-sm">
              <TableRow>
                <TableHead className="font-semibold text-zinc-900 w-[300px]">Title</TableHead>
                <TableHead className="font-semibold text-zinc-900">Status</TableHead>
                <TableHead className="font-semibold text-zinc-900">Type</TableHead>
                <TableHead className="font-semibold text-zinc-900">Department</TableHead>
                <TableHead className="font-semibold text-zinc-900">Owner</TableHead>
                <TableHead className="font-semibold text-zinc-900 text-right">Last Updated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    Loading policies...
                  </TableCell>
                </TableRow>
              ) : data?.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                    No policies found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                data?.data.map((policy) => (
                  <TableRow key={policy.id} className="cursor-pointer hover:bg-zinc-50/80 transition-colors group">
                    <TableCell className="font-medium">
                      <Link href={`/policies/${policy.id}`} className="block">
                        {policy.title}
                        {policy.version && <span className="text-xs text-muted-foreground ml-2 font-normal">v{policy.version}</span>}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={policy.status} />
                    </TableCell>
                    <TableCell className="text-sm text-zinc-600">{policy.type}</TableCell>
                    <TableCell className="text-sm text-zinc-600">{policy.department || '-'}</TableCell>
                    <TableCell className="text-sm text-zinc-600">{policy.ownerName}</TableCell>
                    <TableCell className="text-sm text-zinc-500 text-right">{format(new Date(policy.updatedAt), 'MMM d, yyyy')}</TableCell>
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
