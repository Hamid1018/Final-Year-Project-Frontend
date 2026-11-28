import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import SetupFormLayout from "./SetupFormLayout";
import apiClient from "../../../api/apiClient";
import { toast } from "react-toastify";
import LoadingOverlay from "../../../mui/LoadingOverlay";
import { extractErrorMessage } from "../../../modules/helpers";

export default function SetupModalPage({ ModalComponent, resource, tabIndex }) {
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

  const handleHide = () => {
    navigate(`/setup/${tabIndex}`);
  };

  return (
    <SetupFormLayout>
      {loading && <LoadingOverlay />}
      <div className="asPage">
        <ModalComponent
          show={true}
          onHide={handleHide}
          modalMode={mode}
          data={data}
          fetchData={() => {}}
        />
      </div>
    </SetupFormLayout>
  );
}
