import { create } from "apisauce";
import { store } from "../redux/store";
import { logout } from "../redux/authSlice";

const baseURL = import.meta.env.VITE_BASE_URL;
const apiClient = create({
  baseURL: baseURL,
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
  const authToken = store?.getState()?.auth?.token;
  if (!authToken) return;
  request.headers.authorization = "Token " + authToken;

  // Add selected role ID to headers
  const roleId = getSelectedRoleId();
  if (roleId) {
    request.headers["x-role-id"] = roleId;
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
