import React, { useState, useMemo, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import badael_logo from "../assets/badael_logo.png";
import { Link } from "react-router-dom";
import { Avatar, Collapse } from "@mui/material";
import { IoChevronDown } from "react-icons/io5";
import { MdLinearScale } from "react-icons/md";
import NavLinkBorder from "../components/NavLinkBorder";
import { CiLogout } from "react-icons/ci";
import { logout } from "../redux/authSlice";
import { useDispatch } from "react-redux";
import { hasModuleAccess, hasPermission } from "../utils/permissions";

// Module mapping for menu items
const menuModuleMap = {
  "/dashboard": null,
  "/manage-users": "app_user",
  "/customers": "app_customer",
  "/manage-samples": "app_dynamicformentry",
  "/manage-requests": "app_dynamicrequestentry",
  "/sample-log": "app_dynamicformentry",
  "/oracle-api": "app_dynamicformentry",
  "/request-log": "app_dynamicrequestentry",
  "/analysis": "app_analysis",
  "/functions": "app_customfunction",
  "/instruments": "app_instrument",
  "/inventories": "app_inventory",
  "/lists": "app_list",
  "/products": "app_product",
  "/sample-forms": "app_sampleform",
  "/request-forms": "app_requestform",
  "/test-methods": "app_testmethod",
  "/units": "app_unit",
  "/events": "app_event",
  "/training": "app_training",
  "/nicotine-assay-report": "app_nicotineassayreport",
  "/investigation": "app_investigation",
  "/audit-trail-logs": "app_audittraillog",
  "/user-groups": "app_usergroup",
  "/user-roles": "app_userrole",
  "/configuration": "app_configuration",
  "/reports": "app_dynamicformentry",
  "/report-builder": "app_dynamicformentry",
  "/inspections": "incoming_material_sample_inspection",
  "/instrument-integration": null,
<<<<<<< HEAD
  "/capa-assistant": null,
  "/ai/certificates/upload": null,
=======

  "/capa-assistant": null,
  "/ai/certificates/upload": null,

>>>>>>> 53452b0ffaaa4a5f12b2d82d97fbc7a9705b8340
  "/help-center": null,
  "/account-settings": null,
  
};

// Setup sub-modules to check for permission
const setupModules = [
  "app_analysis",
  "app_customfunction",
  "app_instrument",
  "app_inventory",
  "app_list",
  "app_product",
  "app_sampleform",
  "app_requestform",
  "app_testmethod",
  "app_unit",
];

const resourceModules = [
  "app_instrument",
  "app_inventory",
  "app_training",
  "app_nicotineassayreport",
  "app_investigation",
];

// System sub-modules to check for permission
const systemModules = [
  "app_usergroup",
  "app_user",
];

export default function Sidebar({ lists, isCollapsed, bottomLists }) {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const [openItems, setOpenItems] = useState({});

  const toggleItem = (key) => {
    setOpenItems((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // Filter menu items based on permissions
  const filteredLists = useMemo(() => {
    return lists?.map((section) => ({
      ...section,
      list: section.list?.filter((item) => {
        const module = menuModuleMap[item.path];

        // If no module mapping, show the item (e.g., dashboard, help-center)
        if (!module || item.subItems) {
          // Special handling for Setup - check if user has access to ANY setup module
          if (item.label === "Setup") {
            return setupModules.some(mod => hasModuleAccess(mod));
          }
          // Special handling for Resources - check if user has access to ANY resource module
          if (item.label === "Lab Operations") {
            return resourceModules.some(mod => hasModuleAccess(mod));
          }
          // Special handling for System - check if user has access to ANY system module
          if (item.label === "System") {
            return systemModules.some(mod => hasModuleAccess(mod));
          }
          return true;
        }

        // Special handling: Sample Log and Request Log require CREATE permission
        if (item.path === "/sample-log") {
          return hasPermission(module, "create");
        }
        if (item.path === "/oracle-api") {
          return hasPermission(module, "create");
        }
        if (item.path === "/request-log") {
          return hasPermission(module, "create");
        }

        // Check if user has view permission for the module
        return hasModuleAccess(module);
      }).map(item => ({
        ...item,
        subItems: item.subItems?.filter(sub => {
          const subModule = menuModuleMap[sub.path];
          return subModule ? hasModuleAccess(subModule) : true;
        })
      })),
    })).filter((section) => section.list?.length > 0);
  }, [lists]);

  // Automatically open the parent menu if a sub-item or a path in activePath is active
  useEffect(() => {
    filteredLists?.forEach((section) => {
      section.list?.forEach((item, subitemindex) => {
        if (item.subItems) {
          const isActive =
            location.pathname.toLowerCase() === item.path.toLowerCase() ||
            (item.activePath &&
              item.activePath.some((p) =>
                location.pathname.toLowerCase().startsWith(p.toLowerCase())
              ));

          if (isActive) {
            setOpenItems((prev) => ({
              ...prev,
              [`${section.title}-${subitemindex}`]: true,
            }));
          }
        }
      });
    });
  }, [location.pathname, filteredLists]);
  
  const filteredBottomLists = useMemo(() => {
    return bottomLists?.map((section) => ({
      ...section,
      list: section.list?.filter((item) => {
        const module = menuModuleMap[item.path];
        if (!module) return true;
        return hasModuleAccess(module);
      }),
    })).filter((section) => section.list?.length > 0);
  }, [bottomLists]);

  return (
    <div className="bg-white h-full flex flex-col">
      {!isCollapsed && (
        <div className="flex justify-center h-[75px] p-4">
          <img
            onClick={() => navigate("#")}
            className="max-w-[120px] object-contain max-h-full cursor-pointer"
            src={logo}
            alt="img"
          />
          {/* <img
            onClick={() => navigate("#")}
            className="max-w-[120px] object-contain max-h-full cursor-pointer"
            src={badael_logo}
            alt="badael logo"
          /> */}
        </div>
      )}
      <div className="h-[calc(100%-229px)] p-2">
        <hr className="w-20 mx-auto" />
        <div className="h-full overflow-y-auto" style={{ scrollbarWidth: isCollapsed ? "none" : "" }}>
          <div className="flex flex-col gap-2 h-full">
            {filteredLists?.map((sublist, index) => {
              const list = sublist.list;
              return (
                <div key={index}>
                  <p className="text-xs font-semibold text-gray-500 ps-5">
                    {sublist.title}
                  </p>
                  <div className="flex flex-col gap-2 px-2 mt-2">
                    {list?.map((item, subitemindex) => {
                      const isActive =
                        location.pathname.toLowerCase() ===
                          item.path.toLowerCase() ||
                        (item.activePath &&
                          item.activePath.some((p) =>
                            location.pathname
                              .toLowerCase()
                              .startsWith(p.toLowerCase())
                          ));

                      return item.subItems ? (
                        <div key={subitemindex}>
                          <button
                            key={subitemindex}
                            onClick={() =>
                              toggleItem(`${sublist.title}-${subitemindex}`)
                            }
                            className={`flex items-center gap-2 justify-between p-2 rounded-[8px] w-full border-0 ${
                              isActive
                                ? "text-white bg_primary"
                                : "text-black"
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              {item.icon}
                              {!isCollapsed && (
                                <p className="text-sm font-medium">
                                  {item.label}
                                </p>
                              )}
                            </div>
                            <IoChevronDown
                              className={` transition-transform duration-200 ${
                                openItems[`${sublist.title}-${subitemindex}`]
                                  ? "rotate-180"
                                  : ""
                              }`}
                            />
                          </button>
                          <Collapse
                            in={openItems[`${sublist.title}-${subitemindex}`]}
                          >
                            <div className="ml-4 pl-2 border-l-2 border-[var(--csecondary)] flex flex-col gap-1 pt-2">
                              {item.subItems.map((subItem, subIndex) => {
                                const subPath = subItem.path;
                                const isSubActive =
                                  location.pathname.toLowerCase() ===
                                  subPath.toLowerCase();

                                return (
                                  <div
                                    className="relative"
                                    key={`${subitemindex}-${subIndex}`}
                                  >
                                    <Link
                                      to={subPath}
                                      className={`flex items-center gap-2 p-2.5 rounded-[8px] ${
                                        isSubActive
                                          ? "text-white bg_primary"
                                          : "text-black"
                                      }`}
                                    >
                                      {!isCollapsed && (
                                        <p className="text-xs font-medium">
                                          {subItem.label}
                                        </p>
                                      )}
                                    </Link>
                                    <NavLinkBorder className="absolute top-1/2 translate-y-[-18px] text-[var(--secondary-color)] left-[-14.5px] text-[18px]" />
                                  </div>
                                );
                              })}
                            </div>
                          </Collapse>
                        </div>
                      ) : (
                        <Link
                          to={item.path}
                          key={subitemindex}
                          className={`flex items-center gap-2 p-3 rounded-[8px] ${
                            isActive ? "text-white bg_primary" : "text-black"
                          }`}
                        >
                          {item.icon}
                          {!isCollapsed && (
                            <p className="text-sm font-medium">{item.label}</p>
                          )}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Lists Section */}
        <div className="flex flex-col gap-2 px-2 mt-2 pt-2">
          {filteredBottomLists?.map((section, sIndex) => (
            <div key={sIndex}>
              {section.title && !isCollapsed && (
                <p className="text-xs font-semibold text-gray-500 ps-5">
                  {section.title}
                </p>
              )}
              <div className="flex flex-col gap-2 mt-1">
                {section.list?.map((item, index) => {
                  const isActive =
                    location.pathname.toLowerCase() ===
                      item.path.toLowerCase() ||
                    (item.activePath &&
                      item.activePath.some((p) =>
                        location.pathname
                          .toLowerCase()
                          .startsWith(p.toLowerCase())
                      ));

                  return (
                    <Link
                      to={item.path}
                      key={index}
                      className={`flex items-center gap-2 p-3 rounded-[8px] ${
                        isActive ? "text-white bg_primary" : "bg_secondary"
                      }`}
                    >
                      {item.icon}
                      {!isCollapsed && (
                        <p className="text-sm font-medium">{item.label}</p>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <hr className="w-20 mx-auto" />
        <button
          className="flex items-center gap-2 p-2.5 rounded-[8px] mt-auto mb-4 mx-2 w-[calc(100%-16px)] text-red-500 hover:bg-red-100 hover:text-red-600"
          onClick={() => {
            localStorage.removeItem("selectedRole");
            dispatch(logout());
            navigate("/", { replace: true });
          }}
        >
          <CiLogout className="text-red-500 text-2xl" />

          {!isCollapsed && <p className="text-sm font-medium">Log Out</p>}
        </button>
      </div>
    </div>
  );
}
