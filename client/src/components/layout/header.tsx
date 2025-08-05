import { Button } from "@/components/ui/button";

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
    <header className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <h1 className="text-xl font-bold text-tat-primary">TAT Integrated Facility Management</h1>
              <p className="text-sm text-gray-600">Services Pvt Ltd - Enhanced System</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              onClick={handleExport}
              className="flex items-center bg-tat-primary hover:bg-tat-primary/90 text-white"
            >
              <span className="material-icons mr-2">cloud_download</span>
              Export Data
            </Button>
            <Button 
              onClick={handleImport}
              variant="secondary"
              className="flex items-center"
            >
              <span className="material-icons mr-2">cloud_upload</span>
              Import Data
            </Button>
            <div className="flex items-center">
              <span className="material-icons text-green-500 mr-2">wifi</span>
              <span className="text-sm text-gray-600">Online</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
