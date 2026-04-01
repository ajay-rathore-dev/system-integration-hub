import { useState } from "react";
import { useListUsers } from "@workspace/api-client-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/ui/status-badge";
import { Search, UserPlus, Shield } from "lucide-react";
import { format } from "date-fns";

export default function Users() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<string>("ALL");

  const { data, isLoading } = useListUsers({
    search: search || undefined,
    role: role !== "ALL" ? role : undefined,
    limit: 50
  }, { query: { queryKey: ["users", search, role] } });

  return (
    <div className="flex-1 p-8 h-full flex flex-col">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Directory</h1>
          <p className="text-muted-foreground mt-1">Manage system access and roles.</p>
        </div>
        <Button>
          <UserPlus className="w-4 h-4 mr-2" />
          Invite User
        </Button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl flex-1 flex flex-col shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 flex items-center gap-4 bg-zinc-50/50">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or email..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white"
            />
          </div>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-muted-foreground" />
            <Select value={role} onValueChange={setRole}>
              <SelectTrigger className="w-[200px] bg-white">
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Roles</SelectItem>
                <SelectItem value="SYSTEM_ADMIN">System Admin</SelectItem>
                <SelectItem value="COMPLIANCE_OFFICER">Compliance Officer</SelectItem>
                <SelectItem value="POLICY_AUTHOR">Policy Author</SelectItem>
                <SelectItem value="EMPLOYEE">Employee</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          <Table>
            <TableHeader className="bg-zinc-50 sticky top-0 z-10 shadow-sm">
              <TableRow>
                <TableHead className="font-semibold text-zinc-900 w-[300px]">User</TableHead>
                <TableHead className="font-semibold text-zinc-900">Role</TableHead>
                <TableHead className="font-semibold text-zinc-900">Department</TableHead>
                <TableHead className="font-semibold text-zinc-900">Status</TableHead>
                <TableHead className="font-semibold text-zinc-900 text-right">Last Login</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={5} className="h-32 text-center text-muted-foreground">Loading users...</TableCell></TableRow>
              ) : !data?.data.length ? (
                <TableRow><TableCell colSpan={5} className="h-32 text-center text-muted-foreground">No users found.</TableCell></TableRow>
              ) : (
                data.data.map((user) => (
                  <TableRow key={user.id} className="hover:bg-zinc-50/80 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                          {user.firstName[0]}{user.lastName[0]}
                        </div>
                        <div>
                          <p className="font-medium text-zinc-900">{user.firstName} {user.lastName}</p>
                          <p className="text-xs text-zinc-500">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm font-medium text-zinc-700">{user.role.replace(/_/g, ' ')}</TableCell>
                    <TableCell className="text-sm text-zinc-600">{user.department || '-'}</TableCell>
                    <TableCell>
                      <StatusBadge status={user.status} className={user.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-500'} />
                    </TableCell>
                    <TableCell className="text-sm text-zinc-500 text-right">
                      {user.lastLoginAt ? format(new Date(user.lastLoginAt), 'MMM d, yyyy') : 'Never'}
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
