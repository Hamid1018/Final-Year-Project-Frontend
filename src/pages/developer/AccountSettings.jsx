import React, { useEffect, useState } from "react";
import {
  TextField,
  Select,
  MenuItem,
  Button,
  Typography,
  InputLabel,
  FormControl,
  Avatar,
  CircularProgress,
} from "@mui/material";
import { useDispatch, useSelector } from "react-redux";
import * as Yup from "yup";
import { useFormik } from "formik";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";
import { setUser } from "../../redux/authSlice";
import PasswordUpdate from "../../components/PasswordUpdate";

const AccountSettings = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const validationSchema = Yup.object().shape({
    name: Yup.string().required("Name is required"),
    dob: Yup.date().required("Date of birth is required").max(new Date(), 'Date of birth cannot be in the future'),
    phone_number: Yup.string().required("Phone Number is required"),
    address: Yup.string().required("Address is required"),
  });

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(user?.is_2fa_enabled || false);
  const [qrCodeData, setQrCodeData] = useState(null);
  const [otp, setOtp] = useState("");
  const [setupLoading, setSetupLoading] = useState(false);
  const [enableLoading, setEnableLoading] = useState(false);
  const [disableLoading, setDisableLoading] = useState(false);

  useEffect(() => {
    setTwoFactorEnabled(user?.is_2fa_enabled || false);
  }, [user?.is_2fa_enabled]);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      name: user.name || "",
      dob: user.dob || "",
      phone_number: user.phone_number || "",
      address: user.address || "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);

        let response;

        response = await apiClient.patch(`profile/`, values);

        if (!response.ok) {
          if (response?.problem === "NETWORK_ERROR") {
            toast.error("Please check your network connection");
            return;
          }
          const backendErrors = response.data;
          if (backendErrors) {
            Object.keys(backendErrors).forEach((key) => {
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
        dispatch(setUser(response.data));
        toast.success(`Profile updated successfully`);
      } catch (err) {
        toast.error(err.message || "Something went wrong");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const formatQrCodeData = (data) => {
    if (!data) return null;
    if (data.startsWith("data:image") || data.startsWith("http")) {
      return data;
    }
    return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(data)}`;
  };

  const handle2FASetup = async () => {
    setSetupLoading(true);
    try {
      const response = await apiClient.get("2fa/setup/");
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(response?.data));
        }
        return;
      }
      const data = response.data;
      const qr =
        typeof data === "string"
          ? data
          : data?.image_url || data?.qr_code || data?.qrcode || data?.otp_auth_url || data?.data || null;
      if (!qr) {
        toast.error("Could not load QR code. Please try again.");
        return;
      }
      setQrCodeData(qr);
      toast.success("Scan the QR code with your authenticator app and enter the one-time code below.");
    } catch (err) {
      toast.error(err.message || "Failed to create 2FA setup.");
    } finally {
      setSetupLoading(false);
    }
  };

  const handle2FAEnable = async () => {
    if (!otp.trim()) {
      toast.error("Please enter the 6-digit code from your authenticator app.");
      return;
    }

    setEnableLoading(true);
    try {
      const response = await apiClient.post("2fa/enable/", { otp: otp.trim() });
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(response?.data));
        }
        return;
      }
      setTwoFactorEnabled(true);
      setQrCodeData(null);
      setOtp("");
      dispatch(setUser({ ...user, is_2fa_enabled: true }));
      toast.success("Two factor authentication enabled successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to enable 2FA.");
    } finally {
      setEnableLoading(false);
    }
  };

  const handle2FADisable = async () => {
    setDisableLoading(true);
    try {
      const response = await apiClient.post("2fa/disable/");
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
        } else {
          toast.error(extractErrorMessage(response?.data));
        }
        return;
      }
      setTwoFactorEnabled(false);
      setQrCodeData(null);
      setOtp("");
      dispatch(setUser({ ...user, is_2fa_enabled: false }));
      toast.success("Two factor authentication disabled successfully.");
    } catch (err) {
      toast.error(err.message || "Failed to disable 2FA.");
    } finally {
      setDisableLoading(false);
    }
  };

  const qrImageUrl = formatQrCodeData(qrCodeData);

  return (
    <div className="py-3">
      <Typography variant="h4" gutterBottom className="mb-6">
        Account Settings
      </Typography>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-2xl shadow-md">
        {/* Profile Picture Upload */}

        {/* Full Name */}
        <div>
          <TextField
            fullWidth
            label="Full Name"
            name="name"
            value={formik.values.name}
            onChange={formik.handleChange}
            error={formik.touched.name && Boolean(formik.errors.name)}
            helperText={formik.touched.name && formik.errors.name}
            variant="outlined"
          />
        </div>

        {/* Email */}
        <div>
          <TextField
            fullWidth
            disabled
            label="Email"
            name="email"
            type="email"
            value={user.email}
            // onChange={formik.handleChange}
            // error={formik.touched.email && Boolean(formik.errors.email)}
            // helperText={formik.touched.email && formik.errors.email}
            variant="outlined"
          />
        </div>

        {/* Date of Birth */}
        <div>
          <TextField
            fullWidth
            label="Date of Birth"
            type="date"
            InputLabelProps={{ shrink: true }}
            name="dob"
            value={formik.values.dob}
            onChange={formik.handleChange}
            error={formik.touched.dob && Boolean(formik.errors.dob)}
            helperText={formik.touched.dob && formik.errors.dob}
            variant="outlined"
            inputProps={{
                max: new Date().toISOString().split('T')[0] // Optional: HTML5 validation
            }}
          />
        </div>

        {/* Phone Number */}
        <div>
          <TextField
            fullWidth
            type="tel"
            label="Phone Number"
            name="phone_number"
            value={formik.values.phone_number}
            onChange={formik.handleChange}
            error={
              formik.touched.phone_number && Boolean(formik.errors.phone_number)
            }
            helperText={
              formik.touched.phone_number && formik.errors.phone_number
            }
            variant="outlined"
          />
        </div>

        {/* Address */}
        <div className="md:col-span-2">
          <TextField
            fullWidth
            label="Address"
            name="address"
            value={formik.values.address}
            onChange={formik.handleChange}
            error={formik.touched.address && Boolean(formik.errors.address)}
            helperText={formik.touched.address && formik.errors.address}
            variant="outlined"
            multiline
            rows={3}
          />
        </div>

        {/* Role */}
        {/* <div className="md:col-span-2">
          <FormControl fullWidth>
            <InputLabel>Role</InputLabel>
            <Select
              name="role"
              value={formData.role}
              onChange={handleChange}
              label="Role"
            >
              <MenuItem value="User">User</MenuItem>
              <MenuItem value="Admin">Admin</MenuItem>
            </Select>
          </FormControl>
        </div> */}

        {/* Submit Button */}
        <div className="md:col-span-2">
          <div className="flex justify-end gap-4">
            <button className="btn btn_outline">Cancel</button>
            <button
              className="btn btn_primary"
              onClick={() => formik.handleSubmit()}
              disabled={formik.isSubmitting}
            >
              {formik.isSubmitting ? (
                <CircularProgress color="white" size={24} />
              ) : (
                "Submit"
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 bg-white p-6 rounded-2xl shadow-md">
        <Typography variant="h5" gutterBottom>
          Two Factor Authentication
        </Typography>
        <Typography variant="body2" className="mb-4 text-gray-600">
          {twoFactorEnabled
            ? "2FA is currently enabled for your account. You can disable it below."
            : "2FA is currently disabled. Set it up to add an extra layer of security to your account."}
        </Typography>

        <div className="grid grid-cols-1 gap-4">
          {!twoFactorEnabled && (
            <div className="flex flex-col gap-3">
              <Button
                variant="contained"
                color="primary"
                onClick={handle2FASetup}
                disabled={setupLoading}
              >
                {setupLoading ? "Loading QR code..." : "Generate QR Code"}
              </Button>

              {qrImageUrl && (
                <div className="flex flex-col items-center gap-3">
                  <img
                    src={qrImageUrl}
                    alt="2FA QR code"
                    className="max-w-[220px] mx-auto rounded-lg border"
                  />
                  <Typography variant="body2" className="text-gray-700 text-center">
                    Scan this QR code with your authenticator app, then enter the 6-digit code below.
                  </Typography>
                </div>
              )}

              {qrImageUrl && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <TextField
                    label="Authenticator Code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    variant="outlined"
                    fullWidth
                  />
                  <Button
                    variant="contained"
                    color="success"
                    onClick={handle2FAEnable}
                    disabled={enableLoading}
                  >
                    {enableLoading ? "Enabling..." : "Enable 2FA"}
                  </Button>
                </div>
              )}
            </div>
          )}

          {twoFactorEnabled && (
            <div className="flex flex-col gap-3">
              <Button
                variant="contained"
                color="error"
                onClick={handle2FADisable}
                disabled={disableLoading}
              >
                {disableLoading ? "Disabling..." : "Disable 2FA"}
              </Button>
            </div>
          )}
        </div>
      </div>

      <PasswordUpdate />
    </div>
  );
};

export default AccountSettings;
