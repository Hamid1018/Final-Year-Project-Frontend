import React, { useState, useEffect } from "react";
import { Popover, TextField, Button, CircularProgress } from "@mui/material";
import apiClient from "../../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../../modules/helpers";

export default function CommentPopover({
  show,
  onHide,
  currentComment,
  updateComponentValue,
  sampleId,
  analysisId,
}) {
  const [comment, setComment] = useState(currentComment?.value || "");
  const [loading, setLoading] = useState(false);
  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await apiClient.patch(
        `entries/${sampleId}/analysis/${analysisId}/submit/`,
        { component_id: currentComment?.id, [currentComment?.name]: comment }
      );
      if (!res.ok) {
        toast.error(
          extractErrorMessage(res?.data) || "Failed to fetch results"
        );
        return;
      }
      updateComponentValue(currentComment?.id, currentComment?.name, comment);
      toast.success("Comment saved successfully");
      onHide();
    } catch (err) {
      toast.error(err?.message || "Failed to fetch results");
    } finally {
      setLoading(false);
    }
  };

  const open = Boolean(show);

  return (
    <Popover
      open={open}
      anchorEl={show}
      onClose={onHide}
      anchorOrigin={{
        vertical: "bottom", // show below button
        horizontal: "right",
      }}
      transformOrigin={{
        vertical: "top",
        horizontal: "right",
      }}
      PaperProps={{
        className: "p-4 rounded-2xl shadow-lg w-72",
      }}
    >
      <div className="flex flex-col gap-3">
        <TextField
          fullWidth
          multiline
          variant="outlined"
          name="comment"
          label="Comment"
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Enter your comments..."
        />
        <div className="flex justify-end gap-2">
          <Button
            variant="contained"
            color="primary"
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? <CircularProgress color="white" size={24} /> : "Save"}
          </Button>
          <Button
            variant="contained"
            sx={{
              backgroundColor: "red",
              "&:hover": { backgroundColor: "darkred" },
            }}
            onClick={onHide}
          >
            Cancel
          </Button>
        </div>
      </div>
    </Popover>
  );
}
