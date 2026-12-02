
import api from "./api";

const AUTH_EVENT = "farm2home-auth-changed";

const authService = {
  register: (userData) =>
    api.post("/auth/register", userData),

  login: (credentials) =>
    api.post("/auth/login", credentials),

  logout: () => {
    localStorage.removeItem("farm2home_token");
    localStorage.removeItem("farm2home_user");

    window.dispatchEvent(new Event(AUTH_EVENT));
  },

  getCurrentUser: () => {
    try {
      const user = localStorage.getItem("farm2home_user");
      return user ? JSON.parse(user) : null;
    } catch (error) {
      console.error("Could not read current user:", error);
      return null;
    }
  },

  saveSession: (data) => {
    localStorage.setItem("farm2home_token", data.token);
    localStorage.setItem(
      "farm2home_user",
      JSON.stringify(data.user)
    );

    window.dispatchEvent(new Event(AUTH_EVENT));
  },

  onAuthChange: (callback) => {
    window.addEventListener(AUTH_EVENT, callback);

    return () => {
      window.removeEventListener(AUTH_EVENT, callback);
    };
  },
};

export default authService;
