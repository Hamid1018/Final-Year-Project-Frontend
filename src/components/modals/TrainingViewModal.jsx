import React, { useEffect, useState } from "react";
import { RxCross1 } from "react-icons/rx";
import { FaFilePdf } from "react-icons/fa";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import { Typography } from "@mui/material";

const TrainingViewModal = ({ show, onHide, data }) => {
  const [loading, setLoading] = useState(false);
  const [training, setTraining] = useState(data || null);

  useEffect(() => {
    if (data) setTraining(data);
  }, [data]);

  const fetchTraining = async (id) => {
    setLoading(true);
    try {
      const res = await apiClient.get(`trainings/${id}/`);
      if (!res.ok) {
        if (res?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        toast.error(extractErrorMessage(res?.data));
        return;
      }
      setTraining(res.data);
    } catch (error) {
      toast.error(error?.message || "Failed to load training details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (show && !data) {
      // Fallback: if no data passed via props, try to determine id from the URL
      const match = window.location.pathname.match(/\/setup\/trainings\/(\d+)\/view/);
      if (match) fetchTraining(match[1]);
    }
  }, [show, data]);

  const handleHide = () => {
    if (onHide) onHide();
  };

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={handleHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[900px] min-w-[320px]"
        onClick={(e) => e.stopPropagation()}
      >
        {loading && <LoadingOverlay />}

        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            Training Details
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={handleHide} />
        </div>

        <div className="p-6 max-h-[calc(100vh-200px)] overflow-auto">
          {/* Header card */}
          <div className="bg_primary text-white rounded-lg p-4 flex justify-between gap-4 flex-wrap items-center mb-6">
            <h2 className="text-xl font-bold">{training?.training_id}</h2>
            <span className="bg_success text-white font-semibold px-3 py-1 rounded-xl text-sm capitalize">
              {training?.mode}
            </span>
          </div>

          {/* Details */}
          <div className="grid grid-cols-2 gap-6 mb-6">
            <div className="flex flex-col">
              <span className="text_primary font-medium">Description</span>
              <span className="font-semibold mt-1">{training?.description}</span>
            </div>
            <div className="flex flex-col">
              <span className="text_primary font-medium">Attachment</span>
              {training?.attachment ? (
                <a
                  href={training.attachment}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 mt-1 text-red-600 hover:text-red-800"
                >
                  <FaFilePdf fontSize="1.2rem" />
                  <span className="text-sm underline">View File</span>
                </a>
              ) : (
                <span className="font-semibold mt-1 text-gray-500">N/A</span>
              )}
            </div>
          </div>

          {/* User Trainings table */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Assigned Users</h3>
            {training?.user_trainings && training.user_trainings.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white rounded-lg overflow-hidden">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">User</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Training Date</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Expiry Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {training.user_trainings.map((ut) => (
                      <tr key={ut.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm">{ut.user}</td>
                        <td className="px-4 py-3 text-sm">{ut.training_date}</td>
                        <td className="px-4 py-3 text-sm">{ut.expiry_date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-gray-500">No users assigned yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrainingViewModal;
