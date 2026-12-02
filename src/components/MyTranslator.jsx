import React, { useEffect, useCallback, useState } from "react"

const MyTranslator = () => {
  const [isScriptLoaded, setIsScriptLoaded] = useState(false)
  useEffect(() => {
    // Find all elements with the child class
    const childElements = document.querySelectorAll(".VIpgJd-ZVi9od-ORHb-OEVmcd")

    // Iterate through each child element and hide its parent
    childElements.forEach(child => {
      const parent = child.closest(".skiptranslate")
      if (parent) {
        parent.style.display = "none"
      }
    })
  }, [])

  const googleTranslateElementInit = useCallback(() => {
    new window.google.translate.TranslateElement(
      {
        pageLanguage: "en",
        autoDisplay: false,
        attributions: { hidden: true } // Hide the "Powered by Google" text
      },
      "google_translate_element"
    )
  }, [])

  useEffect(() => {
    try {
      const addScript = document.createElement("script")
      addScript.src =
        "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"

      addScript.onload = () => {
        setIsScriptLoaded(true)
        window.googleTranslateElementInit = googleTranslateElementInit
      }

      addScript.onerror = () => {
        // Handle script load error
        console.error("Failed to load Google Translate script")
      }

      document.body.appendChild(addScript)

      return () => {
        // Cleanup to remove the script when the component unmounts
        try {
          document.body.removeChild(addScript)
        } catch (error) {
          console.error("Error removing script from the document:", error)
        }
      }
    } catch (error) {
      console.error("Error in useEffect:", error)
    }
  }, [googleTranslateElementInit])

  return (
    <div>
      {isScriptLoaded ? (
        <div id="google_translate_element" className=" nav-btn-w"></div>
      ) : (
        <p>Google Translate...</p>
      )}
    </div>
  )
}

export default MyTranslator
