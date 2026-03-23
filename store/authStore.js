import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import { authAPI } from "../api/client";

export const useAuthStore = create((set, get) => ({
  user:    null,
  token:   null,
  loading: true,

  // Boot — called once on app start
  init: async () => {
    try {
      const token = await SecureStore.getItemAsync("auth_token");
      if (token) {
        const { data } = await authAPI.me();
        set({ user: data.user, token, loading: false });
      } else {
        set({ loading: false });
      }
    } catch {
      await SecureStore.deleteItemAsync("auth_token");
      set({ user: null, token: null, loading: false });
    }
  },

  login: async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    await SecureStore.setItemAsync("auth_token", data.token);
    set({ user: data.user, token: data.token });
    return data.user;
  },

  register: async (payload) => {
    const { data } = await authAPI.register(payload);
    await SecureStore.setItemAsync("auth_token", data.token);
    set({ user: data.user, token: data.token });
    return data.user;
  },

  updateProfile: async (payload) => {
    const { data } = await authAPI.update(payload);
    set({ user: data.user });
  },

  logout: async () => {
    await SecureStore.deleteItemAsync("auth_token");
    set({ user: null, token: null });
  },

  isArtist:     () => get().user?.role === "artist",
  isSubscriber: () => get().user?.role === "subscriber",
}));
