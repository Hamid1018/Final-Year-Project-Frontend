import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import SystemFormLayout from "./SystemFormLayout";
import apiClient from "../../../api/apiClient";
import { toast } from "react-toastify";
import LoadingOverlay from "../../../mui/LoadingOverlay";
import { extractErrorMessage } from "../../../modules/helpers";

export default function SystemModalPage({ ModalComponent, resource, tabIndex }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const mode = id ? "edit" : "add";
  const stateItem = location?.state?.item || location?.state?.data || location?.state?.row || null;
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(stateItem);

  useEffect(() => {
    const fetchItem = async () => {
      if (!id || stateItem) return;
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

  return (
    <SystemFormLayout>
      {loading && <LoadingOverlay />}
      <div className="asPage">
        <ModalComponent
          show={true}
          onHide={() => navigate(`/system/${tabIndex}`)}
          modalMode={mode}
          data={data}
          fetchData={() => {}}
        />
      </div>
    </SystemFormLayout>
  );
}