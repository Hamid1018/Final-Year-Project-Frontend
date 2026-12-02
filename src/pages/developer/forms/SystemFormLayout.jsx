import React from "react";
import SystemTabsHeader from "../SystemTabsHeader";

export default function SystemFormLayout({ children }) {
  return (
    <div>
      <SystemTabsHeader />
      <div className="mt-4 bg-white rounded-lg p-4">
        {children}
      </div>
    </div>
  );
}