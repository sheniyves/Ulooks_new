import axiosInstance from "./axiosInstance";

export const getInspo = async () => {
  const response = await axiosInstance.get("/inspo/recommended");
  return response.data;
};

export const likePost = async (postId) => {
  const response = await axiosInstance.post(`/inspo/${postId}/like`);
  return response.data;
};

//  export const createInspo = async (postData) => {
//   try {
//     const response = await axiosInstance.post("/inspo/upload", postData);
//     return response.data;
//   } catch (error) {
//     console.error("Response data:", error.response?.data);
//     throw error;
//   }
// };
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
