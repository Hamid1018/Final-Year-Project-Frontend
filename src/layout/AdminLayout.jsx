import React, { useEffect, useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { MdDashboard, MdKeyboardArrowLeft } from "react-icons/md";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import SopAssistantDrawer from "../components/SopAssistantDrawer";
import { GrTest } from "react-icons/gr";
import { TbCloudComputing, TbSearch } from "react-icons/tb";
import { RiSettings4Fill } from "react-icons/ri";
import { FaBook, FaClipboardList, FaSolarPanel, FaBoxes } from "react-icons/fa";
import { GiDrippingTube } from "react-icons/gi";
import { BiSolidMessageRoundedDetail } from "react-icons/bi";
import { FaUsersGear, FaUsersRays } from "react-icons/fa6";
import { useSelector } from "react-redux";
import { IoDocument } from "react-icons/io5";
import { HiMiniClipboardDocumentList } from "react-icons/hi2";
import { CiCircleQuestion, CiSettings } from "react-icons/ci";
import { TbTestPipe2, TbClipboardCheck } from "react-icons/tb";
import { MdLinearScale } from "react-icons/md";

export default function AdminLayout() {
  const [showsidebar, setshowsidebar] = useState(false);
  const navigate = useNavigate();
  const { isLoggedIn } = useSelector((state) => state.auth);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isSopChatOpen, setIsSopChatOpen] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      navigate("/", { replace: true });
    }
  }, [isLoggedIn, navigate]);
  // const lists = [
  //   {
  //     // title: "Main",
  //     list: [
  //       {
  //         label: "Dashboard",
  //         icon: <MdDashboard />,
  //         path: "/dashboard",
  //         activePath: [],
  //       },
  //       {
  //         label: "Manage Samples",
  //         icon: <GrTest />,
  //         path: "/manage-samples",
  //         activePath: [],
  //       },
  //       {
  //         label: "Manage Requests",
  //         icon: <HiOutlineClipboardList />,
  //         path: "/manage-requests",
  //         activePath: [],
  //       },
  //       {
  //         label: "Sample Log",
  //         icon: <BsEyedropper />,
  //         path: "/sample-log",
  //         activePath: [],
  //       },
  //       {
  //         label: "Request Log",
  //         icon: <FaBook />,
  //         path: "/request-log",
  //         activePath: [],
  //       },
  //       {
  //         label: "Setup",
  //         icon: <IoSettingsOutline />,
  //         path: "",
  //         subItems: [
  //           {
  //             label: "Analysis",
  //             path: "/analysis",
  //           },
  //           {
  //             label: "Functions",
  //             path: "/functions",
  //           },
  //           {
  //             label: "Instruments",
  //             path: "/instruments",
  //           },
  //           {
  //             label: "Invertories",
  //             path: "/inventories",
  //           },
  //           {
  //             label: "Lists",
  //             path: "/lists",
  //           },
  //           {
  //             label: "Products",
  //             path: "/products",
  //           },
  //           {
  //             label: "Samples Forms",
  //             path: "/sample-forms",
  //           },
  //           {
  //             label: "Request Forms",
  //             path: "/request-forms",
  //           },
  //           {
  //             label: "Test Methods",
  //             path: "/test-methods",
  //           },
  //           {
  //             label: "Customers",
  //             path: "/customers",
  //           },
  //           {
  //             label: "Units",
  //             path: "/units",
  //           },
  //           {
  //             label: "Events",
  //             path: "/events",
  //           },
  //         ],
  //         activePath: [
  //           "/analysis",
  //           "/functions",
  //           "/instruments",
  //           "/inventories",
  //           "/lists",
  //           "/products",
  //           "/sample-forms",
  //           "/request-forms",
  //           "/test-methods",
  //           "/customers",
  //           "/units",
  //           "/events",
  //         ],
  //       },
  //       {
  //         label: "Reports",
  //         icon: <HiOutlineDocumentReport />,
  //         path: "/reports",
  //         activePath: [],
  //       },
  //       {
  //         label: "System",
  //         icon: <FiMonitor />,
  //         path: "",
  //         subItems: [
  //           {
  //             label: "Audit Trail Logs",
  //             path: "/audit-trail-logs",
  //           },
  //           {
  //             label: "Manage Users",
  //             path: "/manage-users",
  //           },
  //           {
  //             label: "User Groups",
  //             path: "/user-groups",
  //           },
  //           {
  //             label: "User Roles",
  //             path: "/user-roles",
  //           },
  //           {
  //             label: "Configurations",
  //             path: "/configuration",
  //           },
  //         ],
  //         activePath: [
  //           "/audit-trail-logs",
  //           "/manage-users",
  //           "/user-groups",
  //           "/user-roles",
  //           "/configuration",
  //         ],
  //       },
  //     ],
  //   },
  // ];

  const lists = [
    {
      // title: "Main",
      list: [
        {
          label: "Dashboard",
          icon: <FaSolarPanel />,
          path: "/dashboard",
          activePath: [],
        },
       
        {
          label: "Inspections",
          icon: <TbClipboardCheck />,
          path: "/inspections",
          activePath: [],
        },
        
        {
          label: "Instrument Integration",
          icon: <TbClipboardCheck />,
          path: "/instrument-integration",
          activePath: [],
        },

        
        {
          label: "Certificate Upload",
          icon: <IoDocument />,
          path: "/ai/certificates/upload",
          activePath: ["/ai/certificates"],
        },

        {
          label: "Sample Log",
          icon: <IoDocument />,
          path: "/sample-log",
          activePath: [],
        },
        {
          label: "Oracle API",
          icon: <IoDocument />,
          path: "/oracle-api",
          activePath: [],
        },
        // {
        //   label: "Manage Users",
        //   icon: <FaUsersGear />,
        //   path: "/manage-users",
        //   activePath: [],
        // },
        // {
        //   label: "Customers",
        //   icon: <FaUsersRays />,
        //   path: "/customers",
        //   activePath: [],
        // },
        {
          label: "Manage Sample",
          icon: <GiDrippingTube />,
          path: "/manage-samples",
          activePath: [],
        },
        // {
        //   label: "Manage Requests",
        //   icon: <FaClipboardList />,
        //   path: "/manage-requests",
        //   activePath: [],
        // },
        // {
        //   label: "Request Log",
        //   icon: <BiSolidMessageRoundedDetail />,
        //   path: "/request-log",
        //   activePath: [],
        // },
        
        {
          label: "Reports",
          icon: <HiMiniClipboardDocumentList />,
          path: "/reports",
          activePath: [],
        },

        {
          label: "CAPA Assistant",
          icon: <FaClipboardList />,
          path: "/capa-assistant",
          activePath: [],
        },
        
         {
         label: "File Ingestion",
         path: "/file-ingestion",
        icon: <MdLinearScale />, // ya jo icon baqi items ke liye use ho raha hai
        },

        {
          label: "Lab Operations",
          icon: <FaBoxes />,
          path: "",
          subItems: [
            { label: "Instruments", path: "/resources/0" },
            { label: "Inventories", path: "/resources/1" },
            { label: "Trainings", path: "/resources/2" },
            { label: "Preparations", path: "/resources/3" },
            { label: "Investigations", path: "/resources/4" },
          ],
          activePath: ["/resources", "/resources/0", "/resources/1", "/resources/2", "/resources/3", "/resources/4"],
        },
        {
          label: "Setup",
          icon: <RiSettings4Fill />,
          path: "",
          subItems: [
            { label: "Analysis", path: "/setup/0" },
            { label: "Functions", path: "/setup/1" },
            { label: "Lists", path: "/setup/2" },
            { label: "Products", path: "/setup/3" },
            { label: "Samples Forms", path: "/setup/4" },
            { label: "Test Methods", path: "/setup/5" },
            { label: "Units", path: "/setup/6" },
          ],
          activePath: ["/setup",
            "/setup/0", "/setup/1", "/setup/2", "/setup/3", "/setup/4", 
            "/setup/5", "/setup/6",
          ],
        },
        {
          label: "System",
          icon: <TbCloudComputing />,
          path: "",
          subItems: [
            { label: "Audit Trail Logs", path: "/system/0" },
            { label: "User Groups", path: "/system/1" },
            { label: "User Roles", path: "/system/2" },
            { label: "Users", path: "/system/3" },
            { label: "Configurations", path: "/system/4" },
          ],
          activePath: ["/system",
            "/system/0",
            "/system/1",
            "/system/2",
            "/system/3",
            "/system/4",
          ],
        },
      ],
    },
  ];
  const bottomLists = [
    {
      // title: "Main",
      list: [
        {
          label: "Help Center",
          icon: <CiCircleQuestion className="text-[#B0B4C5]" />,
          path: "/help-center",
          activePath: [],
        },
        {
          label: "Account Settings",
          icon: <CiSettings className="text-[#B0B4C5]" />,
          path: "/account-settings",
          activePath: [],
        },
      ],
    },
  ];

  return (
    <div className="bg-[#F7F7F7] flex justify-between h-[100vh] w-full">
      <div
        className={`${isCollapsed ? "w-[70px]" : "w-[250px]"} absolute md:static z-[999] h-full left-0 top-0 md:block border-r rounded-2xl bg-white ${
          showsidebar ? "block" : "hidden"
        }`}
      >
        <span className={`border rounded-full p-1 absolute top-6 ${isCollapsed ? "left-[50px] rotate-180" : "left-[230px]"} bg-white cursor-pointer`} onClick={() => setIsCollapsed(prev => !prev)}><MdKeyboardArrowLeft className="text_primary text-2xl" /></span>
        <Sidebar lists={lists} isCollapsed={isCollapsed} bottomLists={bottomLists} />
      </div>
      <div className={`w-full pt-3 pr-3 ${isCollapsed ? "md:w-[calc(100%-94px)]" : "md:w-[calc(100%-274px)]"}`}>
        <Navbar
          onBarClick={setshowsidebar}
          isSopChatOpen={isSopChatOpen}
          onToggleSopChat={() => setIsSopChatOpen((prev) => !prev)}
        />
        <div className="w-full h-[calc(100vh-116px)] overflow-y-auto overflow-x-hidden p-3 mt-3 bg_secondary rounded-2xl">
          <Outlet />
        </div>
      </div>
      <SopAssistantDrawer
        open={isSopChatOpen}
        onClose={() => setIsSopChatOpen(false)}
      />
    </div>
  );
}
