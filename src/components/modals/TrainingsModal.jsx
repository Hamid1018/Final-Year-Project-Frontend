import React, { useEffect, useState } from "react";
import {
  Box,
  TextField,
  Autocomplete,
  Button,
  Typography,
  IconButton,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
} from "@mui/material";
import { toast } from "react-toastify";
import { FaCloudUploadAlt, FaTrash, FaPlus } from "react-icons/fa";
import { RxCross1 } from "react-icons/rx";
import { useFormik } from "formik";
import * as Yup from "yup";
import apiClient from "../../api/apiClient";
import { extractErrorMessage } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";

const TrainingsModal = ({ show, onHide, modalMode = "add", data, fetchData }) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // lookups
  const [users, setUsers] = useState([]);

  // attachments
  const [dragging, setDragging] = useState(false);
  const [attachmentFile, setAttachmentFile] = useState(null);
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentName, setAttachmentName] = useState("");

  // user trainings
  const [userTrainings, setUserTrainings] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [trainingDate, setTrainingDate] = useState("");
  const [expiryDate, setExpiryDate] = useState("");

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };
  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length) {
      await uploadFile(files[0]);
    } else {
      toast.warning("Invalid file drop.");
    }
  };
  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length) {
      await uploadFile(files[0]);
    }
  };

  const uploadFile = async (file) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await apiClient.post("upload-doc/", formData);

      if (!response.ok) {
        throw new Error(extractErrorMessage(response?.data));
      }

      const result = response.data;
      const fileUrl = result.url || result.attachment;

      setAttachmentFile(file);
      setAttachmentUrl(fileUrl);
      setAttachmentName(file.name);
      toast.success("File uploaded successfully");
    } catch (err) {
      toast.error(err?.message || "Failed to upload file");
    } finally {
      setLoading(false);
    }
  };

  const removeAttachment = () => {
    setAttachmentFile(null);
    setAttachmentUrl("");
    setAttachmentName("");
  };

  const addUserTraining = () => {
    if (!selectedUser) {
      toast.warning("Please select a user");
      return;
    }
    if (!trainingDate || trainingDate.trim() === "") {
      toast.warning("Please select a training date");
      return;
    }
    if (!expiryDate || expiryDate.trim() === "") {
      toast.warning("Please select an expiry date");
      return;
    }

    const newUserTraining = {
      user_id: selectedUser.value,
      user: selectedUser,
      training_date: trainingDate,
      expiry_date: expiryDate,
    };

    setUserTrainings(prev => [...prev, newUserTraining]);
    setSelectedUser(null);
    setTrainingDate("");
    setExpiryDate("");
  };

  const removeUserTraining = (index) => {
    setUserTrainings(prev => prev.filter((_, i) => i !== index));
  };

  const fetchLookups = async () => {
    setLoading(true);
    try {
      const usersRes = await apiClient.get("users/?all=true");

      if (usersRes.ok) setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
      else toast.error(extractErrorMessage(usersRes?.data));
    } catch (err) {
      toast.error(err?.message || "Failed to load lookups");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!show) return;
    fetchLookups();
  }, [show]);

  // prefill for edit
  useEffect(() => {
    if (!show) return;
    if (modalMode === "edit" && data) {
      setAttachmentUrl(data.attachment || "");
      setAttachmentName(data.attachment ? data.attachment.split("/").pop() : "");
      
      const userTrainingsData = (data.user_trainings || []).map(ut => ({
        user_id: ut.id,
        user: { label: ut.user || `User ${ut.user_id}`, value: ut.user_id },
        training_date: ut.training_date,
        expiry_date: ut.expiry_date,
      }));
      setUserTrainings(userTrainingsData);
    } else {
      setAttachmentFile(null);
      setAttachmentUrl("");
      setAttachmentName("");
      setUserTrainings([]);
      setSelectedUser(null);
      setTrainingDate("");
      setExpiryDate("");
    }
  }, [show, modalMode, data?.id]);

  const validationSchema = Yup.object().shape({
    description: Yup.string().required("Description is required"),
    mode: Yup.string().required("Mode is required"),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      description: data?.description || "",
      mode: data?.mode || "",
    },
    validationSchema,
    onSubmit: async (values) => {
      try {
        setSaving(true);

        if (!attachmentUrl) {
          toast.warning("Please upload an attachment");
          return;
        }

        if (userTrainings.length === 0) {
          toast.warning("Please add at least one user training");
          return;
        }

        const payload = {
          description: values.description,
          mode: values.mode,
          attachment: attachmentUrl,
          user_trainings: userTrainings.map(ut => ({
            user_id: ut.user_id,
            training_date: ut.training_date,
            expiry_date: ut.expiry_date,
          })),
        };

        let response;
        if (modalMode === "add") {
          response = await apiClient.post("trainings/", payload);
        } else {
          response = await apiClient.patch(`trainings/${data?.id}/`, payload);
        }

        if (!response.ok) {
          toast.error(extractErrorMessage(response?.data));
          return;
        }

        toast.success(`Training ${modalMode === "add" ? "added" : "updated"} successfully`);
        fetchData && fetchData();
        onHide && onHide();
      } catch (err) {
        toast.error(err?.message || "Unexpected error");
      } finally {
        setSaving(false);
      }
    },
  });

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[900px] min-w-[320px]"
        onClick={(e) => e.stopPropagation()}
      >
        {loading && <LoadingOverlay />}

        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            {modalMode === "add" ? "Add New Training" : "Edit Training"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={() => onHide && onHide()} />
        </div>

        <Box component="form" onSubmit={formik.handleSubmit} noValidate className="p-6">
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-300px)] overflow-auto py-3 border-t border-b border-gray-200">
            <TextField
              className="col-span-2"
              name="description"
              label="Description"
              variant="outlined"
              fullWidth
              multiline
              rows={3}
              value={formik.values.description}
              onChange={formik.handleChange}
              error={formik.touched.description && Boolean(formik.errors.description)}
              helperText={formik.touched.description && formik.errors.description}
            />

            <Autocomplete
              className="col-span-2"
              options={[
                { label: "Online", value: "online" },
                { label: "Onsite", value: "onsite" },
              ]}
              value={[
                { label: "Online", value: "online" },
                { label: "Onsite", value: "onsite" },
              ].find((opt) => opt.value === formik.values.mode) || null}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, value) => formik.setFieldValue("mode", value ? value.value : "")}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Mode"
                  variant="outlined"
                  fullWidth
                  error={formik.touched.mode && Boolean(formik.errors.mode)}
                  helperText={formik.touched.mode && formik.errors.mode}
                />
              )}
            />

            <Box
              className="my-2 p-3 rounded-3xl flex flex-col gap-3 justify-center items-center col-span-2"
              sx={{
                border: dragging ? "2px solid #5c6bc0" : "1px dashed #c3cae9",
                backgroundColor: dragging ? "#e8eaf6" : "transparent",
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <Typography>Drop file here to upload</Typography>
              <input type="file" hidden id="training_file" onChange={handleFileChange} />
              <label htmlFor="training_file" className="cursor_pointer">
                <FaCloudUploadAlt className="text-6xl" />
              </label>
              {attachmentName && (
                <div className="w-full bg-gray-200 p-3 rounded-2xl">
                  <div
                    className="flex items-center justify-between text-sm py-2 border-b !border-[var(--primary-color)]"
                  >
                    <span
                      // className="cursor-pointer hover:underline"
                      // onClick={() => window.open(attachmentUrl, "_blank")}
                    >
                      📎 {attachmentName}
                    </span>

                    <IconButton
                      className="bg_danger"
                      size="small"
                      onClick={removeAttachment}
                    >
                      <FaTrash />
                    </IconButton>
                  </div>
                </div>
              )}
            </Box>

            <Typography className="text_primary text-xl col-span-2">User Trainings</Typography>

            <Autocomplete
              className="col-span-2"
              options={(users || []).map((user) => ({ label: user.username || user.name, value: user.id }))}
              value={selectedUser}
              getOptionLabel={(option) => option.label}
              isOptionEqualToValue={(opt, val) => opt.value === val.value}
              onChange={(e, value) => setSelectedUser(value)}
              renderInput={(params) => (
                <TextField {...params} label="Select User" variant="outlined" fullWidth />
              )}
            />

            <TextField
              label="Training Date"
              type="date"
              value={trainingDate}
              onChange={(e) => setTrainingDate(e.target.value)}
              fullWidth
              className="col-span-2"
              InputLabelProps={{ shrink: true }}
            />

            <TextField
              label="Expiry Date"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              fullWidth
              className="col-span-2"
              InputLabelProps={{ shrink: true }}
            />

            <Button
              variant="outlined"
              startIcon={<FaPlus />}
              color="primary"
              onClick={addUserTraining}
              className="col-span-2"
            >
              Add User Training
            </Button>

            {userTrainings.length > 0 && (
              <TableContainer component={Paper} variant="outlined" className="col-span-2">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>User</TableCell>
                      <TableCell>Training Date</TableCell>
                      <TableCell>Expiry Date</TableCell>
                      <TableCell>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {userTrainings.map((ut, index) => (
                      <TableRow key={index}>
                        {console.log(ut)}
                        <TableCell>{ut.user?.label || `User ${ut.user_id}`}</TableCell>
                        <TableCell>{ut.training_date}</TableCell>
                        <TableCell>{ut.expiry_date}</TableCell>
                        <TableCell>
                          <IconButton
                            className="bg_danger"
                            size="small"
                            onClick={() => removeUserTraining(index)}
                          >
                            <FaTrash />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </div>

          <Box mt={2} className="flex justify-end gap-3">
            <button className="btn_outline_primary" type="button" onClick={() => onHide && onHide()}>
              Cancel
            </button>
            <button className="btn_primary" type="submit" disabled={saving}>
              {saving ? <CircularProgress color="white" size={24} /> : "Submit"}
            </button>
          </Box>
        </Box>
      </div>
    </div>
  );
};

export default TrainingsModal;
