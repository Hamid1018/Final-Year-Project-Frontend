import React from "react";
import { Box, Pagination, PaginationItem } from "@mui/material";
import { GrLinkNext, GrLinkPrevious } from "react-icons/gr";

const Paginate = ({ count = 50, limit = 10, onChange, defaultNumber }) => {
  if (count == 0) return;
  return (
    <Box display="flex" justifyContent="center" width="100%" >
      <Pagination
        count={Math.ceil(count / limit)}
        shape="rounded"
        renderItem={(item) => (
          <PaginationItem
            components={{
              previous: () => <button className="btn_outline border p-1 px-2 rounded-2">Prev</button>,
              next: () => <button className="btn_outline border p-1 px-2 rounded-2">Next</button>,
            }}
            {...item}
          />
        )}
        sx={{
          "& .MuiPaginationItem-root": {
            color: "black", // Change this to your custom color
            backgroundColor: "secondary",
            "&.Mui-selected": {
              backgroundColor: "#003C80", // Change this to your custom selected color
              color: "white", // Change text color if needed
            },
            "&:hover": {
              backgroundColor: "#E3E3E3", // Change this to your custom hover color
              color: "black",
            },
            "&.MuiPaginationItem-page": {
              border: "1px solid #E3E3E3", // Change this to your custom border color
            }
          },
        }}
        // color="secondary"
        // variant="outlined"
        // shape="rounded"
        defaultPage={defaultNumber}
        onChange={(event, value) => onChange(event, value)}
      />
    </Box>
  );
};
export default Paginate;
