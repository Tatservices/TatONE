import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Car, Users, Building2, Calculator, Plus, Search } from "lucide-react";
import RentalForm from "./rental-form";
import RentalList from "./rental-list";
import { CarRental } from "@shared/schema";

interface CarRentalsManagementProps {
  activeTab?: string;
}

export default function CarRentalsManagement({ activeTab = "bookings" }: CarRentalsManagementProps) {
  const [currentTab, setCurrentTab] = useState(activeTab);
  const [editingRental, setEditingRental] = useState<CarRental | null>(null);
  const [showNewBookingForm, setShowNewBookingForm] = useState(false);

  const handleEditRental = (rental: CarRental) => {
    setEditingRental(rental);
    setShowNewBookingForm(true);
  };

  const handleCancelEdit = () => {
    setEditingRental(null);
    setShowNewBookingForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-800 to-blue-600 text-white p-6 rounded-xl shadow">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <Car className="h-6 w-6" />
              Car Rentals Management
            </h1>
            <p className="text-blue-100 mt-1">Comprehensive booking, vendor, driver, and rate management system</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm opacity-90">TAT INTEGRATED FACILITY MANAGEMENT</p>
              <p className="text-xs opacity-75">Complete Car Rental Solution</p>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-600 text-sm font-medium">Total Bookings</p>
                <p className="text-2xl font-bold text-blue-800">124</p>
              </div>
              <div className="bg-blue-200 p-2 rounded-lg">
                <Car className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-600 text-sm font-medium">Active Vendors</p>
                <p className="text-2xl font-bold text-green-800">12</p>
              </div>
              <div className="bg-green-200 p-2 rounded-lg">
                <Building2 className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-600 text-sm font-medium">Available Drivers</p>
                <p className="text-2xl font-bold text-orange-800">28</p>
              </div>
              <div className="bg-orange-200 p-2 rounded-lg">
                <Users className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-600 text-sm font-medium">Rate Cards</p>
                <p className="text-2xl font-bold text-purple-800">5</p>
              </div>
              <div className="bg-purple-200 p-2 rounded-lg">
                <Calculator className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Card className="shadow-lg border-0">
        <CardContent className="p-0">
          <Tabs value={currentTab} onValueChange={setCurrentTab} className="w-full">
            <div className="border-b border-gray-200 bg-gray-50">
              <TabsList className="grid w-full grid-cols-4 bg-transparent h-auto p-0">
                <TabsTrigger 
                  value="bookings" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600 rounded-none py-4 px-6 border-b-2 border-transparent"
                >
                  <Car className="h-4 w-4 mr-2" />
                  Bookings Management
                </TabsTrigger>
                <TabsTrigger 
                  value="vendors" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600 rounded-none py-4 px-6 border-b-2 border-transparent"
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  Vendor Management
                </TabsTrigger>
                <TabsTrigger 
                  value="drivers" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600 rounded-none py-4 px-6 border-b-2 border-transparent"
                >
                  <Users className="h-4 w-4 mr-2" />
                  Driver Management
                </TabsTrigger>
                <TabsTrigger 
                  value="rates" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white data-[state=active]:border-blue-600 rounded-none py-4 px-6 border-b-2 border-transparent"
                >
                  <Calculator className="h-4 w-4 mr-2" />
                  Rate Management
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="bookings" className="m-0 p-6">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Bookings Management</h3>
                    <p className="text-gray-500 text-sm">Manage all car rental bookings and trip details</p>
                  </div>
                  <Button 
                    onClick={() => setShowNewBookingForm(!showNewBookingForm)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    {showNewBookingForm ? 'Cancel' : 'New Booking'}
                  </Button>
                </div>

                {showNewBookingForm ? (
                  <RentalForm 
                    editingRental={editingRental} 
                    onCancel={handleCancelEdit}
                  />
                ) : (
                  <RentalList onEdit={handleEditRental} />
                )}
              </div>
            </TabsContent>

            <TabsContent value="vendors" className="m-0 p-6">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Vendor Management</h3>
                    <p className="text-gray-500 text-sm">Manage service providers, vehicle owners and rental partners</p>
                  </div>
                </div>
                <Card className="p-8">
                  <div className="text-center space-y-4">
                    <Building2 className="h-16 w-16 text-gray-400 mx-auto" />
                    <h3 className="text-xl font-medium text-gray-900">Vendor Management</h3>
                    <p className="text-gray-500">Comprehensive vendor tracking and management system</p>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div>• Vendor registration and verification</div>
                      <div>• Vehicle fleet management</div>
                      <div>• Performance analytics and ratings</div>
                      <div>• Commission and payment tracking</div>
                    </div>
                    <Badge className="bg-blue-100 text-blue-800">Coming Soon</Badge>
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="drivers" className="m-0 p-6">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Driver Management</h3>
                    <p className="text-gray-500 text-sm">Manage driver profiles, availability and assignments</p>
                  </div>
                </div>
                <Card className="p-8">
                  <div className="text-center space-y-4">
                    <Users className="h-16 w-16 text-gray-400 mx-auto" />
                    <h3 className="text-xl font-medium text-gray-900">Driver Management</h3>
                    <p className="text-gray-500">Complete driver lifecycle management</p>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div>• Driver onboarding and KYC</div>
                      <div>• License and document tracking</div>
                      <div>• Real-time availability status</div>
                      <div>• Performance metrics and ratings</div>
                    </div>
                    <Badge className="bg-orange-100 text-orange-800">Coming Soon</Badge>
                  </div>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="rates" className="m-0 p-6">
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Rate Management</h3>
                    <p className="text-gray-500 text-sm">Manage pricing, rate cards and calculation rules</p>
                  </div>
                </div>
                <Card className="p-8">
                  <div className="text-center space-y-4">
                    <Calculator className="h-16 w-16 text-gray-400 mx-auto" />
                    <h3 className="text-xl font-medium text-gray-900">Rate Management</h3>
                    <p className="text-gray-500">Dynamic pricing and rate card management</p>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div>• Flexible rate card configurations</div>
                      <div>• Real-time fare calculations</div>
                      <div>• Peak hour and surge pricing</div>
                      <div>• Commission and discount management</div>
                    </div>
                    <Badge className="bg-purple-100 text-purple-800">Coming Soon</Badge>
                  </div>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}