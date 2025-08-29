import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface PartnerFormData {
  companyName: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  state: string;
  pinCode: string;
  serviceCategories: Array<{ category: string; subCategory: string }>;
  status: string;
}

interface SimplePartnerFormProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  initialData?: any;
}

const SERVICE_CATEGORIES = {
  "Facility Management": ["Housekeeping", "Security", "Maintenance", "Landscaping"],
  "Corporate Transportation Services": ["Car Rental", "Bus Services", "Airport Pickup", "Executive Transport"],
  "Food Services": ["Catering", "Canteen Management", "Event Catering"],
  "IT Services": ["Hardware Support", "Software Support", "Network Management"],
};

export default function SimplePartnerForm({ onSuccess, onCancel, initialData }: SimplePartnerFormProps) {
  const [formData, setFormData] = useState<PartnerFormData>({
    companyName: initialData?.companyName || "",
    contactPerson: initialData?.contactPerson || "",
    phone: initialData?.phone || "",
    email: initialData?.email || "",
    city: initialData?.city || "",
    state: initialData?.state || "",
    pinCode: initialData?.pinCode || "",
    serviceCategories: initialData?.serviceCategories || [{ category: "Facility Management", subCategory: "Housekeeping" }],
    status: initialData?.status || "active",
  });
  
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.companyName || !formData.contactPerson || !formData.phone) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    
    try {
      const token = localStorage.getItem('tat_access_token');
      const url = initialData?.id ? `/api/service-partners/${initialData.id}` : '/api/service-partners';
      const method = initialData?.id ? 'PUT' : 'POST';
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        toast({
          title: "Success",
          description: `Partner ${initialData?.id ? 'updated' : 'created'} successfully`,
        });
        
        if (onSuccess) {
          onSuccess();
        }
      } else {
        throw new Error(`Failed to ${initialData?.id ? 'update' : 'create'} partner`);
      }
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${initialData?.id ? 'update' : 'create'} partner`,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateFormData = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Company Name *</label>
          <Input
            value={formData.companyName}
            onChange={(e) => updateFormData('companyName', e.target.value)}
            placeholder="Enter company name"
            required
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Contact Person *</label>
          <Input
            value={formData.contactPerson}
            onChange={(e) => updateFormData('contactPerson', e.target.value)}
            placeholder="Enter contact person"
            required
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Phone *</label>
          <Input
            value={formData.phone}
            onChange={(e) => updateFormData('phone', e.target.value)}
            placeholder="Enter phone number"
            required
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <Input
            type="email"
            value={formData.email}
            onChange={(e) => updateFormData('email', e.target.value)}
            placeholder="Enter email"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">City *</label>
          <Input
            value={formData.city}
            onChange={(e) => updateFormData('city', e.target.value)}
            placeholder="Enter city"
            required
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">State *</label>
          <Input
            value={formData.state}
            onChange={(e) => updateFormData('state', e.target.value)}
            placeholder="Enter state"
            required
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">PIN Code *</label>
          <Input
            value={formData.pinCode}
            onChange={(e) => updateFormData('pinCode', e.target.value)}
            placeholder="Enter PIN code"
            required
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Status</label>
          <Select 
            value={formData.status} 
            onValueChange={(value) => updateFormData('status', value)}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Service Category</label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Select 
              value={formData.serviceCategories[0]?.category || ""} 
              onValueChange={(value) => {
                const newCategories = [...formData.serviceCategories];
                newCategories[0] = { category: value, subCategory: "" };
                updateFormData('serviceCategories', newCategories);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {Object.keys(SERVICE_CATEGORIES).map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Select 
              value={formData.serviceCategories[0]?.subCategory || ""} 
              onValueChange={(value) => {
                const newCategories = [...formData.serviceCategories];
                newCategories[0] = { 
                  category: newCategories[0]?.category || "",
                  subCategory: value 
                };
                updateFormData('serviceCategories', newCategories);
              }}
              disabled={!formData.serviceCategories[0]?.category}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select sub-category" />
              </SelectTrigger>
              <SelectContent>
                {formData.serviceCategories[0]?.category && 
                  SERVICE_CATEGORIES[formData.serviceCategories[0].category as keyof typeof SERVICE_CATEGORIES]?.map((subCategory) => (
                    <SelectItem key={subCategory} value={subCategory}>
                      {subCategory}
                    </SelectItem>
                  ))
                }
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button 
          type="submit" 
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 text-white"
        >
          {loading ? "Saving..." : (initialData?.id ? "Update Partner" : "Create Partner")}
        </Button>
      </div>
    </form>
  );
}