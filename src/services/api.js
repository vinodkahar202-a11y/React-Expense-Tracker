import axios from 'axios';
import { getToken } from './session';
import { API_BASE_URL } from '../config';


const api = axios.create({ baseURL: API_BASE_URL, timeout: 30000 });
api.interceptors.request.use(async config => {
  const token = await getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
export default api;

export async function getErrorMessage(
  error,
  fallback = 'Something went wrong',
) {
  const data = error?.response?.data;
  if (typeof data === 'string') return data;
  return data?.message || data?.title || error?.message || fallback;
}
