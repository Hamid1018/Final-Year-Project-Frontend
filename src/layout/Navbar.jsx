import React from "react";
import { CiSearch } from "react-icons/ci";
import { LuBell, LuBot, LuLogOut } from "react-icons/lu";
import { HiBars3 } from "react-icons/hi2";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "../redux/authSlice";
import { Avatar } from "@mui/material";
import { BiArrowBack } from "react-icons/bi";
import MyTranslator from "../components/MyTranslator";


export default function Navbar({ onBarClick, isSopChatOpen = false, onToggleSopChat }) {
  const navigate = useNavigate();
  const {user} = useSelector(state => state.auth)
  const {pathname} = useLocation();
  const formatLastSegment = (pathname) => {
    const parts = pathname.split("/").filter(Boolean);
    const lastSegment = parts[parts.length - 1] || "";

    return lastSegment
      .split(/[-_]/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };
  return (
    <div className="bg-white p-4 rounded-xl border">
      <div className="flex items-center gap-4 justify-between">
        <h5 className="text-2xl mx-3 font-bold text_primary flex items-center gap-4">
          <BiArrowBack className="text_success cursor-pointer" title="Back" onClick={() => navigate(-1)} />
                {/* {formatLastSegment(pathname)} */}
                PILIMS
              </h5>
        <div className="flex items-center gap-3">
          {/* <MyTranslator /> */}
          <button
            type="button"
            onClick={onToggleSopChat}
            aria-label="Open SOP AI Assistant"
            aria-expanded={isSopChatOpen}
            title="SOP AI Assistant"
            className={`text-xl rounded-full p-2 border transition-colors ${
              isSopChatOpen
                ? "bg-[#4370C5] text-white border-[#4370C5]"
                : "text_primary hover:bg-[#EAF0FC]"
            }`}
          >
            <LuBot />
          </button>
          <button className="text-xl text_primary rounded-full p-2 border" aria-label="Notifications" title="Notifications">
            <LuBell />
          </button>
          <div className="flex gap-2">
            <div className="hidden sm:flex flex-col">
              <p className="text-sm font-medium text-gray-800">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.role}</p>
            </div>
            <Avatar />
          </div>
          <button
            onClick={() => onBarClick((prev) => !prev)}
            className="text-xl text_primary sm:hidden"
          >
            <HiBars3 />
          </button>
        </div>
      </div>
    </div>
  );
}
