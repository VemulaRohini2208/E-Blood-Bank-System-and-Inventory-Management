import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const getTransits = async () => {
  const token = localStorage.getItem('accessToken');
  const response = await axios.get(`${API_URL}/transit`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};

export const getTransitById = async (id) => {
  const token = localStorage.getItem('accessToken');
  const response = await axios.get(`${API_URL}/transit/${id}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};

export const createSampleTransit = async (data) => {
  const token = localStorage.getItem('accessToken');
  const response = await axios.post(`${API_URL}/transit`, data, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};

export const getDonations = async () => {
  const token = localStorage.getItem('accessToken');
  const response = await axios.get(`${API_URL}/donations`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};

export const updateTransitStatus = async (id, status) => {
  const token = localStorage.getItem('accessToken');
  const response = await axios.patch(`${API_URL}/transit/${id}/status`, { status }, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};

export const submitTransitReview = async (id, review) => {
  const token = localStorage.getItem('accessToken');
  const response = await axios.post(`${API_URL}/transit/${id}/review`, review, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return response.data;
};
