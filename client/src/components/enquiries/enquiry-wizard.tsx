import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { SERVICE_CATEGORIES } from '@/types';
import { CheckCircle, Circle, Plus, Trash2 } from 'lucide-react';

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal", "Delhi", "Jammu and Kashmir", "Ladakh"
];

interface FormData {
  // Step 1: Basic Information
  companyName: string;
  contactPerson: string;
  email: string;
  phone: string;
  enquiryMode: string;
  
  // Step 2: Location & Budget
  address: string;
  state: string;
  city: string;
  pinCode: string;
  expectedBudget: string;
  
  // Step 3: Services
  serviceCategories: Array<{
    category: string;
    subCategory: string;
    requirements?: string;
  }>;
  
  // Step 4: Requirements & Notes
  requirements: string;
  notes: string;
  status: string;
}

export default function EnquiryWizard() {
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<string[]>([]);
  const { toast } = useToast();
  
  const [data, setData] = useState<FormData>({
    companyName: "",
    contactPerson: "",
    email: "",
    phone: "",
    enquiryMode: "Referral",
    address: "",
    state: "Karnataka",
    city: "Bangalore",
    pinCode: "",
    expectedBudget: "",
    serviceCategories: [{ category: "", subCategory: "", requirements: "" }],
    requirements: "",
    notes: "",
    status: "pending"
  });

  const updateData = (key: keyof FormData, value: any) => {
    setData(prev => ({ ...prev, [key]: value }));
    // Clear errors when user starts typing
    if (errors.length > 0) {
      setErrors([]);
    }
  };

  // Step-scoped validators
  const validators: Record<number, (d: FormData) => string[]> = {
    1: (d) => {
      const e: string[] = [];
      if (!d.companyName?.trim()) e.push("Company name is required");
      if (!d.contactPerson?.trim()) e.push("Contact person is required");
      if (!/^\S+@\S+\.\S+$/.test(d.email || "")) e.push("Valid email is required");
      if (!/^\d{10}$/.test(d.phone || "")) e.push("Phone number must be 10 digits");
      return e;
    },
    2: (d) => {
      const e: string[] = [];
      if (!d.address?.trim()) e.push("Address is required");
      if (!/^\d{6}$/.test(d.pinCode || "")) e.push("PIN code must be 6 digits");
      if (d.expectedBudget && isNaN(Number(d.expectedBudget))) e.push("Budget must be a valid number");
      return e;
    },
    3: (d) => {
      const e: string[] = [];
      const hasCompleteService = d.serviceCategories.some(
        service => service.category && service.subCategory
      );
      if (!hasCompleteService) e.push("At least one complete service selection is required");
      return e;
    },
    4: () => []
  };

  const nextStep = () => {
    const currentErrors = validators[step](data);
    if (currentErrors.length > 0) {
      setErrors(currentErrors);
      return;
    }
    setErrors([]);
    setStep(s => Math.min(4, s + 1));
  };

  const prevStep = () => {
    setErrors([]);
    setStep(s => Math.max(1, s - 1));
  };

  const saveEnquiry = async () => {
    // Final validation across all steps
    const allErrors = Object.values(validators).flatMap(validator => validator(data));
    if (allErrors.length > 0) {
      setErrors(allErrors);
      return;
    }

    try {
      const token = localStorage.getItem("auth-token");
      const headers: Record<string, string> = { 
        "Content-Type": "application/json",
        "accept": "application/json"
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const response = await fetch('/api/enquiries', {
        method: 'POST',
        headers,
        credentials: "include",
        body: JSON.stringify({
          companyName: data.companyName,
          contactPerson: data.contactPerson,
          email: data.email,
          phone: data.phone,
          enquiryMode: data.enquiryMode,
          address: data.address,
          state: data.state,
          city: data.city,
          pinCode: data.pinCode,
          expectedBudget: data.expectedBudget,
          serviceCategories: data.serviceCategories,
          requirements: data.requirements,
          notes: data.notes,
          status: data.status,
          date: new Date().toISOString()
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create enquiry');
      }

      toast({
        title: "Success",
        description: "Enquiry created successfully!",
      });
      
      // Reset form
      setStep(1);
      setData({
        companyName: "",
        contactPerson: "",
        email: "",
        phone: "",
        enquiryMode: "Referral",
        address: "",
        state: "Karnataka",
        city: "Bangalore",
        pinCode: "",
        expectedBudget: "",
        serviceCategories: [{ category: "", subCategory: "", requirements: "" }],
        requirements: "",
        notes: "",
        status: "pending"
      });
      setErrors([]);
    } catch (error) {
      console.error('Enquiry creation error:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create enquiry. Please try again.",
        variant: "destructive",
      });
    }
  };

  const addServiceRow = () => {
    updateData('serviceCategories', [
      ...data.serviceCategories,
      { category: "", subCategory: "", requirements: "" }
    ]);
  };

  const removeServiceRow = (index: number) => {
    const newServices = data.serviceCategories.filter((_, i) => i !== index);
    updateData('serviceCategories', newServices);
  };

  const updateServiceRow = (index: number, field: string, value: string) => {
    const newServices = [...data.serviceCategories];
    newServices[index] = { ...newServices[index], [field]: value };
    updateData('serviceCategories', newServices);
  };

  const steps = [
    { number: 1, title: "Basic Information", completed: step > 1 },
    { number: 2, title: "Location & Budget", completed: step > 2 },
    { number: 3, title: "Service Requirements", completed: step > 3 },
    { number: 4, title: "Final Details", completed: step > 4 }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-4xl mx-auto">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl text-center">Client Enquiry Wizard</CardTitle>
            
            {/* Progress Indicator */}
            <div className="flex items-center justify-center mt-6 space-x-8">
              {steps.map((s, index) => (
                <div key={s.number} className="flex items-center">
                  <div className="flex flex-col items-center">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
                      s.completed 
                        ? 'bg-green-500 border-green-500 text-white' 
                        : step === s.number 
                          ? 'bg-blue-500 border-blue-500 text-white' 
                          : 'border-gray-300 text-gray-400'
                    }`}>
                      {s.completed ? <CheckCircle size={16} /> : s.number}
                    </div>
                    <span className={`mt-2 text-sm font-medium ${
                      step === s.number ? 'text-blue-600' : 'text-gray-500'
                    }`}>
                      {s.title}
                    </span>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={`w-16 h-0.5 mx-4 mt-[-20px] ${
                      s.completed ? 'bg-green-500' : 'bg-gray-300'
                    }`} />
                  )}
                </div>
              ))}
            </div>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Error Display */}
            {errors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-red-800 mb-2">Please fix the following errors:</h4>
                <ul className="text-sm text-red-700 space-y-1">
                  {errors.map((error, index) => (
                    <li key={index}>• {error}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Step 1: Basic Information */}
            {step === 1 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label htmlFor="companyName">Company Name *</Label>
                  <Input
                    id="companyName"
                    value={data.companyName}
                    onChange={(e) => updateData('companyName', e.target.value)}
                    placeholder="Enter company name"
                  />
                </div>
                <div>
                  <Label htmlFor="contactPerson">Contact Person *</Label>
                  <Input
                    id="contactPerson"
                    value={data.contactPerson}
                    onChange={(e) => updateData('contactPerson', e.target.value)}
                    placeholder="Enter contact person name"
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={data.email}
                    onChange={(e) => updateData('email', e.target.value)}
                    placeholder="Enter email address"
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    value={data.phone}
                    onChange={(e) => updateData('phone', e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                    placeholder="Enter 10-digit phone number"
                    maxLength={10}
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="enquiryMode">Enquiry Mode</Label>
                  <Select value={data.enquiryMode} onValueChange={(value) => updateData('enquiryMode', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Referral">Referral</SelectItem>
                      <SelectItem value="Website">Website</SelectItem>
                      <SelectItem value="Phone">Phone Call</SelectItem>
                      <SelectItem value="Email">Email</SelectItem>
                      <SelectItem value="Walk-in">Walk-in</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* Step 2: Location & Budget */}
            {step === 2 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <Label htmlFor="address">Address *</Label>
                  <Textarea
                    id="address"
                    value={data.address}
                    onChange={(e) => updateData('address', e.target.value)}
                    placeholder="Enter complete address"
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Select value={data.state} onValueChange={(value) => updateData('state', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATES.map((state) => (
                        <SelectItem key={state} value={state}>{state}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={data.city}
                    onChange={(e) => updateData('city', e.target.value)}
                    placeholder="Enter city"
                  />
                </div>
                <div>
                  <Label htmlFor="pinCode">PIN Code *</Label>
                  <Input
                    id="pinCode"
                    value={data.pinCode}
                    onChange={(e) => updateData('pinCode', e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    placeholder="Enter 6-digit PIN code"
                    maxLength={6}
                  />
                </div>
                <div>
                  <Label htmlFor="expectedBudget">Expected Budget (₹)</Label>
                  <Input
                    id="expectedBudget"
                    value={data.expectedBudget}
                    onChange={(e) => updateData('expectedBudget', e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="Enter expected budget"
                  />
                </div>
              </div>
            )}

            {/* Step 3: Service Requirements */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-lg font-medium">Service Categories *</Label>
                  <Button onClick={addServiceRow} variant="outline" size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Service
                  </Button>
                </div>
                
                {data.serviceCategories.map((service, index) => (
                  <Card key={index} className="p-4 border-l-4 border-l-blue-500">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>Service Category</Label>
                        <Select 
                          value={service.category} 
                          onValueChange={(value) => updateServiceRow(index, 'category', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.keys(SERVICE_CATEGORIES).map((category) => (
                              <SelectItem key={category} value={category}>{category}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label>Sub Category</Label>
                        <Select 
                          value={service.subCategory}
                          onValueChange={(value) => updateServiceRow(index, 'subCategory', value)}
                          disabled={!service.category}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select sub category" />
                          </SelectTrigger>
                          <SelectContent>
                            {service.category && SERVICE_CATEGORIES[service.category as keyof typeof SERVICE_CATEGORIES]?.map((subCat) => (
                              <SelectItem key={subCat} value={subCat}>{subCat}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="md:col-span-2">
                        <Label>Specific Requirements</Label>
                        <Textarea
                          value={service.requirements || ''}
                          onChange={(e) => updateServiceRow(index, 'requirements', e.target.value)}
                          placeholder="Enter specific requirements for this service"
                          rows={2}
                        />
                      </div>
                      
                      {data.serviceCategories.length > 1 && (
                        <div className="md:col-span-2 flex justify-end">
                          <Button 
                            onClick={() => removeServiceRow(index)} 
                            variant="destructive" 
                            size="sm"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Remove
                          </Button>
                        </div>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}

            {/* Step 4: Final Details */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <Label htmlFor="requirements">Additional Requirements</Label>
                  <Textarea
                    id="requirements"
                    value={data.requirements}
                    onChange={(e) => updateData('requirements', e.target.value)}
                    placeholder="Enter any additional requirements or specifications"
                    rows={4}
                  />
                </div>
                
                <div>
                  <Label htmlFor="notes">Internal Notes</Label>
                  <Textarea
                    id="notes"
                    value={data.notes}
                    onChange={(e) => updateData('notes', e.target.value)}
                    placeholder="Enter internal notes (not visible to client)"
                    rows={3}
                  />
                </div>
                
                <div>
                  <Label>Initial Status</Label>
                  <Select value={data.status} onValueChange={(value) => updateData('status', value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="follow-up">Follow-up Required</SelectItem>
                      <SelectItem value="quoted">Quoted</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Summary */}
                <Card className="bg-gray-50 dark:bg-gray-800">
                  <CardContent className="pt-6">
                    <h4 className="font-medium mb-4">Enquiry Summary</h4>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Company:</span> {data.companyName}
                      </div>
                      <div>
                        <span className="font-medium">Contact:</span> {data.contactPerson}
                      </div>
                      <div>
                        <span className="font-medium">Email:</span> {data.email}
                      </div>
                      <div>
                        <span className="font-medium">Phone:</span> {data.phone}
                      </div>
                      <div className="col-span-2">
                        <span className="font-medium">Services:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {data.serviceCategories
                            .filter(s => s.category && s.subCategory)
                            .map((service, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {service.category} - {service.subCategory}
                              </Badge>
                            ))}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between pt-6 border-t">
              <Button 
                onClick={prevStep} 
                variant="outline" 
                disabled={step === 1}
              >
                Previous
              </Button>
              
              {step < 4 ? (
                <Button onClick={nextStep}>
                  Next Step
                </Button>
              ) : (
                <Button onClick={saveEnquiry} className="bg-green-600 hover:bg-green-700">
                  Create Enquiry
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}