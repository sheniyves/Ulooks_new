import React, { useState, useRef } from "react";
import { IconButton, Avatar, Button } from "@mui/material";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import FavoriteIcon from "@mui/icons-material/Favorite";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import BookmarkBorderIcon from "@mui/icons-material/BookmarkBorder";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import MusicNoteIcon from "@mui/icons-material/MusicNote";
import AddIcon from "@mui/icons-material/Add";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PauseIcon from "@mui/icons-material/Pause";
import { useMutationFn } from "../../../hooks/queryFn";
import { likePost, saveNdUnsavePost } from "../../api/inspo";
import { useDynamicScreen } from "../../Utils/screenWidth";
import PostComment from "./PostComment";

const PostCard = ({ item, isActive, onNavigate }) => {
  const dynamicScreen = useDynamicScreen();
  const mediaList = item?.media || [];
  // ── Derived (before early return so nothing crashes) ──
  const hasMultiple = mediaList.length > 1;
  const postId = item?.id;
  const caption = item?.caption || "";
  const hashtags = item?.tags || [];
  const minSwipeDistance = 50;
  // ── UI State ──
  const [mediaIndex, setMediaIndex] = useState(0);
  const drawerRef = useRef(null);    // ✅ controls the DragModal drawer
  const commentActionRef = useRef(null); // ✅ controls fetch + open together
  const [liked, setLiked] = useState(item?.is_liked || false);
  const [likesCount, setLikesCount] = useState(item?.likes_count || 0);
  const [saved, setSaved] = useState(item?.is_saved || false);
  const [savesCount, setSavesCount] = useState(item?.saves_count || 0);
  const [following, setFollowing] = useState(
    item?.author?.is_following || false,
  );
  const [isPlaying, setIsPlaying] = useState(true);
  const [showPlayPause, setShowPlayPause] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [heartPosition, setHeartPosition] = useState({ x: "50%", y: "50%" });

  // ── Drag State (use refs to avoid stale closures in event handlers) ──
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(null);
  const dragOffsetXRef = useRef(0);
  const [dragOffsetX, setDragOffsetX] = useState(0); // only for rendering the transform

  // ── Refs ──
  const videoRefs = useRef({});
  const lastTapRef = useRef(0);
  const doubleTapTimeout = useRef(null);
  const showPausePlayIconTimeout = useRef(null);
  const mediaIndexRef = useRef(0); // mirror of mediaIndex for use inside closures

  // ── Mutations ──
  const { mutate: like, isPending: isLiking } = useMutationFn({
    key: ["likePost"],
    fun: likePost,
  });
  const { mutate: save, isPending: isSaving } = useMutationFn({
    key: ["savePost"],
    fun: saveNdUnsavePost,
  });

  if (mediaList.length === 0) return null;

  // ── Derived (safe after early return, depend on mediaIndex) ──
  const currentMedia = mediaList[mediaIndex];
  const isVideo = currentMedia?.type === "video";

  // ── Handlers ──
  const handleLike = () => {
    if (!postId || isLiking) return;
    const newLiked = !liked;
    setLiked(newLiked);
    setLikesCount((prev) => (newLiked ? prev + 1 : Math.max(0, prev - 1)));
    like(postId, {
      onError: () => {
        setLiked(!newLiked);
        setLikesCount((prev) => (!newLiked ? prev + 1 : Math.max(0, prev - 1)));
      },
    });
  };

  const handleSave = () => {
    if (!postId || isSaving) return;
    const newSaved = !saved;
    setSaved(newSaved);
    setSavesCount((prev) => (newSaved ? prev + 1 : Math.max(0, prev - 1)));
    save(postId, {
      onError: () => {
        setSaved(!newSaved);
        setSavesCount((prev) => (!newSaved ? prev + 1 : Math.max(0, prev - 1)));
      },
    });
  };

  const handleTogglePlay = () => {
    const vid = videoRefs.current[mediaIndexRef.current];
    if (!vid) return;
    if (isPlaying) {
      vid.pause();
      setIsPlaying(false);
    } else {
      vid.muted = false;
      vid.play().catch((err) => console.log("Play failed:", err));
      setIsPlaying(true);
    }
    setShowPlayPause(true);
    clearTimeout(showPausePlayIconTimeout.current);
    showPausePlayIconTimeout.current = setTimeout(
      () => setShowPlayPause(false),
      800,
    );
  };

  const handleDoubleTap = (e) => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;

    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      clearTimeout(doubleTapTimeout.current);

      const rect = e.currentTarget.getBoundingClientRect();
      const clientX = e.touches
        ? (e.touches[0]?.clientX ?? e.changedTouches[0]?.clientX)
        : e.clientX;
      const clientY = e.touches
        ? (e.touches[0]?.clientY ?? e.changedTouches[0]?.clientY)
        : e.clientY;

      setHeartPosition({
        x: `${clientX - rect.left}px`,
        y: `${clientY - rect.top}px`,
      });
      setShowHeartBurst(true);
      setTimeout(() => setShowHeartBurst(false), 900);

      if (!liked) handleLike();
    } else if (isVideo) {
      doubleTapTimeout.current = setTimeout(
        handleTogglePlay,
        DOUBLE_TAP_DELAY + 50,
      );
    }

    lastTapRef.current = now;
  };

  // ── Drag Handlers (use refs so handlers never read stale state) ──
  const handleDragStart = (clientX) => {
    isDraggingRef.current = true;
    dragStartXRef.current = clientX;
    dragOffsetXRef.current = 0;
    setDragOffsetX(0);
  };

  const handleDragMove = (clientX) => {
    if (!isDraggingRef.current || dragStartXRef.current === null) return;
    const offset = clientX - dragStartXRef.current;
    dragOffsetXRef.current = offset;
    setDragOffsetX(offset); // triggers re-render for the transform
  };

  const handleDragEnd = () => {
    if (!isDraggingRef.current) return;
    const offset = dragOffsetXRef.current;
    const currentIdx = mediaIndexRef.current;

    if (offset < -minSwipeDistance && currentIdx < mediaList.length - 1) {
      const next = currentIdx + 1;
      mediaIndexRef.current = next;
      setMediaIndex(next);
    } else if (offset > minSwipeDistance && currentIdx > 0) {
      const prev = currentIdx - 1;
      mediaIndexRef.current = prev;
      setMediaIndex(prev);
    }

    isDraggingRef.current = false;
    dragStartXRef.current = null;
    dragOffsetXRef.current = 0;
    setDragOffsetX(0);
  };

  const dragProps = hasMultiple
    ? {
        onMouseDown: (e) => handleDragStart(e.clientX),
        onMouseMove: (e) => handleDragMove(e.clientX),
        onMouseUp: handleDragEnd,
        onMouseLeave: handleDragEnd,
        onTouchStart: (e) => {
          handleDragStart(e.targetTouches[0].clientX);
          handleDoubleTap(e);
        },
        onTouchMove: (e) => handleDragMove(e.targetTouches[0].clientX),
        onTouchEnd: handleDragEnd,
      }
    : {};

  return (
    <>
      <div className="relative w-full h-screen snap-start snap-always">
        {/* ── MEDIA ── */}
        <div
          {...dragProps}
          className="relative w-full h-full"
          style={{
            cursor: hasMultiple
              ? isDraggingRef.current
                ? "grabbing"
                : "grab"
              : "default",
            userSelect: hasMultiple ? "none" : "auto",
          }}
        >
          <div
            style={{
              display: "flex",
              width: `${mediaList.length * 100}%`,
              height: "100%",
              transform: `translateX(calc(-${mediaIndex * (100 / mediaList.length)}% + ${hasMultiple ? dragOffsetX / mediaList.length : 0}px))`,
              transition: isDraggingRef.current
                ? "none"
                : "transform 0.3s ease",
            }}
          >
            {mediaList.map((media, i) => (
              <div
                key={i}
                style={{
                  width: `${100 / mediaList.length}%`,
                  flexShrink: 0,
                  height: "100%",
                }}
              >
                {media.type === "video" ? (
                  <video
                    ref={(el) => {
                      if (el) videoRefs.current[i] = el;
                    }}
                    src={media.url}
                    className={`w-full h-full ${dynamicScreen < 1024 ? "object-contain" : "object-cover"}`}
                    loop
                    playsInline
                    draggable={false}
                  />
                ) : (
                  <img
                    src={media.url}
                    className={`w-full h-full ${dynamicScreen < 1024 ? "object-contain" : "object-cover"}`}
                    alt=""
                    draggable={false}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-64 bg-gradient-to-t from-black/80 via-black/30 to-transparent pointer-events-none z-10" />
        </div>

        {/* ── DOUBLE TAP + PLAY/PAUSE OVERLAY ── */}
        <button
          onClick={handleDoubleTap}
          onTouchEnd={!hasMultiple ? handleDoubleTap : undefined}
          className="absolute inset-0 w-full h-full z-20 flex items-center justify-center bg-transparent"
        >
          {isVideo && (
            <div
              className={`transition-all duration-300 rounded-full bg-black/40 p-4 ${showPlayPause ? "opacity-100 scale-100" : "opacity-0 scale-75"}`}
            >
              {isPlaying ? (
                <PauseIcon sx={{ fontSize: 48, color: "white" }} />
              ) : (
                <PlayArrowIcon sx={{ fontSize: 48, color: "white" }} />
              )}
            </div>
          )}
          {showHeartBurst && (
            <div
              className="absolute pointer-events-none"
              style={{
                left: heartPosition.x,
                top: heartPosition.y,
                transform: "translate(-50%, -50%)",
              }}
            >
              <FavoriteIcon
                sx={{ fontSize: 80, color: "#ff4458" }}
                style={{ animation: "heartBurst 0.9s ease-out forwards" }}
              />
            </div>
          )}
        </button>

        <style>{`
          @keyframes heartBurst {
            0%   { transform: translate(-50%, -50%) scale(0.3); opacity: 1; }
            50%  { transform: translate(-50%, -50%) scale(1.3); opacity: 1; }
            100% { transform: translate(-50%, -60%) scale(1);   opacity: 0; }
          }
        `}</style>

        {/* ── MEDIA INDICATORS ── */}
        {hasMultiple && (
          <>
            <div className="absolute top-2 left-0 right-0 flex gap-1 px-2 z-20">
              {mediaList.map((_, i) => (
                <div
                  key={i}
                  className="flex-1 h-0.5 bg-white/30 rounded-full overflow-hidden"
                >
                  <div
                    className={`h-full bg-white transition-all duration-300 ${i <= mediaIndex ? "w-full" : "w-0"}`}
                  />
                </div>
              ))}
            </div>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-20">
              {mediaList.map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    mediaIndexRef.current = i;
                    setMediaIndex(i);
                  }}
                  className={`h-2 rounded-full transition-all ${i === mediaIndex ? "bg-white w-6" : "bg-white/50 w-2"}`}
                  aria-label={`Go to media ${i + 1}`}
                />
              ))}
            </div>
          </>
        )}

        {/* ── USER INFO ── */}
        <div
          className={`absolute left-3 z-30 max-w-[70%] ${dynamicScreen < 1024 ? "bottom-20" : "bottom-6"}`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className="relative">
              <Avatar
                src={item?.author?.image_url}
                alt={item?.author?.name}
                sx={{ width: 40, height: 40, border: "2px solid white" }}
              />
              {!following && (
                <div className="absolute -bottom-1 -right-1">
                  <IconButton
                    onClick={() => setFollowing(true)}
                    sx={{
                      width: 20,
                      height: 20,
                      backgroundColor: "#6A0DAD",
                      color: "white",
                      padding: 0,
                      "&:hover": { backgroundColor: "#5a0b8f" },
                    }}
                  >
                    <AddIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-white font-urbanist font-semibold text-sm drop-shadow-lg">
                {item?.author?.name}
              </span>
              {!following && (
                <Button
                  onClick={() => setFollowing(true)}
                  sx={{
                    color: "white",
                    textTransform: "none",
                    fontSize: "12px",
                    fontWeight: "bold",
                    padding: "2px 12px",
                    minWidth: "auto",
                    border: "1px solid white",
                    borderRadius: "4px",
                    fontFamily: "urbanist",
                    "&:hover": { backgroundColor: "rgba(255,255,255,0.2)" },
                  }}
                >
                  Follow
                </Button>
              )}
            </div>
          </div>

          {caption && (
            <p className="text-white max-w-[30ch] text-sm mb-2 drop-shadow-lg line-clamp-2 font-urbanist">
              {caption}
            </p>
          )}

          {hashtags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {hashtags.map((tag, idx) => (
                <span
                  key={idx}
                  className="text-white text-xs font-semibold drop-shadow-lg"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {item?.music_track && (
            <div className="flex items-center gap-2 bg-black/30 backdrop-blur-sm rounded-full px-3 py-1.5 max-w-fit">
              <MusicNoteIcon sx={{ fontSize: 16, color: "white" }} />
              <span className="text-white text-xs font-medium truncate max-w-[200px]">
                {item.music_track.name || "Original Sound"}
              </span>
            </div>
          )}
        </div>

        {/* ── ACTION BUTTONS ── */}
        <div className="absolute right-3 bottom-[8.5rem] flex flex-col items-center gap-4 z-30">
          {/* Like */}
          <div className="flex flex-col items-center">
            <IconButton
              onClick={handleLike}
              disabled={isLiking}
              sx={{
                color: "white",
                backgroundColor: "rgba(0,0,0,0.3)",
                "&:hover": { backgroundColor: "rgba(0,0,0,0.5)" },
              }}
            >
              {liked ? (
                <FavoriteIcon sx={{ fontSize: 28, color: "#ff4458" }} />
              ) : (
                <FavoriteBorderIcon sx={{ fontSize: 28 }} />
              )}
            </IconButton>
            <span className="text-white text-xs mt-1 font-semibold drop-shadow-lg">
              {likesCount}
            </span>
          </div>

          {/* Comment */}
          <div className="flex flex-col items-center">
            <IconButton
              sx={{
                color: "white",
                backgroundColor: "rgba(0,0,0,0.3)",
                "&:hover": { backgroundColor: "rgba(0,0,0,0.5)" },
              }}
                    onClick={() => commentActionRef.current?.openComments()} 
            >
              <ChatBubbleOutlineIcon sx={{ fontSize: 28 }} />
            </IconButton>
            <span className="text-white text-xs mt-1 font-semibold drop-shadow-lg">
              {item.comments_count || 0}
            </span>
          </div>

          {/* Save */}
          <div className="flex flex-col items-center">
            <IconButton
              onClick={handleSave}
              disabled={isSaving}
              sx={{
                color: "white",
                backgroundColor: "rgba(0,0,0,0.3)",
                "&:hover": { backgroundColor: "rgba(0,0,0,0.5)" },
              }}
            >
              {saved ? (
                <BookmarkIcon sx={{ fontSize: 28, color: "#ffd700" }} />
              ) : (
                <BookmarkBorderIcon sx={{ fontSize: 28 }} />
              )}
            </IconButton>
            <span className="text-white text-xs mt-1 font-semibold drop-shadow-lg">
              {savesCount}
            </span>
          </div>

          {/* Menu */}
          <IconButton
            sx={{
              color: "white",
              backgroundColor: "rgba(0,0,0,0.3)",
              "&:hover": { backgroundColor: "rgba(0,0,0,0.5)" },
            }}
          >
            <MoreVertIcon sx={{ fontSize: 28 }} />
          </IconButton>
        </div>
      </div>
    {/* After the card div, before navigation */}
  <PostComment
    ref={commentActionRef}    
    commentRef={drawerRef}    
    postId={postId}           
  />

      {/* ── NAVIGATION - Desktop ── */}
      {isActive && (
        <div className="hidden md:flex absolute flex-col bottom-8 right-3 z-[400] gap-2">
          <IconButton
            onClick={() => onNavigate("up")}
            sx={{
              backgroundColor: "rgba(0,0,0,0.6)",
              color: "white",
              "&:hover": { backgroundColor: "rgba(0,0,0,0.7)" },
            }}
          >
            <KeyboardArrowUpIcon />
          </IconButton>
          <IconButton
            onClick={() => onNavigate("down")}
            sx={{
              backgroundColor: "rgba(0,0,0,0.6)",
              color: "white",
              "&:hover": { backgroundColor: "rgba(0,0,0,0.7)" },
            }}
          >
            <KeyboardArrowDownIcon />
          </IconButton>
        </div>
      )}
    </>
  );
};

export default PostCard;
