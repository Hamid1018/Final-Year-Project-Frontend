import React from "react";
import { RxCross1 } from "react-icons/rx";
import {
  Typography,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Divider,
} from "@mui/material";
import { formatDate } from "../../modules/helpers";

const PreparationViewModal = ({ show, onHide, data }) => {
  if (!show) return null;

  const typeMap = {
    MPA: "Phase A",
    MPB: "Phase B",
    MPC: "Phase C",
    MPS: "Solvent",
  };
  const subMap = {
    PSS: "Solvent Solution",
    NSS: "Nicotine Standard",
  };

  const reports = data?.reports || [];

  return (
    <div
      className="fixed inset-0 bg-gray-800/10 backdrop-blur-sm flex items-center justify-center z-1100"
      onClick={onHide}
    >
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-[800px] min-w-[300px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center bg_primary p-6 rounded-t-lg">
          <Typography variant="h5" className="text-white">
            Preparation Details
          </Typography>
          <RxCross1 className="text-2xl cursor-pointer text-white" onClick={onHide} />
        </div>

        <div className="p-6 max-h-[calc(100vh-200px)] overflow-auto">
          {/* Main ID and Header Card */}
          <div className="bg_primary text-white rounded-lg p-4 flex justify-between gap-4 flex-wrap items-center mb-6">
            <h2 className="text-xl font-bold">Main Prep ID: {data?.prep_id || "N/A"}</h2>
            <span className="bg_success text-white font-semibold px-3 py-1 rounded-xl text-sm uppercase">
              {data?.unique_id || "N/A"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="flex flex-col">
              <span className="text_primary font-medium">Initiated On</span>
              <span className="font-semibold">{formatDate(data?.created_at, "MMM DD, YYYY")}</span>
            </div>
            <div className="flex flex-col text-right">
              <span className="text_primary font-medium">Preparation Expiry</span>
              <span className="font-semibold">{formatDate(data?.expiry_date, "MMM DD, YYYY")}</span>
            </div>
          </div>

          {/* Reports History Table */}
          <Typography variant="h6" className="text_primary mb-3">
            Preparation Reports ({reports.length})
          </Typography>
          
          <TableContainer component={Paper} variant="outlined" className="mb-6">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>#</TableCell>
                  <TableCell>Sub Prep ID</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Sub-Type</TableCell>
                  <TableCell>Volume</TableCell>
                  <TableCell>pH</TableCell>
                  <TableCell>Expiry Date</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {reports.length > 0 ? (
                  reports.map((report, index) => (
                    <TableRow key={report.id || index}>
                      <TableCell>{index + 1}</TableCell>
                      <TableCell>{report.prep_id || "-"}</TableCell>
                      <TableCell>{typeMap[report.prep_type] || report.prep_type}</TableCell>
                      <TableCell>{report.prep_sub_type ? subMap[report.prep_sub_type] || report.prep_sub_type : "-"}</TableCell>
                      <TableCell>{report.volume_prepared || "-"}</TableCell>
                      <TableCell>{report.pH_reading || "-"}</TableCell>
                      <TableCell>{formatDate(report.expiry_date, "MMM DD, YYYY")}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} align="center" className="py-4">No reports recorded.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {/* HTML Details Content */}
          {data?.details && (
            <>
              <Divider className="mb-4" />
              <Typography variant="h6" className="text_primary mb-2">Instructions / Details</Typography>
              <div 
                className="border p-4 rounded bg-gray-50 prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: data.details }}
              />
            </>
          )}
        </div>

        {/* Footer Actions */}
        <Box className="p-4 border-t flex justify-end">
          <button className="btn_primary px-8" onClick={onHide}>
            Close
          </button>
        </Box>
      </div>
    </div>
  );
};

export default PreparationViewModal;