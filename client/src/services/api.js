import axios from 'axios';

const API_URL = import.meta.env.VITE_BACKEND_URL 
  ? `${import.meta.env.VITE_BACKEND_URL}/api/courses`
  : 'http://localhost:5000/api/courses';

export const createCourse = async (topic, userEmail) => {
  const response = await axios.post(`${API_URL}/create`, { topic, userEmail });
  return response.data;
};

export const getChapterContent = async (courseId, chapterId) => {
  const response = await axios.post(`${API_URL}/content`, { courseId, chapterId });
  return response.data;
};

export const generateQuiz = async (topic) => {
  const response = await axios.post(`${API_URL}/quiz`, { topic });
  return response.data;
};

export const getCourses = async (email) => {
  const response = await axios.get(`${API_URL}/user/${email}`);
  return response.data;
};

export const markChapterCompleted = async (courseId, chapterId) => {
  const response = await axios.post(`${API_URL}/chapter/complete`, { courseId, chapterId });
  return response.data;
};

export const getCourseById = async (courseId) => {
  const response = await axios.get(`${API_URL}/${courseId}`);
  return response.data;
};