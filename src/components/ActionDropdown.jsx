import React, { useEffect, useState } from "react";
import { Button, Menu, MenuItem, CircularProgress } from "@mui/material";
import { ArrowDropDown } from "@mui/icons-material";
import apiClient from "../api/apiClient";
import { toast } from "react-toastify";
import { extractErrorMessage } from "../modules/helpers";

const ActionDropdown = ({ actions = [], onSelect }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectingAnalyst, setSelectingAnalyst] = useState(false);

  const handleOpen = (e) => setAnchorEl(e.currentTarget);
  const handleClose = () => {
    setAnchorEl(null);
    setSelectingAnalyst(false);
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`users/?all=true`);
      if (!response.ok) {
        if (response.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        toast.error(extractErrorMessage(response.data));
        return;
      }
      setUsers(response.data);
    } catch (error) {
      toast.error("Failed to fetch users.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSelect = (action) => {
    if (action.value === "assign_analyst") {
      // Open analyst selection instead of closing immediately
      setSelectingAnalyst(true);
    } else {
      onSelect?.({ action: action.value });
      handleClose();
    }
  };

  const handleAnalystSelect = (analyst) => {
    onSelect?.({
      action: "assign_analyst",
      analyst: analyst.id, // or username, depending on backend
    });
    handleClose();
  };

  return (
    <div className="flex gap-2">
      <Button
        variant="outlined"
        onClick={handleOpen}
        endIcon={<ArrowDropDown />}
        className="!capitalize btn_outline_primary"
      >
        Action
      </Button>

      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        MenuListProps={{ dense: true }}
      >
        {!selectingAnalyst ? (
          actions.map((action) => (
            <MenuItem
              key={action.value}
              onClick={() => handleSelect(action)}
              className="text-sm"
            >
              {action.name}
            </MenuItem>
          ))
        ) : (
          <>
            <MenuItem disabled className="!font-semibold text-gray-600">
              Select Analyst
            </MenuItem>
            {loading ? (
              <MenuItem>
                <CircularProgress size={18} />
              </MenuItem>
            ) : (
              users?.map((user) => (
                <MenuItem
                  key={user.id}
                  onClick={() => handleAnalystSelect(user)}
                  className="text-sm"
                >
                  {user.username || user.name}
                </MenuItem>
              ))
            )}
          </>
        )}
      </Menu>
    </div>
  );
};

export default ActionDropdown;
