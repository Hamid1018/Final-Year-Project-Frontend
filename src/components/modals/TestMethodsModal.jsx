import React, { useEffect, useState } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Typography,
  CircularProgress,
  Button,
  IconButton,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { FaCloudUploadAlt, FaTrash } from "react-icons/fa";
import { useFormik } from "formik";
import * as Yup from "yup";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { createFormData, extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";

const TestMethodsModal = ({ show, onHide, modalMode = "add", data, fetchData }) => {
  const [loading, setLoading] = useState(false);
  const [userGroups, setUserGroups] = useState([]);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [attachmentName, setAttachmentName] = useState("");
  const [attachmentPreviewUrl, setAttachmentPreviewUrl] = useState("");
  const [existingAttachmentUrl, setExistingAttachmentUrl] = useState("");
  const [existingAttachmentName, setExistingAttachmentName] = useState("");

  const fetchUserGroups = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`user-groups/?all=true`);
      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data));
        return;
      }
      setUserGroups(response.data);
    } catch (error) {
      toast.error(error?.message || "Failed to fetch user groups");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUserGroups();
  }, []);

  useEffect(() => {
    if (!show) return;
    if (modalMode === "edit" && data) {
      const url = data?.attachment || data?.attachment_url || "";
      setExistingAttachmentUrl(url);
      setExistingAttachmentName(url ? url.split("/").pop() : "");
    } else {
      setExistingAttachmentUrl("");
      setExistingAttachmentName("");
      setAttachmentFile(null);
      setAttachmentName("");
      setAttachmentPreviewUrl("");
    }
  }, [show, modalMode, data]);

  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    user_groups_ids: Yup.array()
        .of(Yup.number())
        .min(1, "At least one user group is required"),
    description: Yup.string().nullable(),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: data?.name || "",
      user_groups_ids: data?.user_groups_ids || [],
      description: data?.description || "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);
        const payload = {
          ...values,
          ...(attachmentFile ? { attachment: attachmentFile } : {}),
        };
        let response;
        if (modalMode === "add") {
          response = await apiClient.post("test-methods/", createFormData(payload));
        } else {
          response = await apiClient.patch(`test-methods/${data?.id}/`, createFormData(payload));
        }

        if (!response.ok) {
          toast.error(extractErrorMessage(response?.data));
          return;
        }

        toast.success(
          `Test method ${modalMode === "add" ? "added" : "updated"} successfully`
        );
        fetchData();
        onHide();
      } catch (err) {
        toast.error(err.message || "Something went wrong");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length) {
      const file = files[0];
      setAttachmentFile(file);
      setAttachmentName(file.name);
      setAttachmentPreviewUrl(URL.createObjectURL(file));
      setExistingAttachmentUrl("");
      setExistingAttachmentName("");
    }
  };

  const removeAttachment = () => {
    setAttachmentFile(null);
    setAttachmentName("");
    setAttachmentPreviewUrl("");
    setExistingAttachmentUrl("");
    setExistingAttachmentName("");
  };

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[700px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {loading && <LoadingOverlay />}

        {/* Header */}
        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            {modalMode === "add" ? "Add New Test Method" : "Edit Test Method"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={onHide} />
        </div>

        {/* Form */}
        <Box
          component="form"
          onSubmit={formik.handleSubmit}
          noValidate
          className="p-6"
        >
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-300px)] overflow-auto py-3 border-t border-b border-gray-200">
            {/* Name */}
            <TextField
              name="name"
              label="Name"
              variant="outlined"
              fullWidth
              value={formik.values.name}
              onChange={formik.handleChange}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
            />

            {/* User Groups */}
            <Autocomplete
                          multiple
                          options={userGroups.map((ug) => ({
                            label: ug.name,
                            value: ug.id,
                          }))}
                          value={userGroups
                            .map((ug) => ({ label: ug.name, value: ug.id }))
                            .filter((ug) => formik.values.user_groups_ids.includes(ug.value))}
                          getOptionLabel={(option) => option.label}
                          isOptionEqualToValue={(opt, val) => opt.value === val.value}
                          onChange={(e, values) =>
                            formik.setFieldValue(
                              "user_groups_ids",
                              values.map((v) => v.value) // ✅ store only IDs
                            )
                          }
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              label="User Groups"
                              variant="outlined"
                              error={
                                formik.touched.user_groups_ids &&
                                Boolean(formik.errors.user_groups_ids)
                              }
                              helperText={
                                formik.touched.user_groups_ids && formik.errors.user_groups_ids
                              }
                            />
                          )}
                        />

            {/* Description */}
            <TextField
              className="col-span-2"
              name="description"
              label="Description"
              multiline
              rows={3}
              variant="outlined"
              fullWidth
              value={formik.values.description}
              onChange={formik.handleChange}
            />

            {/* Attachment */}
            <div className="col-span-2">
              <Typography className="mb-2 font-medium">Attachment</Typography>
              <div className="flex flex-wrap gap-3 items-center">
                <Button
                  variant="outlined"
                  component="label"
                  startIcon={<FaCloudUploadAlt />}
                >
                  {attachmentName || existingAttachmentName ? "Change file" : "Upload file"}
                  <input
                    type="file"
                    hidden
                    onChange={handleFileChange}
                  />
                </Button>

                {(attachmentPreviewUrl || existingAttachmentUrl) && (
                  <a
                    href={attachmentPreviewUrl || existingAttachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline"
                  >
                    View file
                  </a>
                )}

                {(attachmentPreviewUrl || existingAttachmentUrl) && (
                  <IconButton
                  className="bg_danger"
                    size="small"
                    onClick={removeAttachment}
                    title="Remove attachment"
                  >
                    <FaTrash />
                  </IconButton>
                 )}
              </div>
              {(attachmentName || existingAttachmentName) && (
                <Typography variant="body2" className="text-gray-500 mt-1">
                  {attachmentName || existingAttachmentName}
                </Typography>
              )}
            </div>
          </div>

          {/* Actions */}
          <Box mt={2} className="flex justify-end gap-3">
            <button className="btn_outline_primary" type="button" onClick={onHide}>
              Cancel
            </button>
            <button
              className="btn_primary"
              type="submit"
              disabled={formik.isSubmitting}
            >
              {formik.isSubmitting ? (
                <CircularProgress color="white" size={24} />
              ) : (
                "Submit"
              )}
            </button>
          </Box>
        </Box>
      </div>
    </div>
  );
};

export default TestMethodsModal;
