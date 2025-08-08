import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Building2, User, Plus, Search, Edit, Phone, Mail, CreditCard } from "lucide-react";
import { insertCarRentalCorporateClientSchema, insertCarRentalIndividualClientSchema } from "@shared/schema";
import { z } from "zod";

type CorporateFormData = z.infer<typeof insertCarRentalCorporateClientSchema>;
type IndividualFormData = z.infer<typeof insertCarRentalIndividualClientSchema>;

export default function CarClientManagement() {
  const [activeTab, setActiveTab] = useState("corporate");
  const [showForm, setShowForm] = useState(false);
  const [editingClient, setEditingClient] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState("");
  
  const [corporateFormData, setCorporateFormData] = useState<CorporateFormData>({
    companyName: "",
    contactPerson: "",
    designation: "",
    email: "",
    phone: "",
    address: "",
    gstNumber: "",
    panNumber: "",
    creditLimit: "0",
    paymentTerms: "30 days",
    billingAddress: "",
    contractStartDate: "",
    contractEndDate: "",
    discountPercentage: "0",
    status: "active",
    totalBookings: 0,
    totalAmount: "0",
    notes: "",
  });

  const [individualFormData, setIndividualFormData] = useState<IndividualFormData>({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    idProofType: "",
    idProofNumber: "",
    emergencyContact: "",
    emergencyPhone: "",
    preferredVehicleType: "",
    totalBookings: 0,
    totalAmount: "0",
    rating: "0",
    status: "active",
    notes: "",
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: corporateClients = [], isLoading: corporateLoading } = useQuery({
    queryKey: ["/api/car-rental-corporate-clients", searchTerm],
    queryFn: () => fetch(`/api/car-rental-corporate-clients?search=${searchTerm}`).then(res => res.json()),
    enabled: activeTab === "corporate",
  });

  const { data: individualClients = [], isLoading: individualLoading } = useQuery({
    queryKey: ["/api/car-rental-individual-clients", searchTerm],
    queryFn: () => fetch(`/api/car-rental-individual-clients?search=${searchTerm}`).then(res => res.json()),
    enabled: activeTab === "individual",
  });

  const createCorporateMutation = useMutation({
    mutationFn: (data: CorporateFormData) => 
      fetch("/api/car-rental-corporate-clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/car-rental-corporate-clients"] });
      setShowForm(false);
      resetCorporateForm();
      toast({ title: "Success", description: "Corporate client created successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create corporate client", variant: "destructive" });
    },
  });

  const createIndividualMutation = useMutation({
    mutationFn: (data: IndividualFormData) => 
      fetch("/api/car-rental-individual-clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/car-rental-individual-clients"] });
      setShowForm(false);
      resetIndividualForm();
      toast({ title: "Success", description: "Individual client created successfully" });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to create individual client", variant: "destructive" });
    },
  });

  const resetCorporateForm = () => {
    setCorporateFormData({
      companyName: "",
      contactPerson: "",
      designation: "",
      email: "",
      phone: "",
      address: "",
      gstNumber: "",
      panNumber: "",
      creditLimit: "0",
      paymentTerms: "30 days",
      billingAddress: "",
      contractStartDate: "",
      contractEndDate: "",
      discountPercentage: "0",
      status: "active",
      totalBookings: 0,
      totalAmount: "0",
      notes: "",
    });
  };

  const resetIndividualForm = () => {
    setIndividualFormData({
      fullName: "",
      email: "",
      phone: "",
      address: "",
      idProofType: "",
      idProofNumber: "",
      emergencyContact: "",
      emergencyPhone: "",
      preferredVehicleType: "",
      totalBookings: 0,
      totalAmount: "0",
      rating: "0",
      status: "active",
      notes: "",
    });
  };

  const handleCorporateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createCorporateMutation.mutate(corporateFormData);
  };

  const handleIndividualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createIndividualMutation.mutate(individualFormData);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Car Rental Clients</h2>
          <p className="text-gray-600">Manage corporate (B2B) and individual (B2C) clients</p>
        </div>
        <Button onClick={() => setShowForm(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Client
        </Button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-2 max-w-md">
        <Search className="h-4 w-4 text-gray-400" />
        <Input
          placeholder="Search clients..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="corporate" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Corporate (B2B)
          </TabsTrigger>
          <TabsTrigger value="individual" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Individual (B2C)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="corporate" className="space-y-6">
          {/* Corporate Client Form */}
          {showForm && activeTab === "corporate" && (
            <Card>
              <CardHeader>
                <CardTitle>Add Corporate Client</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCorporateSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="companyName">Company Name *</Label>
                    <Input
                      id="companyName"
                      required
                      value={corporateFormData.companyName}
                      onChange={(e) => setCorporateFormData(prev => ({ ...prev, companyName: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="contactPerson">Contact Person *</Label>
                    <Input
                      id="contactPerson"
                      required
                      value={corporateFormData.contactPerson}
                      onChange={(e) => setCorporateFormData(prev => ({ ...prev, contactPerson: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone *</Label>
                    <Input
                      id="phone"
                      required
                      value={corporateFormData.phone}
                      onChange={(e) => setCorporateFormData(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={corporateFormData.email}
                      onChange={(e) => setCorporateFormData(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="gstNumber">GST Number</Label>
                    <Input
                      id="gstNumber"
                      value={corporateFormData.gstNumber}
                      onChange={(e) => setCorporateFormData(prev => ({ ...prev, gstNumber: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="creditLimit">Credit Limit</Label>
                    <Input
                      id="creditLimit"
                      type="number"
                      value={corporateFormData.creditLimit}
                      onChange={(e) => setCorporateFormData(prev => ({ ...prev, creditLimit: e.target.value }))}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                      id="address"
                      value={corporateFormData.address}
                      onChange={(e) => setCorporateFormData(prev => ({ ...prev, address: e.target.value }))}
                    />
                  </div>
                  <div className="md:col-span-2 flex gap-2">
                    <Button type="submit" disabled={createCorporateMutation.isPending}>
                      Create Corporate Client
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Corporate Clients Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {corporateLoading ? (
              <div className="col-span-full text-center py-8">Loading corporate clients...</div>
            ) : corporateClients.length === 0 ? (
              <div className="col-span-full text-center py-8 text-gray-500">No corporate clients found</div>
            ) : (
              corporateClients.map((client: any) => (
                <Card key={client.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-5 w-5 text-blue-600" />
                        <CardTitle className="text-lg">{client.companyName}</CardTitle>
                      </div>
                      <Badge variant={client.status === "active" ? "default" : "secondary"}>
                        {client.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="font-medium text-gray-900">{client.contactPerson}</p>
                      {client.designation && (
                        <p className="text-sm text-gray-600">{client.designation}</p>
                      )}
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="h-3 w-3" />
                        {client.phone}
                      </div>
                      {client.email && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Mail className="h-3 w-3" />
                          {client.email}
                        </div>
                      )}
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Bookings: {client.totalBookings}</span>
                      {client.creditLimit && (
                        <div className="flex items-center gap-1">
                          <CreditCard className="h-4 w-4 text-green-500" />
                          <span className="text-sm">₹{client.creditLimit}</span>
                        </div>
                      )}
                    </div>
                    
                    <Button variant="outline" size="sm" className="w-full">
                      <Edit className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="individual" className="space-y-6">
          {/* Individual Client Form */}
          {showForm && activeTab === "individual" && (
            <Card>
              <CardHeader>
                <CardTitle>Add Individual Client</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleIndividualSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="fullName">Full Name *</Label>
                    <Input
                      id="fullName"
                      required
                      value={individualFormData.fullName}
                      onChange={(e) => setIndividualFormData(prev => ({ ...prev, fullName: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="phone">Phone *</Label>
                    <Input
                      id="phone"
                      required
                      value={individualFormData.phone}
                      onChange={(e) => setIndividualFormData(prev => ({ ...prev, phone: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={individualFormData.email}
                      onChange={(e) => setIndividualFormData(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="idProofType">ID Proof Type</Label>
                    <Input
                      id="idProofType"
                      value={individualFormData.idProofType}
                      onChange={(e) => setIndividualFormData(prev => ({ ...prev, idProofType: e.target.value }))}
                      placeholder="Aadhar, PAN, Passport, DL"
                    />
                  </div>
                  <div>
                    <Label htmlFor="idProofNumber">ID Proof Number</Label>
                    <Input
                      id="idProofNumber"
                      value={individualFormData.idProofNumber}
                      onChange={(e) => setIndividualFormData(prev => ({ ...prev, idProofNumber: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label htmlFor="emergencyContact">Emergency Contact</Label>
                    <Input
                      id="emergencyContact"
                      value={individualFormData.emergencyContact}
                      onChange={(e) => setIndividualFormData(prev => ({ ...prev, emergencyContact: e.target.value }))}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                      id="address"
                      value={individualFormData.address}
                      onChange={(e) => setIndividualFormData(prev => ({ ...prev, address: e.target.value }))}
                    />
                  </div>
                  <div className="md:col-span-2 flex gap-2">
                    <Button type="submit" disabled={createIndividualMutation.isPending}>
                      Create Individual Client
                    </Button>
                    <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Individual Clients Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {individualLoading ? (
              <div className="col-span-full text-center py-8">Loading individual clients...</div>
            ) : individualClients.length === 0 ? (
              <div className="col-span-full text-center py-8 text-gray-500">No individual clients found</div>
            ) : (
              individualClients.map((client: any) => (
                <Card key={client.id} className="hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <User className="h-5 w-5 text-green-600" />
                        <CardTitle className="text-lg">{client.fullName}</CardTitle>
                      </div>
                      <Badge variant={client.status === "active" ? "default" : "secondary"}>
                        {client.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="h-3 w-3" />
                        {client.phone}
                      </div>
                      {client.email && (
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Mail className="h-3 w-3" />
                          {client.email}
                        </div>
                      )}
                    </div>
                    
                    <div className="text-sm text-gray-600">
                      <div>Bookings: {client.totalBookings}</div>
                      {client.preferredVehicleType && (
                        <div>Preferred: {client.preferredVehicleType}</div>
                      )}
                    </div>
                    
                    <Button variant="outline" size="sm" className="w-full">
                      <Edit className="h-4 w-4 mr-2" />
                      View Details
                    </Button>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}