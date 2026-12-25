import { create } from "apisauce";
import { store } from "../redux/store";
import { logout } from "../redux/authSlice";
import { getCookie } from "../utils/csrf";

const baseURL = import.meta.env.VITE_BASE_URL;
const apiClient = create({
  baseURL: baseURL,
  withCredentials: true,
});

/**
 * Get the selected role ID from localStorage
 * @returns {number|null} The role ID or null if not set
 */
const getSelectedRoleId = () => {
  try {
    const roleStr = localStorage.getItem("selectedRole");
    if (!roleStr) return null;
    const role = JSON.parse(roleStr);
    return role?.id || null;
  } catch (error) {
    console.error("Error parsing selected role:", error);
    return null;
  }
};

apiClient.addRequestTransform((request) => {
  request.headers = request.headers || {};

  const method = (request.method || "get").toUpperCase();
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrfToken = getCookie("csrftoken");
    if (csrfToken && !request.headers["X-CSRFToken"]) {
      request.headers["X-CSRFToken"] = csrfToken;
    }
  }

  const roleId = getSelectedRoleId();
  if (roleId) {
    request.headers["x-role-id"] = roleId;
  }

  const authToken = store?.getState()?.auth?.token;
  if (authToken) {
    request.headers.authorization = "Token " + authToken;
  }
});

apiClient?.addResponseTransform((response) => {
  if (response.status === 401) {
    if (store?.getState()?.auth?.token) {
      localStorage.setItem("sessionExpired", "true");
      localStorage.removeItem("selectedRole");
      store.dispatch(logout());

      setTimeout(() => {
        window.location.replace("/");
      }, 100);
    }
  } else if (response.status === 403) {
    // toast.error('Restricted Route!!');
  }
});

function setAuthToken(token) {
  apiClient.setHeader("authorization", `Token ${token}`);
}

export { setAuthToken };
export default apiClient;
