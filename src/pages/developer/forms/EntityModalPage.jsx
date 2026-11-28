import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import apiClient from "../../../api/apiClient";
import { toast } from "react-toastify";
import LoadingOverlay from "../../../mui/LoadingOverlay";
import { extractErrorMessage } from "../../../modules/helpers";

// Generic wrapper to render a modal component as a standalone page
// Props:
// - ModalComponent: the modal component to render
// - resource: API resource base path (e.g., "customer", "users")
// - backPath: path to navigate back to when closing (e.g., "/customers")
export default function EntityModalPage({ ModalComponent, resource, backPath }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const mode = id ? "edit" : "add";

  // Prefer data passed via navigation state (item/data/row), fallback to API fetch
  const stateItem = location?.state?.item || location?.state?.data || location?.state?.row || null;

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(stateItem);

  useEffect(() => {
    const fetchItem = async () => {
      if (!id || stateItem) return; // no fetch needed if state provided or no id
      setLoading(true);
      try {
        const response = await apiClient.get(`${resource}/${id}/`);
        if (!response.ok) {
          toast.error(extractErrorMessage(response?.data));
          return;
        }
        setData(response.data);
      } catch (e) {
        toast.error(e?.message || "Failed to load data");
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [id, resource, stateItem]);

  // Function to refetch data
  const refetchData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const response = await apiClient.get(`${resource}/${id}/`);
      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data));
        return;
      }
      setData(response.data);
    } catch (e) {
      toast.error(e?.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleHide = () => {
    navigate(backPath);
  };

  return (
    <div className="mt-4 bg-white rounded-lg p-4">
      {loading && <LoadingOverlay />}
      <div className="asPage">
        <ModalComponent
          show={true}
          onHide={handleHide}
          modalMode={mode}
          data={data}
          fetchData={refetchData}
        />
      </div>
    </div>
  );
}
