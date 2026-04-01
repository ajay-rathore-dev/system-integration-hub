import { Badge } from "@/components/ui/badge";

const STATUS_CONFIG: Record<string, { label: string, className: string }> = {
  DRAFT: { label: "Draft", className: "bg-gray-100 text-gray-800 hover:bg-gray-200 border-gray-200" },
  PENDING_REVIEW: { label: "Pending Review", className: "bg-amber-100 text-amber-800 hover:bg-amber-200 border-amber-200" },
  IN_REVIEW: { label: "In Review", className: "bg-blue-100 text-blue-800 hover:bg-blue-200 border-blue-200" },
  APPROVED: { label: "Approved", className: "bg-green-100 text-green-800 hover:bg-green-200 border-green-200" },
  PUBLISHED: { label: "Published", className: "bg-green-100 text-green-800 hover:bg-green-200 border-green-200" },
  REJECTED: { label: "Rejected", className: "bg-red-100 text-red-800 hover:bg-red-200 border-red-200" },
  ARCHIVED: { label: "Archived", className: "bg-gray-100 text-gray-500 hover:bg-gray-200 border-gray-200" },
  ACTIVE: { label: "Active", className: "bg-green-100 text-green-800 hover:bg-green-200 border-green-200" },
  COMPLETED: { label: "Completed", className: "bg-blue-100 text-blue-800 hover:bg-blue-200 border-blue-200" },
  CANCELLED: { label: "Cancelled", className: "bg-gray-100 text-gray-500 hover:bg-gray-200 border-gray-200" },
};

export function StatusBadge({ status, className = "" }: { status: string, className?: string }) {
  const config = STATUS_CONFIG[status] || { label: status, className: "bg-gray-100 text-gray-800" };
  return (
    <Badge variant="outline" className={`font-semibold ${config.className} ${className}`}>
      {config.label}
    </Badge>
  );
}
