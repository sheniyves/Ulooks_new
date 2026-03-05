import React, { useRef, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Sidebar from "../../Components/SharedComponents/Sidebar";
import Navbar from "../../Components/SharedComponents/Navbar";
import Content from "../../Components/SharedComponents/Content";
import PageTransition from "../../Components/SharedComponents/PageTransition";
import Button from "../../Components/WebComponents/Button";
import ConatinerWidth from "../../Components/SharedComponents/ConatinerWidth";
import DownloadApp from "../../Components/WebComponents/DownloadApp";
import PostHeader from "./PostHeader";
import MediaSlider from "./MediaSlider";
import PostForm from "./PostForm";
import MusicSelector from "./MusicSelector";
import TagPeopleDialog from "./TagPeople";
import { Avatar, CircularProgress, IconButton } from "@mui/material";
import { useMutationFn } from "../../../hooks/queryFn";
import ClearIcon from "@mui/icons-material/Clear";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PauseIcon from "@mui/icons-material/Pause";
import ReplayIcon from "@mui/icons-material/Replay";
import { createInspo } from "../../api/inspo";
import UploadInspo from "../../Components/WebComponents/UploadInspo";
import { useToast } from "../../../hooks/useToast";
import Toast from "../../Components/Toast";

const CreatePost = () => {
  const { showToast, toastMessage, toastRef } = useToast();
  const location = useLocation();
  const audioRef = useRef(null);
  const navigate = useNavigate();
  const uploadRef = useRef(null);
  const musicSelectorRef = useRef(null);
  const files = location.state?.files || [];
  const [musicLoading, setMusicLoading] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [previewFiles, setPreviewFiles] = useState([]);
  const [tagDialogOpen, setTagDialogOpen] = useState(false);
  const [selectedMusic, setSelectedMusic] = useState(null);
  const [taggedPeople, setTaggedPeople] = useState([]);

  const downloadOnAppRef = useRef(null);
  const uploadRefDialog = useRef(null);

  useEffect(() => {
    if (!files.length) return;

    const mapped = files.map((file, i) => ({
      id: `${Date.now()}-${i}`,
      file,
      preview: URL.createObjectURL(file),
    }));

    setPreviewFiles(mapped);

    return () => {
      mapped.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, [files]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      previewFiles.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, []);

  const {
    mutate: createPost,
    isPending,
    isSuccess,
  } = useMutationFn({
    key: ["createPost"],
    fun: (data) => createInspo(data),
    onSuccess: (data) => {
      console.log("Post created successfully:", data);
      showToast("Post uploaded");
      setTimeout(() => {
        navigate("/customerWebApp/inspiration");
      }, 1000);
    },
    onError: (error) => {
      console.error("Error creating post:", error);
      console.error("Error response:", error.response?.data);
      console.error("Error status:", error.response?.status);
    },
  });

  const handlePostSubmit = (data) => {
    const formData = new FormData();

    const imageFiles = previewFiles.filter((pf) =>
      pf.file.type.startsWith("image/"),
    );
    
    const videoFiles = previewFiles.filter((pf) =>
      pf.file.type.startsWith("video/"),
    );

    if (imageFiles.length === 1) {
      // Single image — "image"
      formData.append("image", imageFiles[0].file);
    } else if (imageFiles.length > 1) {
      // Multiple images — repeat "images" for each, no index notation
      imageFiles.forEach((pf) => formData.append("images", pf.file));
    }

    if (videoFiles.length > 0) {
      formData.append("video", videoFiles[0].file);
    }

    if (data?.caption && data.caption.trim()) {
      formData.append("caption", data.caption.trim());
    }

    if (data?.tags?.length > 0) {
      // comma-separated e.g. "bridal, glam"
      formData.append("tags", data.tags.join(", "));
    }

    if (selectedMusic?.external_id) {
      formData.append("music_track_id", selectedMusic.external_id);
      formData.append("music_track_data", JSON.stringify(selectedMusic));
    }

    if (taggedPeople?.length > 0) {
      // comma-separated user IDs e.g. "12, 45"
      const mentionIds = taggedPeople.map((person) => person.id).join(", ");
      formData.append("mentions", mentionIds);
    }

    const mediaType = videoFiles.length > 0 ? "video" : "image";
    formData.append("media_type", mediaType);

    createPost(formData);
  };

  const handleFilesSelected = (newFiles) => {
    if (!newFiles || !newFiles.length) return;

    const mapped = Array.from(newFiles).map((file, i) => ({
      id: `${Date.now()}-${i}`,
      file,
      preview: URL.createObjectURL(file),
    }));

    setPreviewFiles((prev) => [...prev, ...mapped]);
  };

  const handleAddMore = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    input.accept = "image/*,video/*";

    input.onchange = (e) => {
      handleFilesSelected(e.target.files);
    };

    input.click();
  };

  const handleMusicSelect = (song) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    setSelectedMusic(song);

    if (!song) return;

    const audio = new Audio(song.file_url);
    audioRef.current = audio;

    setMusicLoading(true);

    const handleCanPlay = () => {
      audio.play().catch((err) => {
        console.error("Failed to play audio:", err);
      });
      setMusicLoading(false);
      setIsAudioPlaying(true);
    };

    const handleError = () => {
      console.error("Audio failed to load");
      setMusicLoading(false);
    };

    audio.addEventListener("canplaythrough", handleCanPlay);
    audio.addEventListener("error", handleError);

    audio.addEventListener("ended", () => {
      audioRef.current = null;
      setIsAudioPlaying(false);
    });
  };

  const handleToggleAudio = () => {
    if (!audioRef.current) return;
    if (isAudioPlaying) {
      audioRef.current.pause();
      setIsAudioPlaying(false);
    } else {
      audioRef.current
        .play()
        .catch((err) => console.error("Play failed:", err));
      setIsAudioPlaying(true);
    }
  };

  const handleRestartAudio = () => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch((err) => console.error("Play failed:", err));
    setIsAudioPlaying(true);
  };

  const handleTagsConfirm = (users) => {
    setTaggedPeople(users);
    console.log("Tagged people:", users);
  };

  const handleDeleteFile = (id) => {
    setPreviewFiles((prev) => {
      const fileToRemove = prev.find((f) => f.id === id);
      if (fileToRemove) URL.revokeObjectURL(fileToRemove.preview);
      return prev.filter((f) => f.id !== id);
    });
  };

  return (
    <div className="mt-0 lg:mt-6 min-h-screen relative">
      <ConatinerWidth>
        <Toast ref={toastRef} status={isSuccess ? "success" : "error"}>
          {toastMessage}
        </Toast>
        <DownloadApp downloadOnAppRef={downloadOnAppRef} />

        <div className="ml-0 lg:ml-[310px] mt-0 lg:mt-[5.7rem] bg-[#E7CBFB] sticky top-0 z-10"></div>

        <Sidebar />
        <Navbar />

        <PageTransition>
          <Content useMargin={false}>
            <div className="w-full mx-auto max-w-full md:max-w-[31.25rem] mt-4 px-4 md:px-0">
              <UploadInspo
                uploadRef={uploadRef}
                uploadRefDialog={uploadRefDialog}
              />
              <PostHeader
                onAddMore={handleAddMore}
                uploadRefDialog={uploadRefDialog}
              />
              <MediaSlider
                previewFiles={previewFiles}
                musicSelectorRef={musicSelectorRef}
                onDeleteFile={handleDeleteFile}
                onTagPeople={() => setTagDialogOpen(true)}
                onOpenMusic={() => {
                  if (audioRef.current) {
                    audioRef.current.pause();
                    audioRef.current = null;
                  }

                  setSelectedMusic(null);
                  setMusicLoading(false);

                  musicSelectorRef.current?.openDialog();
                }}
              />
              {selectedMusic && (
                <div className="bg-purple/20 p-2 mt-4 rounded-xl border boreder-purple flex items-center justify-between">
                  <div className="flex items-center gap-2 ">
                    <Avatar src={selectedMusic.cover_image_url} />
                    <div className="flex items-start flex-col">
                      <p className="text-slate-700 text-left">
                        {selectedMusic.title}
                      </p>
                      <small className="font-semibold text-slate-500 text-left">
                        {selectedMusic.artist}
                      </small>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {musicLoading ? (
                      <CircularProgress size={18} sx={{ color: "#6A0DAD" }} />
                    ) : (
                      <>
                        {/* Restart */}
                        <IconButton
                          sx={{ color: "#6A0DAD" }}
                          onClick={handleRestartAudio}
                        >
                          <ReplayIcon />
                        </IconButton>

                        {/* Play / Pause */}
                        <IconButton
                          sx={{ color: "#6A0DAD" }}
                          onClick={handleToggleAudio}
                        >
                          {isAudioPlaying ? <PauseIcon /> : <PlayArrowIcon />}
                        </IconButton>

                        {/* Cancel */}
                        <IconButton
                          sx={{ color: "#6A0DAD" }}
                          onClick={() => {
                            setSelectedMusic(null);
                            setMusicLoading(false);
                            setIsAudioPlaying(false);
                            if (audioRef.current) {
                              audioRef.current.pause();
                              audioRef.current = null;
                            }
                          }}
                        >
                          <ClearIcon />
                        </IconButton>
                      </>
                    )}
                  </div>
                </div>
              )}
              <PostForm onSubmit={handlePostSubmit} isLoading={isPending} />
            </div>
          </Content>
        </PageTransition>
      </ConatinerWidth>

      <MusicSelector
        musicSelectorRef={musicSelectorRef}
        onSelect={handleMusicSelect}
      />

      <TagPeopleDialog
        open={tagDialogOpen}
        onClose={() => setTagDialogOpen(false)}
        onTagsConfirm={handleTagsConfirm}
      />
    </div>
  );
};

export default CreatePost;
