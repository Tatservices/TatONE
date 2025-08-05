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
    <header className="bg-blue-900 shadow-lg sticky top-0 z-50 border-b-2 border-blue-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20 py-3">
          <div className="flex items-center space-x-4">
            <div className="flex-shrink-0">
              <img 
                src={logoImage} 
                alt="TAT Logo" 
                className="h-20 w-20 object-contain"
              />
            </div>
            <div className="flex-shrink-0">
              <h1 className="text-xl text-white font-bold leading-tight">
                TAT INTEGRATED FACILITY MANAGEMENT SERVICES PRIVATE LIMITED
              </h1>
              <div className="flex items-center space-x-2">
                <p className="text-sm text-blue-200">Tested & Trusted</p>
              </div>
              <p className="text-xs text-blue-300">www.tatservices.in | tatifmservices@gmail.com</p>
            </div>
          </div>
          <div className="flex items-center space-x-3">
            <Button 
              onClick={handleExport}
              className="bg-white text-blue-900 hover:bg-blue-50 flex items-center text-sm px-4 py-2"
              size="sm"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Data
            </Button>
            <Button 
              onClick={handleImport}
              variant="outline"
              className="flex items-center text-sm px-4 py-2 border-white text-white hover:bg-white hover:text-blue-900"
              size="sm"
            >
              <Upload className="h-4 w-4 mr-2" />
              Import Data
            </Button>
            <div className="flex items-center px-3 py-1 bg-green-100 rounded-full">
              <Wifi className="h-4 w-4 text-green-600 mr-2" />
              <span className="text-sm text-green-700 font-medium">Online</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
