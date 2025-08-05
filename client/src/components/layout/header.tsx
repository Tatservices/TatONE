import { Button } from "@/components/ui/button";
import { Download, Upload, Wifi } from "lucide-react";
import logoImage from "@assets/jpg-01_1754366846628.jpg";

export default function Header() {
  const handleExport = () => {
    // TODO: Implement Excel export functionality
    console.log("Export data");
  };

  const handleImport = () => {
    // TODO: Implement Excel import functionality
    console.log("Import data");
  };

  return (
    <header className="bg-white shadow-lg sticky top-0 z-50 border-b-2 border-tat-primary">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-18 py-2">
          <div className="flex items-center space-x-4">
            <div className="flex-shrink-0">
              <img 
                src={logoImage} 
                alt="TAT Logo" 
                className="h-12 w-12 object-contain"
              />
            </div>
            <div className="flex-shrink-0">
              <h1 className="text-xl font-bold text-tat-primary leading-tight">
                TAT Integrated Facility Management
              </h1>
              <div className="flex items-center space-x-2">
                <p className="text-sm text-tat-secondary font-medium">Services Pvt Ltd</p>
                <span className="text-xs text-gray-400">|</span>
                <p className="text-xs text-tat-primary font-medium">Tested & Trusted</p>
              </div>
              <p className="text-xs text-gray-500">www.tatservices.in</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Button 
              onClick={handleExport}
              className="tat-btn-primary flex items-center text-sm px-4 py-2"
              size="sm"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Data
            </Button>
            <Button 
              onClick={handleImport}
              variant="outline"
              className="flex items-center text-sm px-4 py-2 border-tat-primary text-tat-primary hover:bg-tat-primary hover:text-white"
              size="sm"
            >
              <Upload className="h-4 w-4 mr-2" />
              Import Data
            </Button>
            <div className="flex items-center px-3 py-1 bg-green-50 rounded-full">
              <Wifi className="h-4 w-4 text-green-500 mr-2" />
              <span className="text-sm text-green-700 font-medium">Online</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
