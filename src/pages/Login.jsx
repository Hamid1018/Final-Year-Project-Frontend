import React, { useState } from "react";
import logo from "../assets/logo.png";
import leboratory from "../assets/leboratory.png";
import { useNavigate } from "react-router-dom";
import { IoMailOutline } from "react-icons/io5";
import { MdOutlineRemoveRedEye } from "react-icons/md";
import { IoEyeOff } from "react-icons/io5";
import * as Yup from "yup";
import { useFormik } from "formik";
import apiClient from "../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../modules/helpers";
import { login } from "../redux/authSlice";
import { useDispatch } from "react-redux";
import FormHelperText from "@mui/material/FormHelperText";
import CircularProgress from "@mui/material/CircularProgress";
import badael_logo from "../assets/badael_logo.png";

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [showPassword, setShowPassword] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [sessionId, setSessionId] = useState(null);
  const [showRoleSelection, setShowRoleSelection] = useState(false);
  const [loginResponse, setLoginResponse] = useState(null);

  const validationSchema = Yup.object().shape({
    email: Yup.string().email("Invalid email address").when("step", {
      is: "1",
      then: (schema) => schema.required("Email is required"),
    }),
    password: Yup.string().when("step", {
      is: "1",
      then: (schema) => schema.required("Password is required"),
    }),
    otp: Yup.string().when("step", {
      is: "2",
      then: (schema) => schema.required("OTP is required").length(6, "OTP must be 6 digits"),
    }),
  });

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      email: "",
      password: "",
      otp: "",
    },
    validationSchema,
    onSubmit: async (values, { setSubmitting }) => {
      try {
        setSubmitting(true);

        if (currentStep === 1) {
          const payload = {
            email: values.email,
            password: values.password,
          };

          const response = await apiClient.post("login/", payload);
          if (!response.ok) {
            const errorMessage = extractErrorMessage(response?.data);
            toast.error(errorMessage || "Login failed");
            return;
          }

          const data = response.data;
          if (data.requires_2fa === true) {
            setSessionId(data.session_key || data.session_id);
            setCurrentStep(2);
            toast.success("OTP required. Enter the code from your authenticator app.");
            return;
          }

          if (data.token && data.user) {
            setLoginResponse(data);
            const roles = data.user?.roles || [];

            if (roles.length > 1) {
              setShowRoleSelection(true);
            } else if (roles.length === 1) {
              handleRoleSelect(roles[0], data);
            } else {
              handleRoleSelect(null, data);
            }
          }

          return;
        }

        // Step 2: 2FA verification via session key header
        const verifyResponse = await apiClient.post(
          "2fa/verify/",
          { otp: values.otp, "session_key": sessionId },
        );

        if (!verifyResponse.ok) {
          const errorMessage = extractErrorMessage(verifyResponse?.data);
          toast.error(errorMessage || "OTP verification failed");
          return;
        }

        const verifyData = verifyResponse.data;
        if (verifyData.token && verifyData.user) {
          setLoginResponse(verifyData);
          const roles = verifyData.user?.roles || [];

          if (roles.length > 1) {
            setShowRoleSelection(true);
          } else if (roles.length === 1) {
            handleRoleSelect(roles[0], verifyData);
          } else {
            handleRoleSelect(null, verifyData);
          }
        }
      } catch (error) {
        toast.error("An unexpected error occurred. Please try again.");
      } finally {
        setSubmitting(false);
      }
    },
  });

  const handleRoleSelect = (role, responseData = loginResponse) => {
    if (role) {
      localStorage.setItem("selectedRole", JSON.stringify(role));
    }

    dispatch(
      login({
        isLoggedIn: true,
        token: responseData.token,
        user: responseData.user,
      })
    );

    // Reset states
    setShowRoleSelection(false);
    setLoginResponse(null);
    setCurrentStep(1);
    setSessionId(null);
    formik.resetForm();

    navigate("/dashboard", { replace: true });
  };

  return (
    <>
      <div className="grid md:grid-cols-2 w-screen h-screen bg-white">
        <div className="w-full h-screen flex flex-col items-center justify-between p-4">
          <div className="mb-10 w-full flex gap-3">
            <img src={logo} className="h-20" alt="" />
            {/* <img src={badael_logo} className="h-20" alt="" /> */}
          </div>

          <div className="w-full max-w-md">
            <div className="flex flex-col gap-6">
              <div className="text-center">
                <h2 className="text-3xl font-semibold text-black">
                  {currentStep === 1 ? "Log in to your account" : "Enter OTP"}
                </h2>
                <p className="text-black mt-1">
                  {currentStep === 1
                    ? "Welcome back! Please enter your details."
                    : "Enter the 6-digit code from your authenticator app."}
                </p>
              </div>

              <form onSubmit={formik.handleSubmit} className="flex flex-col gap-4" autoComplete="off">
                {currentStep === 1 && (
                  <div>
                    <label className="block mb-1 text-sm text-black">Email</label>
                    <div className="relative">
                      <input
                        type="email"
                        autoComplete="off"
                        placeholder="Enter your email"
                        className="ps-9 pe-3 py-2 form_control w-full text-black"
                        name="email"
                        value={formik.values.email}
                        onChange={formik.handleChange}
                      />
                      <IoMailOutline className="absolute left-3 top-3 text-black text-xl" />
                    </div>
                    {formik.submitCount > 0 && formik.errors.email && (
                      <FormHelperText error>{formik.errors.email}</FormHelperText>
                    )}
                  </div>
                )}

                {/* Password - Step 1 only */}
                {currentStep === 1 && (
                  <div>
                    <label className="block mb-1 text-sm text-black">Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        autoComplete="off"
                        placeholder="••••••••"
                        className="pe-9 ps-3 py-2 form_control w-full text-black"
                        name="password"
                        value={formik.values.password}
                        onChange={formik.handleChange}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-3 text-black text-xl hover:text-gray-500"
                      >
                        {showPassword ? <IoEyeOff /> : <MdOutlineRemoveRedEye />}
                      </button>
                    </div>
                    {formik.submitCount > 0 && formik.errors.password && (
                      <FormHelperText error>{formik.errors.password}</FormHelperText>
                    )}
                  </div>
                )}

                {/* OTP - Step 2 only */}
                {currentStep === 2 && (
                  <div>
                    <label className="block mb-1 text-sm text-black">Enter OTP</label>
                    <input
                      type="text"
                      maxLength={6}
                      autoComplete="one-time-code"
                      placeholder="123456"
                      className="ps-3 py-3 form_control w-full text-center text-2xl tracking-[8px] font-mono"
                      name="otp"
                      value={formik.values.otp}
                      onChange={formik.handleChange}
                    />
                    {formik.submitCount > 0 && formik.errors.otp && (
                      <FormHelperText error>{formik.errors.otp}</FormHelperText>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  className="btn_primary w-full mt-4"
                  disabled={formik.isSubmitting}
                >
                  {formik.isSubmitting ? (
                    <CircularProgress color="white" size={24} />
                  ) : currentStep === 1 ? (
                    "Sign in"
                  ) : (
                    "Verify OTP"
                  )}
                </button>

                {currentStep === 2 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCurrentStep(1);
                      setSessionId(null);
                      formik.setFieldValue("otp", "");
                    }}
                    className="text-sm text-black hover:text-gray-700"
                  >
                    ← Back to Login
                  </button>
                )}
              </form>
            </div>
          </div>

          <div className="h-10" />
        </div>

        <div className="hidden md:block md:h-screen">
          <img src={leboratory} className="w-full h-full object-fill" alt="Login Illustration" />
        </div>
      </div>

      {/* Role Selection Modal - Same as before */}
      {showRoleSelection && loginResponse && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4 shadow-xl">
            <div className="text-center mb-6">
              <h3 className="text-2xl font-semibold text-gray-800">Select Your Role</h3>
              <p className="text-black mt-2">Please choose a role to continue</p>
            </div>

            <div className="space-y-3">
              {loginResponse.user?.roles?.map((role) => (
                <button
                  key={role.id}
                  onClick={() => handleRoleSelect(role)}
                  className={`w-full p-4 rounded-lg border-2 text-left transition-all duration-200 hover:shadow-md ${
                    false // You can add selected state if needed
                      ? "border-blue-500 bg-blue-50"
                      : "border-gray-200 hover:border-blue-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-semibold text-gray-800">{role.name}</h4>
                      <p className="text-sm text-gray-800 mt-1">
                        {role.permissions?.length || 0} permissions
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-6">
              <button
                onClick={() => {
                  setShowRoleSelection(false);
                  setLoginResponse(null);
                  setCurrentStep(1);
                }}
                className="w-full py-3 text-gray-600 hover:text-gray-800 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Login;