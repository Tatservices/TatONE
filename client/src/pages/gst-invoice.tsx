import { useState } from "react";
import Header from "@/components/layout/header";
import Navigation from "@/components/layout/navigation";
import Footer from "@/components/layout/footer";
import GSTInvoiceTemplate from "@/components/billing/gst-invoice-template";

export default function GSTInvoicePage() {
  const [activeTab, setActiveTab] = useState("gst-invoice");

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Header />
      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">GST Invoice Generator</h1>
          <p className="text-gray-600 mt-2">Create and manage professional GST invoices with complete tax compliance</p>
        </div>
        
        <GSTInvoiceTemplate isEditable={true} />
      </main>
      <Footer />
    </div>
  );
}