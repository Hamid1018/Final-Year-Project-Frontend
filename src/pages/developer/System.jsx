import React, { useState, useEffect } from "react";
import CustomTabs from "../../mui/CustomTabs";
import AuditTrailLogs from "../../components/system/AuditTrailLogs";
import UserGroups from "../../components/system/UserGroups";
import UserRoles from "../../components/system/UserRoles";
import Configuration from "../../components/system/Configuration";
import ManageUsers from "./ManageUsers";
import { useNavigate, useParams } from "react-router-dom";
import { hasModuleAccess } from "../../utils/permissions";
import { Typography, Box } from "@mui/material";

// Module mapping for system tabs
const tabModuleMap = {
  0: null,
  1: "app_usergroup",
  2: "app_usergroup",
  3: "app_user",
  4: null,
};

const System = () => {
  const { tab } = useParams(); // ✅ FIX: get param first
  const navigate = useNavigate();

  const [value, setValue] = useState(Number(tab) || 0);

  // sync when URL changes
  useEffect(() => {
    setValue(Number(tab) || 0);
  }, [tab]);

  const navigateToTab = (tabIndex) => {
    navigate(`/system/${tabIndex}`);
    setValue(tabIndex);
  };

  const allTabLabels = [
    "Audit Trail Logs",
    "User Groups",
    "User Roles",
    "Users",
    "Configurations",
  ];

  const allTabPanels = [
    <AuditTrailLogs navigateToTab={navigateToTab} />,
    <UserGroups navigateToTab={navigateToTab} />,
    <UserRoles navigateToTab={navigateToTab} />,
    <ManageUsers inTabMode={true} navigateToTab={navigateToTab} />,
    <Configuration navigateToTab={navigateToTab} />,
  ];

  // ✅ FIX: Preserve original indexes while filtering
  const tabsConfig = allTabLabels
    .map((label, index) => {
      const module = tabModuleMap[index];
      const hasAccess = !module || hasModuleAccess(module);

      return hasAccess
        ? {
            label,
            panel: allTabPanels[index],
            index, // original index
          }
        : null;
    })
    .filter(Boolean);

  const tabLabels = tabsConfig.map((tab) => tab.label);
  const tabPanels = tabsConfig.map((tab) => tab.panel);

  // ✅ map URL index → filtered index
  const currentTabIndex = tabsConfig.findIndex(
    (tabItem) => tabItem.index === value
  );

  // handle invalid / unauthorized tab
  useEffect(() => {
    if (tabsConfig.length === 0) return;

    const exists = tabsConfig.some((tabItem) => tabItem.index === value);

    if (!exists) {
      navigateToTab(tabsConfig[0].index);
    }
  }, [value, tabsConfig]);

  // no access
  if (tabsConfig.length === 0) {
    return (
      <Box
        display="flex"
        alignItems="center"
        justifyContent="center"
        minHeight="200px"
      >
        <Typography color="text.secondary">
          You don't have access to any System modules.
        </Typography>
      </Box>
    );
  }

  return (
    <div>
      <CustomTabs
        tabs={tabLabels}
        panels={tabPanels}
        value={currentTabIndex === -1 ? 0 : currentTabIndex}
        setValue={(newIndex) => {
          const originalIndex = tabsConfig[newIndex].index;
          navigateToTab(originalIndex);
        }}
      />
    </div>
  );
};

export default System;