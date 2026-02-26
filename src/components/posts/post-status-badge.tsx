import { POST_STATUSES, type PostStatus } from "@/lib/constants";

interface PostStatusBadgeProps {
  status: string;
}

export function PostStatusBadge({ status }: PostStatusBadgeProps) {
  const config = POST_STATUSES[status as PostStatus] || {
    label: status,
    color: "bg-gray-100 text-gray-700",
  };

  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.color}`}>
      {config.label}
    </span>
  );
}
