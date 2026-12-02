import React from 'react'

const HelpCenter = () => {
  return (
    <>
                <div className="">


                        {/* Help Center Content */}
                        <main className="flex-1 py-3 overflow-y-auto">
                            <div className=" mx-auto">
                                <h3 className="text-2xl font-bold text-gray-800 mb-6">Welcome to the PILIMS Help Center</h3>

                                {/* FAQ Section */}
                                <section className="mb-8">
                                    <h4 className="text-lg font-semibold text-gray-700 mb-4">Frequently Asked Questions</h4>
                                    <div className="space-y-4">
                                        <div className="bg-white p-4 rounded-lg shadow-sm">
                                            <h5 className="text-base font-medium text-gray-800">How do I add a new inventory item?</h5>
                                            <p className="text-gray-600 mt-2">Navigate to the Inventory section, click the "Add Item" button, and fill in the required details such as item name, quantity, and category.</p>
                                        </div>
                                        <div className="bg-white p-4 rounded-lg shadow-sm">
                                            <h5 className="text-base font-medium text-gray-800">How can I generate a report?</h5>
                                            <p className="text-gray-600 mt-2">Go to the Reports section, select the report type, set the date range, and click "Generate" to view or download the report.</p>
                                        </div>
                                        <div className="bg-white p-4 rounded-lg shadow-sm">
                                            <h5 className="text-base font-medium text-gray-800">What should I do if I encounter an error?</h5>
                                            <p className="text-gray-600 mt-2">Check the error message for details, ensure your inputs are correct, or contact support if the issue persists.</p>
                                        </div>
                                    </div>
                                </section>

                                {/* Contact Support */}
                                <section className="mb-8">
                                    <h4 className="text-lg font-semibold text-gray-700 mb-4">Contact Support</h4>
                                    <div className="bg-white p-6 rounded-lg shadow-sm">
                                        <p className="text-gray-600 mb-4">Need further assistance? Reach out to our support team.</p>
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-gray-700 font-medium">Your Email</label>
                                                <input type="email" className="w-full mt-1 p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Enter your email" />
                                            </div>
                                            <div>
                                                <label className="block text-gray-700 font-medium">Message</label>
                                                <textarea className="w-full mt-1 p-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" rows="4" placeholder="Describe your issue"></textarea>
                                            </div>
                                            <button className="btn btn_primary">Submit</button>
                                        </div>
                                    </div>
                                </section>

                                {/* Video Tutorials */}
                                <section>
                                    <h4 className="text-lg font-semibold text-gray-700 mb-4">Video Tutorials</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="bg-white p-4 rounded-lg shadow-sm">
                                            <h5 className="text-base font-medium text-gray-800">Getting Started with PILIMS</h5>
                                            <p className="text-gray-600 mt-2">Learn the basics of navigating the PILIMS dashboard.</p>
                                            <a href="#" className="text-blue-600 hover:underline mt-2 inline-block">Watch Video</a>
                                        </div>
                                        <div className="bg-white p-4 rounded-lg shadow-sm">
                                            <h5 className="text-base font-medium text-gray-800">Managing Inventory</h5>
                                            <p className="text-gray-600 mt-2">Step-by-step guide to adding and updating inventory items.</p>
                                            <a href="#" className="text-blue-600 hover:underline mt-2 inline-block">Watch Video</a>
                                        </div>
                                    </div>
                                </section>
                            </div>
                        </main>
                </div>
    </>
  )
}

export default HelpCenter