import React, { useEffect } from "react";
import { IoIosSearch } from "react-icons/io";
import useDebouncedSearch from "../modules/DelayedSearch";

const SearchInput = ({
  onChange, // callback receiving debounced value
  placeholder = "Search ...",
  width = 300,
  delay = 1500,
  initialValue = "",
  inputProps = {},
  containerStyle = {},
}) => {
  const { searchValue, delayedSearch, handleSearchChange } = useDebouncedSearch();

  // Initialize with provided initial value
  useEffect(() => {
    if (initialValue) handleSearchChange(initialValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Emit debounced value upwards
  useEffect(() => {
    if (typeof onChange === "function") onChange(delayedSearch);
  }, [delayedSearch, onChange]);

  return (
    <div
  style={{
    position: "relative",
    display: "flex",
    alignItems: "center",
    ...containerStyle,
  }}
>
  {/* Perfectly centered icon */}
  <span
    style={{
      position: "absolute",
      left: "12px",
      top: "50%",
      transform: "translateY(-50%)",
      pointerEvents: "none",
      color: "#666",
      zIndex: 1,
    }}
  >
    <IoIosSearch size={20} />
  </span>

  <input
    type="search"
    placeholder={placeholder}
    style={{
      outline: "none",
      border: "1px solid gray",
      borderRadius: "10px",
      padding: "12px 16px 12px 44px",   // ← space for icon
      width,
      fontSize: "15px",
    }}
    value={searchValue}
    onChange={(e) => handleSearchChange(e.target.value)}
    {...inputProps}
  />
</div>
  );
};

export default SearchInput;
