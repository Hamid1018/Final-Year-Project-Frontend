import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage, formatDate } from "../../modules/helpers";
import LoadingOverlay from "../../mui/LoadingOverlay";
import { Box, Typography, Paper, Divider, Grid, Button, TextField, CircularProgress } from "@mui/material";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";

const formatValue = (value) => (value === null || value === undefined || value === "" ? "N/A" : value);

const InspectionDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [decision, setDecision] = useState("");
  const [acceptedQuantity, setAcceptedQuantity] = useState("");
  const [updating, setUpdating] = useState(false);

  const fetchDetails = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`inspections/${id}/`);
      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data) || "Failed to load details");
        return;
      }
      setData(response.data);
    } catch (error) {
      toast.error(error?.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateAcceptance = async () => {
    // if (!decision) {
    //   toast.warning("Please select a decision first");
    //   return;
    // }

    // const payload = { decision };
    // if (decision === "partial") {
    //   if (!acceptedQuantity || acceptedQuantity <= 0) {
    //     toast.warning("Please enter a valid accepted quantity");
    //     return;
    //   }
    //   payload.accepted_quantity = Number(acceptedQuantity);
    // }

    setUpdating(true);
    try {
      const response = await apiClient.post(`inspections/${id}/approve/`);
      if (!response.ok) {
        toast.error(extractErrorMessage(response?.data) || "Update failed");
        return;
      }
      toast.success("Inspection decision updated successfully");
      fetchDetails();
      setDecision("");
      setAcceptedQuantity("");
    } catch (error) {
      toast.error(error?.message || "An unexpected error occurred");
    } finally {
      setUpdating(false);
    }
  };

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const InfoRow = ({
  label,
  value,
  isBoolean,
  span = 6, // default = 50%
  renderValue,
}) => (
  <Box
    sx={{
      gridColumn: {
        xs: "span 12", // mobile full width
        md: `span ${span}`,
      },
      minWidth: 0,
    }}
  >
    <Typography
      variant="body2"
      sx={{
        color: "#475569",
        fontSize: "0.9rem",
        lineHeight: 1,
        mb: 0.4,
      }}
    >
      {label}
    </Typography>

    <Box
      sx={{
        color: "#00112f",
        fontSize: "1.25rem",
        lineHeight: 1.05,
        wordBreak: "break-word",
      }}
    >
      {renderValue
        ? renderValue(value)
        : isBoolean
          ? value
            ? "Yes"
            : "No"
          : formatValue(value)}
    </Box>
  </Box>
);

  const SectionHeading = ({ children, span = 12 }) => (
    <Box sx={{ gridColumn: { xs: "span 12", md: `span ${span}` }, alignSelf: "center", minWidth: 0 }}>
      <h3 className="font-bold text-2xl">{children}</h3>
    </Box>
  );

  return (
    <Box p={2} sx={{ backgroundColor: "#f8fafc", minHeight: "100vh" }}>
      {loading && <LoadingOverlay />}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Typography variant="h4" className="text_primary" sx={{ fontWeight: 700 }}>
          Inspection Details
        </Typography>
        <button className="btn btn_primary" onClick={() => navigate(-1)}>
          Back
        </button>
      </Box>

      {data && (
        <Paper elevation={0} sx={{ p: 3, borderRadius: "8px", boxShadow: "none", borderTop: "1px solid #e5e7eb" }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
              columnGap: 3,
              rowGap: 4,
              alignItems: "end",
            }}
          >
            <InfoRow label="Incoming Material Sample Inspection Sheet No" value={data.inspection_sheet_no} />
            <InfoRow label="Material Type" value={data.material_type} />
            <InfoRow label="Material/Product" value={data.material_name || data.material} />
            <InfoRow label="Sampling Type" value={data.sampling_type} />
            <InfoRow label="Total Qty Received" value={data.received_total_number} span={3} />
            <InfoRow label="GRN Number" value={data.grn_number} span={3} />
            <InfoRow label="Vendor Lot Number" value={data.vendor_lot_number} span={3} />
            {data.sampling_type === "high_risk" && (
              <InfoRow label="High Risk Reason" value={data.high_risk_reason} span={3} />
            )}

            <SectionHeading span={12}>A- Supplier Label Information And Shipment Inspection</SectionHeading>
            <InfoRow label="Clarity" value={data.clarity === 'clear' ? "Clear" : "Not Clear"} />
            <InfoRow label="Leakage / Contamination" value={data.leakage_contamination} />
            <InfoRow label="Item Description" value={data.item_description} />
            <InfoRow label="Outer Packaging Condition" value={data.outer_packaging_condition} />
            <InfoRow label="Supplier Name" value={data.supplier_name} />
            <InfoRow label="Container Sealing / Closure" value={data.container_sealing_closure} />
            <InfoRow label="Supplier Lot Number" value={data.supplier_lot_number} />
            <InfoRow label="Material Visual Appearance" value={data.material_visual_appearance} />
            <InfoRow label="Manufacturing Date" value={data.manufacturing_date} />
            <InfoRow label="MSDS / SDS" value={data.msds_sds} />
            <InfoRow label="Expiry Date" value={data.expiry_date} />
            <InfoRow label="COA" value={data.coa} />

            <SectionHeading span={12}>B- Sampling Information</SectionHeading>
            <InfoRow label="Sampling Level Applied" value={data.sampling_level_applied}  span={12} />
            <InfoRow label="No. of Pallets to be Opened" value={data.number_of_containers_to_be_opened} />
            <InfoRow label="No. of Cartons to be Opened" value={data.no_of_cartons_to_be_opened} />
            <InfoRow label="Analytical Sampled Quantity" value={data.sampled_quantity} span={4} />
            <InfoRow label="Retain Sample Quantity" value={data.retain_sample_quantity} span={4} />
            <InfoRow label="Sampled By (initial)" value={data.sampled_by} span={4} />
            <InfoRow label="Container Sealed After Sampling" value={data.container_sealed_after_sampling} isBoolean />
            <InfoRow label="Container Labeled After Sealed" value={data.container_labeled_after_sealed} isBoolean />

            <SectionHeading span={12}>C- Decision / Disposition</SectionHeading>
            <InfoRow label="Checked By" value={data.checked_by} />
            <InfoRow label="Checked Sign Date" value={formatDate(data.checked_sign_date, "MMM DD, YYYY")} />
            <InfoRow label="Approved By" value={data.approved_by} />
            <InfoRow label="Approved Sign Date" value={formatDate(data.approved_sign_date, "MMM DD, YYYY")} />
            <InfoRow label="Final Decision" value={data.decision || data.status} />
            <InfoRow label="Accepted Quantity" value={data.accepted_quantity} />
            <InfoRow
              label="Generated Report"
              value={data.generated_report_url}
              span={6}
              renderValue={(url) =>
                url ? (
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<PictureAsPdfIcon />}
                    onClick={() => window.open(url, "_blank", "noopener,noreferrer")}
                    sx={{ borderRadius: "8px", textTransform: "none", px: 1.5 }}
                  >
                    Open PDF
                  </Button>
                ) : (
                  "N/A"
                )
              }
            />
          </Box>

          <Box mt={6}>
            <Typography variant="h6" gutterBottom sx={{ fontWeight: 800, color: "#1e293b", display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
              <Box sx={{ width: 4, height: 24, bgcolor: '#274b4a', borderRadius: 10 }} />
              Decision & Status Update
            </Typography>
            <Divider sx={{ mb: 4 }} />
            <Box sx={{ p: 3, bgcolor: '#f8fafc', borderRadius: '16px', border: '1px dashed #cbd5e1' }}>
              <Grid container spacing={3} alignItems="center">
                {/* <Grid item xs={12} md={6}>
                  <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                    {['accepted', 'rejected', 'partial'].map((opt) => (
                      <Button 
                        key={opt}
                        variant={decision === opt ? 'contained' : 'outlined'} 
                        color={opt === 'accepted' ? 'success' : opt === 'rejected' ? 'error' : 'warning'} 
                        onClick={() => setDecision(opt)}
                        sx={{ borderRadius: '10px', px: 3, fontWeight: 700, textTransform: 'capitalize' }}
                      >
                        {opt}
                      </Button>
                    ))}
                  </Box>
                </Grid> */}
                {/* {decision === 'partial' && (
                  <Grid item xs={12} md={3}>
                    <TextField label="Accepted Quantity" type="number" size="small" fullWidth value={acceptedQuantity} onChange={(e) => setAcceptedQuantity(e.target.value)} />
                  </Grid>
                )} */}
                <Grid item xs={12} md={decision === 'partial' ? 3 : 6} textAlign="right">
                  <Button
                    variant="contained"
                    // disabled={!decision || updating}
                    onClick={handleUpdateAcceptance}
                    sx={{ bgcolor: '#274b4a', '&:hover': { bgcolor: '#1a3231' }, borderRadius: '10px', px: 4, py: 1, fontWeight: 700 }}
                  >
                    {updating ? <CircularProgress size={24} color="inherit" /> : "Approve "}
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </Box>
        </Paper>
      )}
    </Box>
  );
};

export default InspectionDetails;