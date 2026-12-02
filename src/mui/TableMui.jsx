import React from "react";
import { DataGrid } from "@mui/x-data-grid";
import { Box } from "@mui/material";

const TableMui = ({
  rows = [],
  columns = [],
  checkboxSelection = false,
  loading = false,
  onSelectionModelChange,
  autoHeight = true,
  getRowId = (row) => row.id || row.analysis_id,
  // Server-side pagination props
  rowCount = 0,
  paginationModel,
  onPaginationModelChange,
  paginationMode = "client",
  pageSizeOptions = [10, 25, 50, 100],
  ...rest
}) => {
  const orderedColumns = React.useMemo(() => {
    const cols = [...columns];
    const actionIndex = cols.findIndex((c) => c.field === "actions");
    if (actionIndex !== -1) {
      const [actionCol] = cols.splice(actionIndex, 1); // remove actions
      cols.splice(1, 0, actionCol); // insert after first column
    }
    return cols;
  }, [columns]);

  return (
    <Box sx={{ width: "100%", height: "100%", flex: 1 }}>
      <DataGrid
        rows={rows}
        columns={orderedColumns}
        checkboxSelection={checkboxSelection}
        loading={loading}
        onSelectionModelChange={onSelectionModelChange}
        autoHeight={autoHeight}
        disableRowSelectionOnClick
        getRowId={getRowId}
        rowSpacingType="border"
        paginationMode={paginationMode}
        rowCount={rowCount}
        paginationModel={paginationModel}
        onPaginationModelChange={onPaginationModelChange}
        pageSizeOptions={pageSizeOptions}
        {...rest}
        sx={{
          "& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within": {
            outline: "none",
          },
          "& .MuiDataGrid-columnHeader": {
            backgroundColor: "var(--primary-color)",
            color: "white !important",
            fontWeight: "bold",
          },
          "& .MuiDataGrid-sortIcon, & .MuiDataGrid-menuIconButton": {
            color: "white !important",
          },
          "& .MuiDataGrid-columnHeaderTitleContainerContent .MuiCheckbox-colorPrimary": {
            color: "white !important",
          },
        }}
      />
    </Box>
  );
};

export default TableMui;
