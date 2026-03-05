import Skeleton from "@mui/material/Skeleton";

export const CommentSkeleton = () => (
  <div className="px-4 pb-40">
    {[1, 2, 3, 4].map((i) => (
      <div key={i} className="flex items-start gap-3 py-3 border-b border-gray/60">
        {/* Avatar */}
        <Skeleton variant="circular" width={36} height={36} />

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-2">
            <Skeleton variant="text" width={100} height={14} />
            <Skeleton variant="text" width={40} height={14} />
          </div>
          <Skeleton variant="text" width="100%" height={14} />
          <Skeleton variant="text" width="70%" height={14} />
          <Skeleton variant="text" width={30} height={12} />
        </div>

        {/* Like */}
        <div className="flex flex-col items-center gap-1 flex-shrink-0">
          <Skeleton variant="circular" width={26} height={26} />
          <Skeleton variant="text" width={16} height={12} />
        </div>
      </div>
    ))}
  </div>
);