import React, { useState, useEffect } from "react";
import CustomTabs from "../../mui/CustomTabs";
import Instruments from "../../components/setup/Instruments";
import Inventories from "../../components/setup/Inventories";
import Trainings from "../../components/setup/Trainings";
import Preparations from "./Preparations";
import Investigations from "./Investigations";
import { useNavigate, useParams } from "react-router-dom";
import { hasModuleAccess } from "../../utils/permissions";
import { Typography, Box } from "@mui/material";

// Module mapping for resources tabs
const tabModuleMap = {
  0: "app_instrument",
  1: "app_inventory",
  2: "app_training",
  3: "app_nicotineassayreport",
  4: "app_investigation",
};

const Resources = () => {
  const { tab } = useParams();
  const navigate = useNavigate();
  const [value, setValue] = useState(Number(tab) || 0);

  useEffect(() => {
    setValue(Number(tab) || 0);
  }, [tab]);

  const navigateToTab = (tabIndex) => {
    navigate(`/resources/${tabIndex}`);
    setValue(tabIndex);
  };
  
  const allTabLabels = [
    "Instruments",
    "Inventories",
    "Trainings",
    "Preparations",
    "Investigations",
  ];

  const allTabPanels = [
    <Instruments navigateToTab={navigateToTab} />,
    <Inventories navigateToTab={navigateToTab} />,
    <Trainings navigateToTab={navigateToTab} />,
    <Preparations navigateToTab={navigateToTab} />,
    <Investigations navigateToTab={navigateToTab} />,
  ];

  // Filter tabs based on permissions
  const tabLabels = allTabLabels.filter((_, index) => {
    const module = tabModuleMap[index];
    return hasModuleAccess(module);
  });

  const tabPanels = allTabPanels.filter((_, index) => {
    const module = tabModuleMap[index];
    return hasModuleAccess(module);
  });

  if (tabLabels.length === 0) {
    return (
      <Box display="flex" alignItems="center" justifyContent="center" minHeight="200px">
        <Typography color="text.secondary">
          You don't have access to any Laboratory Resources.
        </Typography>
      </Box>
    );
  }

  return (
    <CustomTabs
      tabs={tabLabels}
      panels={tabPanels}
      setValue={navigateToTab}
      value={value}
    />
  );
};

export default Resources;