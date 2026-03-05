import axiosInstance from "./axiosInstance";

export const getInspo = async () => {
  const response = await axiosInstance.get("/inspo/recommended");
  return response.data;
};

export const getSavedInspo = async () => {
  const response = await axiosInstance.get("/inspo/saved");
  return response.data;
};

export const getFollowingInspo = async () => {
  const response = await axiosInstance.get("/inspo/following");
  return response.data;
};

export const getPostComment = async (postId) => {
  const response = await axiosInstance.get(`/inspo/${postId}/comments`);
  return response.data;
};

export const likePost = async (postId) => {
  const response = await axiosInstance.post(`/inspo/${postId}/like`);
  return response.data;
};

export const addComment = async (postId, content) => {
  // console.log({{content}})
  const response = await axiosInstance.post(`/inspo/${postId}/comment`, {content});
  return response.data;
};

export const saveNdUnsavePost = async (postId) => {
  const response = await axiosInstance.post(`/inspo/${postId}/save`);
  return response.data;
};

export const reportPost = async (postId) => {
  const response = await axiosInstance.post(`/inspo/${postId}/report`);
  return response.data;
};

export const createInspo = async (postData) => {
  const response = await axiosInstance.post("/inspo/upload", postData);
  return response.data;
};

export const musicSearch = async (searchQuery) => {
  if (!searchQuery) return;

  const response = await axiosInstance.get(`/inspo/music/search`, {
    params: {
      query: searchQuery,
      limit: 20,
    },
  });

  return response.data;
};
