import React, { useEffect, useState } from "react";
import {
  Box,
  TextField,
  Typography,
  Checkbox,
  FormControlLabel,
  CircularProgress,
  InputAdornment,
  IconButton,
  Autocomplete,
} from "@mui/material";
import { RxCross1 } from "react-icons/rx";
import { MdOutlineRemoveRedEye } from "react-icons/md";
import { IoEyeOff } from "react-icons/io5";
import { useFormik } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import apiClient from "../../api/apiClient";
import { extractErrorMessage } from "../../modules/helpers";

const ManageUsersModal = ({
  show,
  onHide,
  modalMode = "add",
  data,
  fetchData,
}) => {
  const initialState = {
    // username: data?.username || "",
    email: data?.email || "",
    password: "",
    name: data?.name || "",
    idle_time: data?.idle_time || "",
    dob: data?.dob || null,
    phone_number: data?.phone_number || "",
    address: data?.address || "",
    is_active: modalMode == "add" ? true : data?.is_active,
    two_factor_enabled:
      modalMode === "add" ? false : data?.two_factor_enabled || false,
    signature: null,
    signaturePreview: data?.signature || "",
  };

  // Get yesterday's date to exclude today
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);

  const [availableGroups, setAvailableGroups] = useState([]);
  const [availableRoles, setAvailableRoles] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [selectedRoles, setSelectedRoles] = useState([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [passwordMinLength, setPasswordMinLength] = useState(null);

  const minPasswordLength = Number.isFinite(passwordMinLength) && passwordMinLength > 0 ? passwordMinLength : 0;

  const validationSchema = Yup.object().shape({
    // username: Yup.string().required("Username is required"),
    email: Yup.string().email("Invalid email").required("Email is required"),
    password:
      modalMode === "add"
        ? Yup.string()
            .required("Password is required")
            .test(
              "min-password-length",
              `Password must be at least ${minPasswordLength} characters`,
              (value) => {
                if (!value) return false;
                return value.length >= minPasswordLength;
              }
            )
        : Yup.string().nullable(),
    name: Yup.string().required("Full name is required"),
    idle_time: Yup.number(),
    dob: Yup.date().nullable(),
    phone_number: Yup.string(),
    address: Yup.string(),
    is_active: Yup.boolean(),
    two_factor_enabled: Yup.boolean(),
    // signature is optional
    signature: Yup.mixed()
      .nullable()
      .test(
        "fileSize",
        "Signature must be less than 2MB",
        (value) => !value || (value && value.size <= 2 * 1024 * 1024)
      )
      .test(
        "fileType",
        "Only image files are allowed",
        (value) =>
          !value ||
          (value && ["image/png", "image/jpeg", "image/jpg", "image/gif"].includes(value.type))
      ),
  });

  useEffect(() => {
    if (!show) return;

    const fetchOptions = async () => {
      setLoadingOptions(true);
      try {
        const [groupsResponse, rolesResponse, configsResponse] = await Promise.all([
          apiClient.get("user-groups/?all=true"),
          apiClient.get("roles/?all=true"),
          apiClient.get("configs/"),
        ]);

        if (groupsResponse.ok) {
          setAvailableGroups(Array.isArray(groupsResponse.data) ? groupsResponse.data : []);
        }

        if (rolesResponse.ok) {
          setAvailableRoles(Array.isArray(rolesResponse.data) ? rolesResponse.data : []);
        }

        if (configsResponse.ok) {
          const configs = Array.isArray(configsResponse.data) ? configsResponse.data : [];
          const passwordConfig = configs.find((config) => config?.key === "min_password_length");
          const parsedLength = Number(passwordConfig?.value ?? "");
          setPasswordMinLength(Number.isFinite(parsedLength) && parsedLength > 0 ? parsedLength : null);
        } else {
          setPasswordMinLength(null);
        }
      } catch (error) {
        console.error(error?.message || "Failed to fetch role/group options");
        setPasswordMinLength(null);
      } finally {
        setLoadingOptions(false);
      }
    };

    fetchOptions();
  }, [show]);

  useEffect(() => {
    if (!show) return;

    if (Array.isArray(data?.user_groups)) {
      const selected = data.user_groups
        .map((groupValue) =>
          availableGroups.find(
            (group) => group.name === groupValue || group.id === groupValue
          ) || {
            id: groupValue,
            name: String(groupValue),
          }
        );
      setSelectedGroups(selected);
    } else {
      setSelectedGroups([]);
    }

    if (Array.isArray(data?.roles)) {
      const selected = data.roles
        .map((role) =>
          availableRoles.find((available) => available.id === role.id) || {
            id: role.id,
            name: role.name,
          }
        );
      setSelectedRoles(selected);
    } else {
      setSelectedRoles([]);
    }
  }, [show, data, availableGroups, availableRoles]);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: initialState,
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);
        let response;

        const payloadData = {
          ...values,
          user_group_ids: selectedGroups.map((group) => group.id || group.value || group),
          role_ids: selectedRoles.map((role) => role.id || role.value || role),
        };

        const buildPayload = () => {
          const payload = { ...payloadData };
          if (!payload.password) delete payload.password;
          delete payload.signaturePreview; // exclude preview helper
          if (!payload.signature) delete payload.signature; // don't send when not provided

          if (payload.signature instanceof File) {
            const formData = new FormData();
            Object.entries(payload).forEach(([key, val]) => {
              if (val === undefined || val === null) return;
              if (Array.isArray(val)) {
                val.forEach((item) => formData.append(`${key}[]`, item));
              } else if (key === "signature") {
                formData.append("signature", val);
              } else {
                formData.append(key, val);
              }
            });
            return formData;
          }

          return payload;
        };

        const payload = buildPayload();

        if (modalMode === "add") {
          response = await apiClient.post("users/", payload);
        } else {
          response = await apiClient.patch(`users/${data?.id}/`, payload);
        }

        if (!response.ok) {
          if (response?.problem === "NETWORK_ERROR") {
            toast.error("Please check your network connection");
            return;
          }
          const backendErrors = response.data;
          if (backendErrors) {
            Object.keys(backendErrors).forEach((key) => {
              // Join array errors into a single string
              const errorMessage = Array.isArray(backendErrors[key])
                ? backendErrors[key].join(" ")
                : backendErrors[key];

              formik.setFieldError(key, errorMessage);
            });
          }
          const errorMessage = extractErrorMessage(response?.data);
          toast.error(errorMessage);
          return;
        }

        toast.success(
          `User ${modalMode === "add" ? "added" : "updated"} successfully`
        );
        onHide();
        fetchData();
      } catch (error) {
        toast.error(error?.message || "Unexpected error occurred");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const { handleSubmit, handleChange, values, errors, touched, setFieldValue } = formik;
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg p-6 w-full max-w-[700px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center">
          <Typography variant="h5" className="text_primary">
            {modalMode === "add" ? "Add New User" : "Edit User"}
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer" onClick={onHide} />
        </div>

        {/* Form */}
        <Box
          component="form"
          onSubmit={handleSubmit}
          noValidate
          className="mt-4"
          encType="multipart/form-data"
        >
          <div className="grid grid-cols-2 gap-4 max-h-[calc(100vh-200px)] overflow-auto py-3 border-t border-b border-gray-200">
            {/* Full Name */}
            <TextField
              name="name"
              label="Full Name *"
              variant="outlined"
              fullWidth
              value={values.name}
              onChange={handleChange}
              error={touched.name && Boolean(errors.name)}
              helperText={touched.name && errors.name}
            />

            {/* Active */}
            <FormControlLabel
              control={
                <Checkbox
                  name="is_active"
                  checked={values.is_active}
                  onChange={handleChange}
                />
              }
              label="Active"
            />

            {/* Two Factor Authentication */}
            <FormControlLabel
            disabled
              control={
                <Checkbox
                  name="two_factor_enabled"
                  checked={values.two_factor_enabled}
                  onChange={handleChange}
                />
              }
              label="Two Factor Enabled"
            />

            {/* Username */}
            {/* <TextField
              name="username"
              label="User Name"
              variant="outlined"
              fullWidth
              value={values.username}
              onChange={handleChange}
              error={touched.username && Boolean(errors.username)}
              helperText={touched.username && errors.username}
            /> */}

            {/* Password */}
            {/* {modalMode === "add" && ( */}
              <TextField
                name="password"
                label={modalMode === "add" ? "Password *" : "Password"}
                type={showPassword ? "text" : "password"}
                variant="outlined"
                fullWidth
                value={values.password}
                onChange={handleChange}
                error={touched.password && Boolean(errors.password)}
                helperText={touched.password && errors.password}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        aria-label="toggle password visibility"
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                      >
                        {showPassword ? <IoEyeOff /> : <MdOutlineRemoveRedEye />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            {/* )} */}

            {/* Idle Time */}
            <TextField
              name="idle_time"
              type="number"
              label="Idle Time (20 mins) *"
              variant="outlined"
              fullWidth
              value={values.idle_time}
              onChange={handleChange}
              error={touched.idle_time && Boolean(errors.idle_time)}
              helperText={touched.idle_time && errors.idle_time}
            />

            {/* Date of Birth */}
            <TextField
              name="dob"
              label="Date of Birth"
              type="date"
              InputLabelProps={{ shrink: true }}
              variant="outlined"
              fullWidth
              value={values.dob}
              onChange={handleChange}
              error={touched.dob && Boolean(errors.dob)}
              helperText={touched.dob && errors.dob}
              inputProps={{
                max: yesterday.toISOString().split("T")[0], // Restrict to yesterday
              }}
            />

            {/* Email */}
            <TextField
              name="email"
              label="Email *"
              type="email"
              variant="outlined"
              fullWidth
              value={values.email}
              onChange={handleChange}
              error={touched.email && Boolean(errors.email)}
              helperText={touched.email && errors.email}
            />

            {/* Phone Number */}
            <TextField
              name="phone_number"
              type="tel"
              label="Phone Number"
              variant="outlined"
              fullWidth
              value={values.phone_number}
              onChange={handleChange}
              error={touched.phone_number && Boolean(errors.phone_number)}
              helperText={touched.phone_number && errors.phone_number}
              placeholder="+12345678901 or +1-234-567-8901"
            />

            <Autocomplete
              multiple
              options={availableGroups}
              value={selectedGroups}
              getOptionLabel={(option) => option.name || option}
              isOptionEqualToValue={(option, value) =>
                (option.id && value.id && option.id === value.id) ||
                option.name === value.name
              }
              loading={loadingOptions}
              onChange={(_, value) => setSelectedGroups(value)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="User Groups"
                  variant="outlined"
                  helperText="Assign groups to this user"
                />
              )}
            />

            <Autocomplete
              multiple
              options={availableRoles}
              value={selectedRoles}
              getOptionLabel={(option) => option.name || option}
              isOptionEqualToValue={(option, value) =>
                option.id === value.id
              }
              loading={loadingOptions}
              onChange={(_, value) => setSelectedRoles(value)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Roles"
                  variant="outlined"
                  helperText="Assign roles to this user"
                />
              )}
            />

            {/* Address */}
            <TextField
              className="col-span-2"
              name="address"
              label="Address"
              multiline
              rows={3}
              variant="outlined"
              fullWidth
              value={values.address}
              onChange={handleChange}
              error={touched.address && Boolean(errors.address)}
              helperText={touched.address && errors.address}
            />

            {/* Signature (image) */}
            <div className="col-span-2">
              <Typography variant="subtitle2" className="mb-1">
                Signature (image) (optional)
              </Typography>
              <TextField
                type="file"
                name="signature"
                inputProps={{ accept: "image/*" }}
                onChange={(e) => {
                  const file = e.currentTarget.files && e.currentTarget.files[0];
                  setFieldValue("signature", file || null);
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = () => setFieldValue("signaturePreview", reader.result);
                    reader.readAsDataURL(file);
                  } else {
                    setFieldValue("signaturePreview", data?.signature || "");
                  }
                }}
                error={touched.signature && Boolean(errors.signature)}
                helperText={touched.signature && errors.signature}
                fullWidth
              />

              {(values.signaturePreview || (modalMode === "edit" && data?.signature)) && (
                <div className="mt-2">
                  <img
                    src={values.signaturePreview || data?.signature}
                    alt="Signature preview"
                    className="max-h-32 rounded border"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <Box mt={2} className="flex justify-end gap-3">
            <button
              className="btn_outline_primary"
              type="button"
              onClick={onHide}
            >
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

export default ManageUsersModal;
