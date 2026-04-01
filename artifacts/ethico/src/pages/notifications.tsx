import { useListNotifications, useMarkAllNotificationsRead, useMarkNotificationRead, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Bell, Check, CheckCircle2, FileText, AlertTriangle, Info } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function Notifications() {
  const { data, isLoading } = useListNotifications({}, { query: { queryKey: ["notifications"] } });
  const queryClient = useQueryClient();
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const { toast } = useToast();

  const handleMarkRead = async (id: string) => {
    try {
      await markReadMutation.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
    } catch (e) {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllReadMutation.mutateAsync();
      toast({ title: "Notifications cleared", description: "All notifications marked as read." });
      queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
    } catch (e) {
      toast({ title: "Error", description: "Failed to mark all as read.", variant: "destructive" });
    }
  };

  const getIcon = (type: string) => {
    switch(type) {
      case 'WORKFLOW_ASSIGNMENT': return <FileText className="w-5 h-5 text-blue-500" />;
      case 'POLICY_APPROVED': return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      case 'POLICY_REJECTED': return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'CAMPAIGN_COMPLETED': return <CheckCircle2 className="w-5 h-5 text-green-500" />;
      default: return <Info className="w-5 h-5 text-zinc-500" />;
    }
  };

  return (
    <div className="flex-1 p-8 h-full flex flex-col max-w-4xl mx-auto w-full">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground mt-1">System alerts and workflow assignments.</p>
        </div>
        {data?.unreadCount && data.unreadCount > 0 ? (
          <Button variant="outline" onClick={handleMarkAllRead} disabled={markAllReadMutation.isPending}>
            <Check className="w-4 h-4 mr-2" />
            Mark all read
          </Button>
        ) : null}
      </div>

      <div className="flex-1 overflow-auto">
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center text-muted-foreground py-12">Loading notifications...</div>
          ) : !data?.data.length ? (
            <div className="text-center text-muted-foreground py-12 flex flex-col items-center">
              <Bell className="w-12 h-12 text-zinc-200 mb-4" />
              <p>You're all caught up!</p>
            </div>
          ) : (
            data.data.map(notif => (
              <Card key={notif.id} className={`shadow-sm border-zinc-200 transition-colors ${!notif.isRead ? 'bg-primary/5 border-primary/20' : 'bg-white'}`}>
                <CardContent className="p-4 flex gap-4">
                  <div className="mt-1 shrink-0">{getIcon(notif.type)}</div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className={`text-sm ${!notif.isRead ? 'font-bold text-zinc-900' : 'font-semibold text-zinc-700'}`}>
                        {notif.title}
                      </h4>
                      <span className="text-xs text-muted-foreground whitespace-nowrap ml-4">
                        {format(new Date(notif.createdAt), 'MMM d, h:mm a')}
                      </span>
                    </div>
                    <p className={`text-sm ${!notif.isRead ? 'text-zinc-800' : 'text-zinc-500'}`}>
                      {notif.message}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <div className="shrink-0 flex items-center">
                      <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full" onClick={() => handleMarkRead(notif.id)}>
                        <div className="w-2 h-2 rounded-full bg-primary" />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
