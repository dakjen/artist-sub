import axios from "axios";
import * as SecureStore from "expo-secure-store";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000";

export const api = axios.create({ baseURL: BASE_URL });

// Attach token to every request
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("auth_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Auth
export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login:    (data) => api.post("/auth/login", data),
  me:       ()     => api.get("/auth/me"),
  update:   (data) => api.patch("/auth/profile", data),
};

// Orders
export const ordersAPI = {
  list:         ()           => api.get("/orders"),
  get:          (id)         => api.get(`/orders/${id}`),
  create:       (data)       => api.post("/orders", data),
  updateStatus: (id, data)   => api.patch(`/orders/${id}/status`, data),
};

// Artworks
export const artworksAPI = {
  list:   (params) => api.get("/artworks", { params }),
  get:    (id)     => api.get(`/artworks/${id}`),
  create: (data)   => api.post("/artworks", data),
  update: (id, d)  => api.patch(`/artworks/${id}`, d),
  delete: (id)     => api.delete(`/artworks/${id}`),
  stats:  ()       => api.get("/artworks/stats"),
};

// Subscriptions
export const subsAPI = {
  list:        ()           => api.get("/subscriptions"),
  subscribe:   (data)       => api.post("/subscriptions", data),
  cancel:      (id)         => api.delete(`/subscriptions/${id}`),
  plans:       (artistId)   => api.get(`/subscriptions/plans/${artistId}`),
  upsertPlan:  (data)       => api.post("/subscriptions/plans", data),
  updatePlan:  (tier, data) => api.patch(`/subscriptions/plans/${tier}`, data),
  waitlist:    ()           => api.get("/subscriptions/waitlist"),
  triggerDrop: (data)       => api.post("/subscriptions/drop", data),
};

// Notifications
export const notifsAPI = {
  list:    () => api.get("/notifications"),
  read:    (id) => api.patch(`/notifications/${id}/read`),
  readAll: () => api.patch("/notifications/read-all"),
};
