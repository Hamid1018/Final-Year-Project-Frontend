import moment from "moment/moment"
import apiClient from "../api/apiClient"
import { toast } from "react-toastify"
import Swal from "sweetalert2"
import { BorderColor } from "@mui/icons-material"

class DateHelper {
  constructor(date) {
    this.date = moment(date)
  }

  addYears(years) {
    this.date.add(years, "years")
    return this
  }

  subtractYears(years) {
    this.date.subtract(years, "years")
    return this
  }

  addMonths(months) {
    this.date.add(months, "months")
    return this
  }

  subtractMonths(months) {
    this.date.subtract(months, "months")
    return this
  }

  addDays(days) {
    this.date.add(days, "days")
    return this
  }

  subtractDays(days) {
    this.date.subtract(days, "days")
    return this
  }

  addHours(hours) {
    this.date.add(hours, "hours")
    return this
  }

  subtractHours(hours) {
    this.date.subtract(hours, "hours")
    return this
  }

  addMinutes(minutes) {
    this.date.add(minutes, "minutes")
    return this
  }

  subtractMinutes(minutes) {
    this.date.subtract(minutes, "minutes")
    return this
  }

  addSeconds(seconds) {
    this.date.add(seconds, "seconds")
    return this
  }

  subtractSeconds(seconds) {
    this.date.subtract(seconds, "seconds")
    return this
  }

