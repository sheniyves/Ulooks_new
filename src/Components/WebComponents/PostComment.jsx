import React, { useState, useImperativeHandle, forwardRef } from "react";
import DragModal from "./DragModal";
import { useMutationFn, useQueryFn } from "../../../hooks/queryFn";
import { addComment, getPostComment } from "../../api/inspo";
import Input from "./Input";
import sendComment from "../../assets/Images/send_text.svg";
import { Avatar, IconButton } from "@mui/material";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import FavoriteIcon from "@mui/icons-material/Favorite";
import { useQueryClient } from "@tanstack/react-query";
import { CommentSkeleton } from "./CommentSkeleton";

const PostComment = forwardRef(({ postId, commentRef }, ref) => {
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState("");
  const [fetchEnabled, setFetchEnabled] = useState(false);
  const [replyingTo, setReplyingTo] = useState(null); // { id, name }
  const [likedComments, setLikedComments] = useState({}); // { [commentId]: bool }

  useImperativeHandle(ref, () => ({
    openComments: () => {
      setFetchEnabled(true);
      commentRef.current?.openMobileDrawer();
    },
  }));

  const {
    data: commentsRes,
    refetch,
    isPending,
  } = useQueryFn({
    key: ["post_comments", postId],
    fun: () => getPostComment(postId),
    enabled: fetchEnabled && !!postId,
    onError: (error) => console.log({ error }),
  });

  const { mutate: submitComment, isPending: isSubmitting } = useMutationFn({
    key: ["add_comment", postId],
    fun: () => addComment(postId, commentText),
    onSuccess: () => {
      queryClient.invalidateQueries(["post_comments"]);
    },
  });

  // ── Derived ──
  const comments = commentsRes?.data?.items || [];
  console.log({ comments });

  const handleSend = () => {
    if (!commentText.trim() || !postId || isSubmitting) return;
    submitComment(undefined, {
      onSuccess: () => {
        setCommentText("");
        setReplyingTo(null);
        refetch();
      },
      onError: (err) => console.log({ err }),
    });
  };

  const handleReply = (comment) => {
    setReplyingTo({ id: comment.id, name: comment.author?.name });
  };

  const handleToggleLike = (commentId) => {
    setLikedComments((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
    // wire up your like API here when ready
  };

  return (
    <div>
      <DragModal ref={commentRef}>
        <div className="relative w-full h-full">
          {/* ── Comments List ── */}
        <div className="px-4 overflow-y-auto" style={{ height: "calc(100% - 9rem)" }}>
            {isPending ? (
              <CommentSkeleton />
            ) : comments.length > 0 ? (
              comments.map((comment, idx) => (
                <div
                  key={comment?.id ?? idx}
                  className="flex items-start gap-3 py-3 border-b border-gray/60 "
                >
                  {/* Avatar */}
                  <Avatar
                    src={comment?.author?.image_url}
                    alt={comment?.author?.name}
                    className="w-9 h-9 rounded-full object-cover flex-shrink-0 mt-0.5"
                  />

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex font-urbanist items-center gap-2 mb-0.5">
                      <span className="font-semibold  text-sm text-gray-900">
                        {comment?.author?.name}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(comment?.created_at).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>

                    <p className="text-sm font-urbanist text-gray-700 leading-snug">
                      {comment?.content}
                    </p>

                    {/* Reply button */}
                    <button
                      onClick={() => handleReply(comment)}
                      className="text-xs font-urbanist text-gray-400 font-semibold mt-1.5 hover:text-gray-600 transition-colors"
                    >
                      Reply
                    </button>
                  </div>

                  {/* Like button */}
                  <div className="flex flex-col items-center flex-shrink-0">
                    <IconButton
                      onClick={() => handleToggleLike(comment.id)}
                      sx={{ padding: "4px" }}
                    >
                      {likedComments[comment.id] ? (
                        <FavoriteIcon sx={{ fontSize: 18, color: "#ff4458" }} />
                      ) : (
                        <FavoriteBorderIcon
                          sx={{ fontSize: 18, color: "#9ca3af" }}
                        />
                      )}
                    </IconButton>
                    <span className="text-xs text-gray-400 -mt-1">
                      {comment?.likes_count || 0}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-gray-400 text-sm py-8">
                No comments yet. Be the first!
              </p>
            )}
          </div>


          {/* ── Send Button ── */}
          <div className="absolute bg-buttonGray w-10 h-10 flex items-center justify-center z-10 bottom-[5.6rem] right-4">
            <IconButton
              onClick={handleSend}
              disabled={isSubmitting || !commentText.trim()}
            >
              <img src={sendComment} alt="send message" />
            </IconButton>
          </div>

          {/* ── Input ── */}
          <div className="absolute bottom-16 w-full">
            <Input
              leftIcon={false}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              backgroundInput={"bg-buttonGray"}
              placeholder={
                replyingTo
                  ? `Reply to ${replyingTo.name}...`
                  : "Add a comment..."
              }
            />
          </div>
        </div>
      </DragModal>
    </div>
  );
});

export default PostComment;