  toDate() {
    return this.date.toDate()
  }
}
function formatDate(date, format = "MMM DD, YYYY") {
  return moment(date).format(format)
}
function createFormData(data) {
  const formData = new FormData()

  for (const key in data) {
    if (Object.prototype.hasOwnProperty.call(data, key)) {
      const value = data[key]

      if (Array.isArray(value)) {
        for (const item of value) {
          formData.append(key, item)
        }
      } else if (value instanceof FileList) {
        for (const item of value) {
          formData.append(key, item)
        }
      } else if (typeof value === "Object") {
        formData.append(key, JSON.stringify(value))
      } else value && formData.append(key, value)
    }
  }

  return formData
}
function objectToQueryString(obj) {
  return Object.keys(obj)
    .filter(key => obj[key])
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(obj[key])}`)
    .join("&")
}

const getCurrentURLParameters = () => {
  const searchParams = new URLSearchParams(window.location.search)
  const params = {}
  for (const [key, value] of searchParams) {
    params[key] = value
  }
  return params
}
const getURLQuery = () => {
  const searchParams = new URLSearchParams(window.location.search)
  const params = {}
  for (const [key, value] of searchParams) {
    params[key] = value
  }
  return params
}
const copyToClipboard = text => {
  const textarea = document.createElement("textarea")
  textarea.value = text
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand("copy")
  document.body.removeChild(textarea)
}
const getRandomColor = () => {
  return `rgb(${Math.floor(Math.random() * 256)}, ${Math.floor(
    Math.random() * 256
  )}, ${Math.floor(Math.random() * 256)})`
}
const getAsBool = value => {
  return value == "true" || value == "True"
}
const formattedPrice = price => {
  return price.toLocaleString("en-US", {
    style: "currency",
    currency: "USD", // Adjust the currency code as needed
    minimumFractionDigits: 0
  })
}
function TypeCheck(value) {
  return {
    isUndefined: () => typeof value === "undefined",
    isNull: () => value === null,
    isBoolean: () => typeof value === "boolean",
    isNumber: () => typeof value === "number",
    isString: () => typeof value === "string",
    isObject: () => typeof value === "object",
    isArray: () => Array.isArray(value),
    isObjectNotArray: () => typeof value === "object" && !Array.isArray(value),
    isFunction: () => typeof value === "function",
    isSymbol: () => typeof value === "symbol",
    isBigInt: () => typeof value === "bigint"
  }
}
function groupPricingByDate(pricing) {
  const groupedPricing = {};

  // Group adult pricing by date range
  pricing.adult.forEach((adult) => {
    const key = `${adult.from} - ${adult.to}`;
    if (!groupedPricing[key]) {
      groupedPricing[key] = { adults: [], children: [] };
    }
    groupedPricing[key].adults.push(adult);
  });

  // Group children pricing by date range
  pricing.children.forEach((child) => {
    const key = `${child.from} - ${child.to}`;
    if (!groupedPricing[key]) {
      groupedPricing[key] = { adults: [], children: [] };
    }
    groupedPricing[key].children.push(child);
  });

  return groupedPricing;
}

const extractId = dataObj => {
  if (TypeCheck().isObjectNotArray(dataObj)) return dataObj._id
  else return dataObj
}
const getChangedValues = (initialValues, currentValues) => {
  return Object.keys(currentValues).reduce((acc, key) => {
    if (currentValues[key] !== initialValues[key]) {
      acc[key] = currentValues[key];
    }
    return acc;
  }, {});
};

  const isValidDate = (value) => {
    if (!value) return false; // Ensure the value exists
  
    // Convert the value to a Date object
    const date = new Date(value);
  
    // Ensure the date is valid
    if (isNaN(date.getTime())) return false;
  
    // Format the date to YYYY-MM-DD
    const formattedDate = date.toISOString().split("T")[0];
  
    // Check if the formatted date matches the desired format
    return /^\d{4}-\d{2}-\d{2}$/.test(formattedDate);
  };
  
  const types = {
    videos: [".mp4", ".avi", ".webm", ".mov"],
    images: [".jpeg", ".jpg", "png", "gif"],
    audios: [".wav", ".mp3", ".m4a"]
}
function checkMediaType(file) {
    if (!file) {
        return null
    }
    file = file?.toLowerCase()
    if (types["videos"].some(x => file?.endsWith(x))) return "video"
    else if (types["images"].some(x => file?.endsWith(x))) return "image"
    else if (types["audios"].some(x => file?.endsWith(x))) return "audio"
    else if (file?.endsWith(".pdf")) return "pdf"
    else return "file"
}

const extractErrorMessage = (errorData) => {
  if (!errorData) return "Something went wrong";

  if (typeof errorData === "string") {
    return errorData;
  }

  if (typeof errorData === "object") {
    // Common error fields to check first (message, detail, error)
    const knownKeys = ["message", "detail", "error"];
    for (const key of knownKeys) {
      if (errorData[key]) {
        if (typeof errorData[key] === "string") return errorData[key];
        if (Array.isArray(errorData[key])) return errorData[key][0];
      }
    }

    // Otherwise flatten all messages like { field: [msg1, msg2] }
    const messages = Object.values(errorData)
      .flat()
      .filter(Boolean)
      .filter(msg => typeof msg === "string");

    if (messages.length > 0) {
      return messages[0];
    }
  }

  return "Something went wrong";
};

  const handleDelete = async (url, fetchData, setLoading) => {
    const { isConfirmed, isDismissed } = await Swal.fire({
      title: `Are you sure you want to delete?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Confirm",
      reverseButtons: true,
      customClass: {
        confirmButton: "btn_primary",
        cancelButton: "btn_outline",
      },
    });

    if (isDismissed) {
      await Swal.fire({
        title: "Cancelled",
        text: `Delete request is cancelled!`,
        icon: "info",
        timer: 2000,
        timerProgressBar: true,
      });
      return;
    }
    setLoading(true);
    try {
      const response = await apiClient.delete(url);
      if (!response.ok) {
        if (response?.problem === "NETWORK_ERROR") {
          toast.error("Please check your network connection");
          return;
        }
        const errorMessage = extractErrorMessage(response?.data);
        toast.error(errorMessage);
        setLoading(false);
        return;
      }
      toast.success("Deleted successfully!");
      fetchData();
    } catch (error) {
      const errMsg =
        error
          ? error.message
          : "An unexpected error occurred. Please try again later.";
      console.log(errMsg);
    } finally {
      // setLoading(false);
    }
  };
const statusStyles = {
    "true": {
      borderColor: "!border-[var(--success-color)]",
      bg: "bg-[var(--light-success-color)]",
    },
    "false": {
      borderColor: "!border-[var(--danger-color)]",
      bg: "bg-[var(--light-danger-color)]",
    },
    
  };
   const formatLabel = (text = "") => {
      return text
        .replace(/_/g, " ") // replace underscores with space
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase()); // capitalize each word
    };


export {
  createFormData,
  DateHelper,
  formatDate,
  objectToQueryString,
  getCurrentURLParameters,
  copyToClipboard,
  getRandomColor,
  getAsBool,
  formattedPrice,
  TypeCheck,
  extractId,
  groupPricingByDate,
  getChangedValues,
  isValidDate,
  checkMediaType,
  extractErrorMessage,
  handleDelete,
  statusStyles,
  formatLabel,
}
